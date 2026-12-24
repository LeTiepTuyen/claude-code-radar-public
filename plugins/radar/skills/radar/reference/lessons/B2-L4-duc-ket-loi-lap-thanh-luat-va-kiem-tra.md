---
id: "B2-L4"
title: "Đúc kết: biến lỗi lặp lại thành luật và kiểm tra"
module: "B2"
level: 4
minutes: 45
last_verified: "2026-12-19"
features: ["CLAUDE.md", "auto memory", ".claude/rules", "hooks SessionStart SessionEnd", "skills"]
topics: ["harness-engineering", "memory-and-state"]
summary: "Phân loại lỗi agent lặp lại, chọn nơi đặt bản sửa giữa ghi chú, rule và kiểm tra tự động, rồi chứng minh nó bắt được lỗi."
---

# B2-L4 · Đúc kết: biến lỗi lặp lại thành luật và kiểm tra

## Tóm tắt

- Lỗi chỉ được sửa trong cuộc trò chuyện sẽ quay lại nếu không ghi vào chỗ phiên sau đọc hoặc máy chạy.
- CLAUDE.md và memory là văn bản model có thể không theo; hook và script kiểm tra thì chạy bằng máy.
- Lỗi lặp lần hai và kiểm được bằng máy thì nên thành kiểm tra có test.
- Nhật ký sự cố và quyết định bền là hai thứ khác nhau.
- Có thể nhờ agent đề xuất sửa harness, nhưng người duyệt rồi mới áp dụng.

## Khi nào nên dùng

Bạn sửa agent: "đừng dùng `sleep` cứng trong test". Tuần sau nó làm lại, vì phiên mới không có cuộc trò chuyện cũ. Công việc của người dựng **harness** (khung bọc quanh model: chỉ dẫn, hook, kiểm tra) là chuyển bài học sang chỗ bền hơn.

Đáng làm khi lỗi đã lặp, hoặc mới một lần nhưng hậu quả nặng. Không đáng với việc một lần: mỗi rule thừa tốn context và làm rule quan trọng bị loãng.

## Cơ chế

Claude Code có hai kênh ký ức xuyên phiên ([memory](https://code.claude.com/docs/en/memory), kiểm 19/12/2026):

- **CLAUDE.md** (file chỉ dẫn do bạn viết): nên dưới 200 dòng mỗi file; dài hơn thì ăn context và giảm mức tuân thủ. Phần chỉ cần cho một nhóm file thì chuyển sang rule có phạm vi theo đường dẫn, chỉ nạp khi agent đụng file khớp.
- **Auto memory** (ghi chú Claude tự viết từ lời bạn sửa): `MEMORY.md` là chỉ mục, mỗi ký ức một file chủ đề; chỉ 200 dòng hoặc 25KB đầu của `MEMORY.md` được nạp lúc bắt đầu phiên. Bật tắt bằng `/memory` hoặc `autoMemoryEnabled`. Các file này không bị dọn theo `cleanupPeriodDays`.

Cả hai là văn bản. Muốn ràng buộc chạy bằng máy thì dùng hook, script hoặc CI. Claude Code có sự kiện `SessionStart` và `SessionEnd` để gắn hook ở đầu và cuối phiên; ràng buộc chi tiết của hai sự kiện này chưa kiểm chứng trong bài ([hooks](https://code.claude.com/docs/en/hooks)). Xem thêm [B5-L1](B5-L1-vong-doi-su-kien-va-hop-dong.md).

## Kỹ thuật

### 1. Tìm nguyên nhân trước khi sửa

Hỏi lỗi đến từ đâu. Mạng hỏng, thiếu quyền hay thiếu công cụ thì sửa môi trường; thêm lời dặn cho agent không giúp gì. Nếu do chỉ dẫn thiếu hoặc do agent làm sai, đi tiếp xuống sơ đồ dưới. Dựa trên lệnh và output cụ thể, đừng dựa trên trí nhớ về phiên.

### 2. Chọn bậc cứng vừa đủ

```mermaid
flowchart TD
  S["Lỗi lặp lại lần hai"] --> Q1{"Hướng dẫn viết sai hoặc thiếu?"}
  Q1 -- "Có" --> P1["Sửa skill hoặc CLAUDE.md"]
  Q1 -- "Không" --> Q2{"Kiểm được bằng máy?"}
  Q2 -- "Có" --> P2["Kiểm tra có test, chạy trong CI hoặc hook"]
  Q2 -- "Không" --> Q3{"Chỉ đúng cho một vùng file?"}
  Q3 -- "Có" --> P3["Rule theo đường dẫn"]
  Q3 -- "Không" --> P4["Một dòng CLAUDE.md hoặc memory"]
```

Rule theo đường dẫn là file trong `.claude/rules` có `paths`:

```markdown
---
paths:
  - "tests/**"
---
Không dùng sleep cứng. Chờ theo điều kiện quan sát được.
```

### 3. Tách nhật ký khỏi quyết định

Nhật ký ghi sự cố: ngày, triệu chứng, lệnh, kết quả. Nó rẻ, nhiều và dễ lỗi thời. Quyết định bền (chọn gì, vì sao, đã loại gì) để trong **ADR** (bản ghi quyết định kiến trúc) hoặc tài liệu hiện hành, ít và được duyệt. Chỉ chuyển sang khi bài học còn đúng sau sự cố.

### 4. Đề xuất trước, áp dụng sau

Cuối phiên dài, bạn có thể nhờ Claude liệt kê những chỗ bạn đã phải sửa nó và đề xuất nơi ghi lại. Đọc từng đề xuất trước khi đổi CLAUDE.md, skill hay hook: một thay đổi sai ở harness dùng chung làm lệch mọi phiên sau.

## Bẫy thường gặp

- **Kiểm tra sai ngưỡng.** Một gate đòi số lượng cứng (ví dụ mỗi module đủ mười test) sinh nội dung chèn cho đủ. Sửa luật cũng là đúc kết.
- **Từ chối thứ vô hại.** Checker bắt cả cách viết hợp lệ thì người ta tìm cách né. Nới nó cũng cần test.
- **Kiểm tra không có test** hỏng im lặng: đường dẫn sai, thư mục rỗng, vẫn xanh.
- **Lời dặn không giới hạn được quyền ghi.** Agent bị bảo "chỉ ghi file này" vẫn có thể ghi chỗ khác. Cần PreToolUse hook hoặc permission, xem [B5-L2](B5-L2-guardrail-va-giao-thuc-xin-phep.md).
- **Guardrail bị vòng qua** bằng cách viết lệnh khác đi. Ghi rõ: bị chặn thì dừng và báo cáo.
- **CLAUDE.md phình.** Mỗi sự cố thêm một đoạn thì sớm quá 200 dòng. Định kỳ gỡ thứ đã có kiểm tra máy lo.
- **Secret đi theo bài học.** Đừng chép transcript hay log thô vào skill hoặc commit.

## Tự làm thử

Trong thư mục trống `improve-lab`:

1. `mkdir -p fixtures/good fixtures/bad`
2. Ghi một dòng vào `fixtures/bad/a.js`: `await sleep(5000);` và vào `fixtures/good/a.js`: `await waitFor(ready);`.
3. Tạo `check.sh`:

```bash
dir=${1:-tests}
[ -d "$dir" ] || { echo "khong co thu muc $dir"; exit 2; }
if grep -rnE 'sleep\([0-9]+\)' "$dir"; then exit 1; fi
```

4. Chạy `sh check.sh fixtures/bad; echo "exit=$?"`, phải ra dòng vi phạm và `exit=1`.
5. Chạy trên `fixtures/good`, phải ra `exit=0`.
6. Chạy `sh check.sh khong-co`, phải ra `exit=2`: thiếu thư mục không được tính là đạt.
7. Viết `journal.md` vài dòng: ngày, triệu chứng, lệnh tái hiện, cách đã sửa.
8. Chép rule mẫu ở trên vào `.claude/rules/tests.md`.

Xong khi lệnh sau in `OK`:

```bash
sh check.sh fixtures/bad >/dev/null; [ $? -eq 1 ] && sh check.sh fixtures/good && echo OK
```

## Đối chiếu với dự án của bạn

1. **CLAUDE.md dài bao nhiêu?** `wc -l` từng file. Quá 200 dòng thì tách rule theo đường dẫn hoặc gỡ dòng thừa.
2. **Lời dặn nào lặp mà kiểm được bằng máy?** Đọc CLAUDE.md và rules. Có thì viết lint hay script; thứ cần phán đoán thì giữ là chữ.
3. **Mỗi kiểm tra có test không?** Mở script trong hook và CI. Tốt: có mẫu xấu làm nó đỏ. Linter phổ biến đã được kiểm sẵn thì không cần.
4. **Sự cố được ghi ở đâu?** Tìm thư mục journal, issue hay changelog. Không có thì bắt đầu một file; dự án ngắn hạn có thể bỏ.
5. **Quyết định bền có tách khỏi nhật ký không?** Thiếu thì thêm một file quyết định.
6. **Auto memory có gì?** Xem bằng `/memory`: mục sai, cũ, hoặc nên thành rule của cả đội.
7. **Ai duyệt thay đổi harness?** Xem lịch sử `.claude/`. Tốt: qua review như code. Cấu hình cá nhân thì tự duyệt là đủ.

## Nguồn

- [How Claude remembers your project (memory)](https://code.claude.com/docs/en/memory), kiểm 19/12/2026
- [Hooks](https://code.claude.com/docs/en/hooks): chưa kiểm chứng trong bài này
