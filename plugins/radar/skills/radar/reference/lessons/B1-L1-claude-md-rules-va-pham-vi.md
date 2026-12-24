---
id: "B1-L1"
title: "CLAUDE.md, rules và phạm vi chỉ dẫn"
module: "B1"
level: 3
minutes: 45
last_verified: "2026-12-19"
features: ["CLAUDE.md", "project rules", "path-scoped rules", "@imports", "claudeMdExcludes", "/memory"]
topics: ["instructions-and-rules", "context-and-tokens"]
summary: "Tách một CLAUDE.md dài thành phần luôn nạp và phần nạp theo đường dẫn, biết luật nào phải chuyển sang code."
---

# B1-L1 · CLAUDE.md, rules và phạm vi chỉ dẫn

## Tóm tắt

- CLAUDE.md được đưa vào như một user message sau **system prompt** (chỉ dẫn nền), nên là lời dặn, không phải ràng buộc.
- File trong thư mục làm việc và thư mục cha nạp lúc khởi động; file trong thư mục con chỉ nạp khi Claude chạm vào file ở đó.
- Rule trong `.claude/rules/` không có `paths` thì luôn nạp, dù trong file có câu nói rằng nó chỉ dành cho một số việc.
- `@import` giúp sắp xếp file nhưng không giảm token.
- Luật mà sai một lần đã gây hại thì phải thi hành bằng **hook** (script chạy tại một sự kiện) hoặc permission.

## Khi nào nên dùng

Chỉ dẫn của một dự án web mọc nhanh: lệnh build, quy ước API, quy ước component, cách viết migration, cách đọc log CI. Nhét hết vào một CLAUDE.md thì mỗi phiên trả token cho quy ước frontend trong khi đang sửa migration, và file dài dễ tự mâu thuẫn.

Đáng tách khi file đã dài, có phần chỉ đúng cho một thư mục hoặc loại file, hoặc nhiều người cùng sửa. Không đáng khi file còn ngắn và mọi dòng đúng ở mọi việc: tách chỉ thêm chỗ phải tìm.

## Cơ chế

```mermaid
flowchart LR
  A["Khởi động phiên"] --> B["CLAUDE.md của thư mục làm việc và thư mục cha"]
  A --> C["rules không có paths"]
  E["Claude đọc hoặc sửa file"] --> F["CLAUDE.md của thư mục con"]
  E --> G["rules có paths khớp file"]
  B --> T["Tốn token mọi lượt"]
  C --> T
  F --> U["Tốn token từ lúc chạm"]
  G --> U
```

### CLAUDE.md được nạp thế nào

- **Thứ tự.** Claude Code nạp `CLAUDE.md` và `CLAUDE.local.md` từ thư mục làm việc và mọi thư mục cha (bỏ qua thư mục gốc `/`). Các file được nối lại, không ghi đè: thư mục cao nhất đứng trước, thư mục làm việc đứng sau. Trong cùng thư mục, `CLAUDE.local.md` nối sau `CLAUDE.md` ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026).
- **Lazy loading** (nạp khi cần). CLAUDE.md trong thư mục con chỉ vào context khi Claude đọc, ghi hoặc sửa một file ở đó, kể cả `cat` một file đơn lẻ ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026).
- **Vị trí.** Nội dung vào như user message, nên không bảo đảm được tuân thủ, nhất là khi mơ hồ hoặc mâu thuẫn ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026).
- **Kích thước.** Tài liệu khuyên dưới 200 dòng mỗi file. File được import bằng `@path` nạp cùng file gốc; import đệ quy tối đa bốn bước ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026).
- **Sau `/compact`.** CLAUDE.md gốc được đọc lại từ đĩa; CLAUDE.md thư mục con và rule có `paths` nạp lại khi cần ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026). Lời dặn chỉ nói trong hội thoại có thể mất.
- **Comment HTML dạng khối** `<!-- ... -->` bị gỡ trước khi nạp, nên là chỗ ghi chú cho người bảo trì mà không tốn token ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026).
- **File nạp theo yêu cầu quá lớn.** CLAUDE.md thư mục con và rule có `paths` vượt ngưỡng (context 200K: 40.000 ký tự; context 1M: 150.000 hoặc 200.000 tuỳ model) thì Claude chỉ nhận phần đầu kèm lời nhắc đọc phần còn lại ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026).

### Rules và phạm vi

`.claude/rules/*.md` được quét đệ quy. Rule không có frontmatter `paths` nạp lúc khởi động, cùng mức ưu tiên với `.claude/CLAUDE.md`; rule có `paths` (danh sách **glob**, mẫu đường dẫn) chỉ nạp khi Claude làm việc với file khớp ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026). Rules cá nhân ở `~/.claude/rules/` áp cho mọi project.

Với monorepo, `claudeMdExcludes` (glob theo đường dẫn tuyệt đối, gộp qua các tầng settings) bỏ qua CLAUDE.md của đội khác, nhưng không loại được bản do tổ chức quản lý. `AGENTS.md` chỉ được đọc trực tiếp khi không có CLAUDE.md nào ở thư mục làm việc hoặc phía trên; muốn dùng chung thì viết `@AGENTS.md` trong CLAUDE.md ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026).

Công cụ kiểm: `/memory` liệt kê file đã nạp, `/init` sinh bản nháp, `/doctor prompt-audit` quét mâu thuẫn trong CLAUDE.md, rules, skills, subagents. Chỉ dẫn theo tác vụ, không cần luôn có mặt, nên là **skill** (gói hướng dẫn nạp khi liên quan) ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026).

## Kỹ thuật

### Chọn nơi đặt một chỉ dẫn

```mermaid
flowchart TD
  P["Chỉ dẫn mới"] --> Q{"Sai một lần có gây hại?"}
  Q -->|"có"| R["Hook hoặc permission: chặn bằng code"]
  Q -->|"không"| S{"Cần ở mọi phiên?"}
  S -->|"có"| T["CLAUDE.md gọn"]
  S -->|"không"| W{"Gắn với loại file hoặc thư mục?"}
  W -->|"có"| X["rule có paths hoặc CLAUDE.md thư mục con"]
  W -->|"không"| Y["Skill"]
```

### Ví dụ: một rule theo đường dẫn

File `.claude/rules/migrations.md`:

```markdown
---
paths:
  - "db/migrations/**"
---
Never edit a migration that is already on the main branch. Add a new one.
Every migration ships with a down step.
```

Câu đầu trong ví dụ là loại luật nên có thêm kiểm tra bằng code, ví dụ một bước CI, vì rule chỉ là lời dặn.

### Sáu thói quen

1. **Mỗi dòng phải qua câu hỏi "đọc code có tự thấy không?"**. Thấy được thì xoá, vì dòng thừa pha loãng dòng quan trọng.
2. **Viết lệnh cụ thể kèm điều kiện**: "chạy `pnpm test <file>` để chạy một test" tốt hơn "nhớ chạy test".
3. **Một rule một chủ đề, tên mô tả được** (`api-errors.md`), thêm `paths` khi chủ đề gắn với thư mục.
4. **Trỏ tới nguồn, đừng chép.** Danh sách lệnh chép tay trong rule sẽ lệch khi công cụ đổi.
5. **Ghi chú "ai thêm, vì sao" trong comment HTML.**
6. **Đo trước và sau** bằng `/context`, đừng đoán.

## Bẫy thường gặp

- **Một câu "chỉ áp dụng khi..." trong rule không phải bộ lọc nạp.** Không có `paths` thì rule vẫn nạp mọi phiên; câu đó chỉ giúp model quyết có áp dụng không.
- **Rule mồ côi.** Rule không còn ai dùng vẫn trả phí mỗi phiên, không có thông báo. Định kỳ chạy `/doctor prompt-audit`.
- **Glob sai.** Rule không bao giờ hiện trong `/memory` dù đã đọc file liên quan: kiểm lại `paths`.
- **Nội dung bị cắt** ở file nạp theo yêu cầu quá lớn. Đo bằng `wc -m` và đặt điều quan trọng lên đầu.
- **Thử nạp sai cách.** Để thử CLAUDE.md thư mục con, tạo file bằng shell rồi mới nhờ Claude đọc; nhờ Claude tự viết file thường không kích hoạt nạp như mong đợi ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026).
- **Luật bằng code cũng cần lối thoát.** Hook chặn theo mẫu chuỗi có thể chặn nhầm; ghi cách xử lý và ngoại lệ vào chỉ dẫn, nếu không người dùng chỉ thấy ma sát.

## Tự làm thử

1. Tạo thư mục trống: `mkdir instructions-lab && cd instructions-lab && git init`.
2. Tạo file mẫu: `mkdir -p db/migrations .claude/rules && echo "-- users table" > db/migrations/001_users.sql`.
3. Viết `CLAUDE.md` cố ý dài: lệnh chạy, quy ước API, quy ước migration, quy ước CSS. Mở Claude Code, chạy `/context`, ghi số vào `measure.md` thành dòng `before: <số>`.
4. Rút `CLAUDE.md` còn dưới 40 dòng (lệnh, cấu trúc, vài luật cứng).
5. Chuyển phần migration vào `.claude/rules/migrations.md` theo ví dụ trên, phần API vào `.claude/rules/api-errors.md` không có `paths`.
6. Mở phiên mới, chạy `/memory`: rule API có mặt, rule migration chưa có.
7. Nhờ Claude đọc `db/migrations/001_users.sql`, chạy `/memory` lần nữa: rule migration phải hiện ra.
8. Trong một phiên mới chưa chạm file nào, chạy `/context`, ghi `after: <số>`.

Xong khi lệnh sau in ra `OK`:

```bash
[ "$(wc -l < CLAUDE.md)" -lt 40 ] && grep -q '^paths:' .claude/rules/migrations.md && [ "$(grep -cE '^(before|after):' measure.md)" -eq 2 ] && echo OK
```

## Đối chiếu với dự án của bạn

1. **CLAUDE.md gốc dài bao nhiêu?** Chạy `wc -l`. Tốt: dưới 200 dòng, chỉ có thứ không tự suy ra được. Dài hơn thì tách; ngắn và đúng thì để nguyên.
2. **Có đoạn nào chỉ đúng cho một thư mục?** Đọc từng mục. Có thì chuyển sang rule có `paths` hoặc CLAUDE.md thư mục con.
3. **Rule nào không có `paths`?** Mở `.claude/rules/`. Mỗi rule luôn nạp phải đúng cho phần lớn phiên; nếu không, thêm `paths` hoặc đổi thành skill. Rule quy trình chung thì để nguyên.
4. **Luật "cấm tuyệt đối" được thi hành ở đâu?** So CLAUDE.md với `.claude/settings.json`. Tốt: có permission deny hoặc hook. Thiếu thì thêm; chỉ là sở thích phong cách thì không cần.
5. **Sở thích cá nhân có lẫn vào file chung?** Chuyển sang `~/.claude/CLAUDE.md` hoặc `CLAUDE.local.md` (thêm vào `.gitignore`).
6. **Có chỗ nào mâu thuẫn hoặc chép lại nguồn khác?** Chạy `/doctor prompt-audit`; thay bản chép bằng đường dẫn tới nguồn.

## Nguồn

- [How Claude remembers your project (memory)](https://code.claude.com/docs/en/memory), kiểm 19/12/2026
