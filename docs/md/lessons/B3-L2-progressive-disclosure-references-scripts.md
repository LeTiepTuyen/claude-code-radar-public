---
id: "B3-L2"
title: "Progressive disclosure: references, scripts, assets"
module: "B3"
level: 5
minutes: 45
last_verified: "2026-12-19"
features: ["supporting files", "progressive disclosure", "references/ scripts/ assets/", "${CLAUDE_SKILL_DIR}", "skill compaction budget"]
topics: ["skills", "context-and-tokens"]
summary: "Tách một skill dài thành lõi định tuyến và file hỗ trợ chỉ nạp khi cần, rồi kiểm bằng lệnh rằng không đường dẫn nào gãy."
---

# B3-L2 · Progressive disclosure: references, scripts, assets

## Tóm tắt

- **Progressive disclosure** (chỉ nạp phần ngắn trước, chi tiết nạp khi cần) giữ `SKILL.md` làm bản đồ, còn chi tiết nằm ở file khác.
- Thân `SKILL.md` đã nạp thì ở lại hội thoại, nên mỗi dòng thừa còn chiếm context ở các lượt sau.
- Script được chạy chứ không được nạp: chỉ đầu ra vào context.
- Model chỉ biết mở một file khi thân skill nói file nào và lúc nào.
- Sau khi nén hội thoại, mỗi skill chỉ còn 5.000 token đầu, nên luật quan trọng phải nằm đầu thân.

## Khi nào nên dùng

Lấy một skill `release-api` của một dự án web. Ban đầu nó có vài bước, rồi lớn dần thành 600 dòng gồm quy ước migration, cách đọc log CI, mẫu release note, bước rollback. Mỗi lần gọi, cả 600 dòng vào hội thoại, dù hôm nay chỉ cần viết release note. Chữ thừa tốn token và còn có thể kéo model sang nhánh sai.

Nên tách khi skill có nhiều nhánh mà mỗi lần chạy chỉ dùng một, hoặc có bước lặp lại cần kết quả giống nhau giữa các lần. Không đáng khi skill ngắn và lần nào cũng dùng hết nội dung: ba file 30 dòng không hơn một thân 90 dòng. Mỗi lần mở thêm file là thêm một lượt đọc, tức là đổi độ trễ lấy context.

## Cơ chế

```mermaid
flowchart TD
  A["Tầng 1: name và description trong danh sách skill"] --> B{"Skill được gọi?"}
  B -- "Không" --> Z["Không tốn thêm"]
  B -- "Có" --> C["Tầng 2: thân SKILL.md vào hội thoại và ở lại"]
  C --> D{"Thân trỏ tới file nào?"}
  D -- "references" --> E["Model đọc file, chữ vào context"]
  D -- "scripts" --> F["Chạy script, chỉ kết quả vào context"]
  D -- "assets" --> G["Chép hoặc điền mẫu vào sản phẩm"]
```

Các sự thật từ tài liệu chính thức ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026):

- **Supporting files** (file hỗ trợ): ngoài `SKILL.md`, skill có thể kèm file khác trong cùng thư mục. Chúng chỉ nạp khi cần, và bạn phải tham chiếu chúng từ `SKILL.md` để model biết khi nào mở.
- Script được chạy, không được nạp: chỉ đầu ra của lệnh đi vào context. Vì thế một script 400 dòng rẻ hơn 400 dòng hướng dẫn.
- Khuyến nghị là giữ `SKILL.md` dưới 500 dòng và đẩy tài liệu chi tiết sang file riêng.
- Thân skill vào hội thoại thành một tin nhắn và ở lại các lượt sau; Claude Code không đọc lại file. Gọi lại với nội dung y hệt chỉ thêm một ghi chú rằng đã nạp.
- **Compaction** (tóm tắt hội thoại cũ): bản gọi gần nhất của mỗi skill được gắn lại nhưng chỉ giữ 5.000 token đầu; mọi skill được gắn lại chia nhau tổng 25.000 token, lấp từ skill gọi gần nhất.
- `${CLAUDE_SKILL_DIR}` trỏ tới thư mục chứa `SKILL.md` (với plugin skill là thư mục con của skill, không phải gốc plugin). Biến này dùng được trong thân và trong quy tắc Bash của `allowed-tools`, nên script đi kèm chạy được mà không hỏi quyền.
- Phần mô tả bị cắt ở 1.536 ký tự trong danh sách skill, xem [B3-L1](B3-L1-giai-phau-skill-md-description.md). Tổng ngân sách của cả danh sách: chưa kiểm chứng trong bài này.

Ba tên thư mục `references/`, `scripts/`, `assets/` trong bài là cách chia chúng tôi khuyên dùng:

| Thư mục | Đựng gì | Tốn context khi |
|---|---|---|
| `references/` | Hướng dẫn chi tiết cho một nhánh | model đọc file |
| `scripts/` | Việc đếm, lọc, định dạng, kiểm tra | chỉ phần đầu ra |
| `assets/` | Mẫu release note, khung cấu hình | chỉ khi model phải đọc để điền |

## Kỹ thuật

**1. Thân skill là bảng định tuyến.** Mỗi dòng ghép một điều kiện với một file. Giải quyết nhánh trước, rồi mới đọc file của nhánh đó.

**2. Viết điều kiện nạp ngay cạnh đường dẫn.** "Khi CI đỏ, đọc `references/ci-log.md`" tốt hơn "xem thêm references", vì model quyết định mở file dựa vào câu quanh đường dẫn.

**3. Chia sao cho điều kiện mở rõ ràng.** "Người dùng yêu cầu rollback thì mở `rollback.md`" là điều kiện kiểm được; một file "kiến thức chung" không kèm điều kiện thì model khó biết khi nào cần.

**4. Giữ ở thân những luật mà sai là hỏng.** Đặt chúng gần đầu để còn lại sau compaction. Luật bắt buộc tuyệt đối thì dùng hook, xem [B3-L3](B3-L3-gate-flag-va-hop-dong-hanh-vi.md).

**5. Giữ một tầng tham chiếu.** Mọi reference được `SKILL.md` trỏ thẳng tới. Khi file này trỏ sang file khác, model có thể chỉ đọc một phần. Đây là khuyến nghị của chúng tôi, chưa kiểm chứng với tài liệu chính thức.

**6. Dùng script khi cần kết quả lặp lại được.** Quy trình viết bằng chữ dao động giữa các lần chạy. Cái giá của script là bảo trì mã, phụ thuộc runtime và quyền chạy.

Ví dụ một thân hoàn chỉnh:

```markdown
---
name: release-api
description: Prepare a release of the API service: changelog, checks, rollback notes.
allowed-tools: Bash(${CLAUDE_SKILL_DIR}/scripts/collect-changes.sh *)
---

Never push a tag while a check is failing.

| When | Do |
|---|---|
| Writing release notes | run `${CLAUDE_SKILL_DIR}/scripts/collect-changes.sh`, fill `assets/release-note.md` |
| CI is red | read `references/ci-log.md` |
| A database migration is included | read `references/migration.md` |
| The user asks to roll back | read `references/rollback.md` |
```

## Bẫy thường gặp

- **Model không bao giờ mở file cần thiết.** Không có lỗi nào hiện ra. Xem trace của phiên để biết file nào đã được đọc.
- **File mồ côi:** reference có trên đĩa nhưng thân không nhắc tên. **Đường dẫn gãy:** thân nhắc file đã đổi tên. Cả hai bắt được bằng vài dòng shell, nên gắn vào CI.
- **Kiểm tĩnh hẹp.** Nó chỉ chứng minh đường dẫn tồn tại, không chứng minh model sẽ mở. Phần đó cần eval, xem [B3-L4](B3-L4-do-skill-bang-eval.md).
- **Cắt cụt sau nén.** Skill có thân dài, gọi sớm trong một phiên dài, có thể mất phần đuôi.
- **Tách mà không đo.** Đây là cách nhanh nhất để làm mất một luật mà không ai hay.

## Tự làm thử

Làm trong thư mục trống. `mkdir -p` tạo nhiều thư mục lồng nhau một lần.

1. Chạy `mkdir -p disclosure-lab/.claude/skills/release-api/references && cd disclosure-lab && git init`.
2. Viết `SKILL.md` trong thư mục skill, khoảng 150 dòng: frontmatter, viết release note, đọc log CI, migration, rollback. Ghi số dòng: `wc -l < .claude/skills/release-api/SKILL.md > before.txt`.
3. Tách: giữ frontmatter, bảng "điều kiện, file" và các luật sai là hỏng. Chuyển ba mục dài sang `references/ci-log.md`, `references/migration.md`, `references/rollback.md`.
4. Lưu đoạn sau thành `check.sh`:
   ```bash
   cd .claude/skills/release-api || exit 1
   bad=0
   for f in $(grep -o 'references/[a-z0-9._-]*\.md' SKILL.md | sort -u); do
     test -f "$f" || { echo "MISSING $f"; bad=1; }
   done
   for f in references/*.md; do
     grep -q "$f" SKILL.md || { echo "ORPHAN $f"; bad=1; }
   done
   [ "$(wc -l < SKILL.md)" -lt $(( $(cat ../../../before.txt) * 40 / 100 )) ] || { echo "TOO LONG"; bad=1; }
   [ $bad -eq 0 ] && echo OK
   ```
5. Đổi tên một file reference, chạy `bash check.sh`, xác nhận thấy `MISSING` và `ORPHAN`, rồi đổi lại.
6. Mở Claude Code, gọi `/release-api` với yêu cầu chỉ về release note, xem model có đọc `rollback.md` không (kỳ vọng: không).

Xong khi `bash check.sh` in ra đúng một dòng `OK`.

## Đối chiếu với dự án của bạn

1. **Thân skill nào dài?** Chạy `wc -l .claude/skills/*/SKILL.md`. Tốt: dưới 500 dòng, và mỗi lần gọi dùng phần lớn nội dung. Thân dài nhiều nhánh thì tách. Để nguyên nếu lần nào cũng cần hết.
2. **Mỗi đường dẫn có điều kiện nạp không?** Đọc câu quanh từng đường dẫn. Thiếu "khi nào" thì viết thêm.
3. **Có file mồ côi hay đường dẫn gãy không?** So file trong thư mục skill với các đường dẫn nhắc trong SKILL.md (bài có lệnh). Có thì sửa và thêm vào CI. File được script đọc chứ không phải model thì không tính là mồ côi.
4. **Luật an toàn nằm ở đâu?** Tìm câu cấm trong skill. Tốt: ở đầu thân hoặc đã có hook. Nằm cuối thân dài hay trong reference thì dời lên.
5. **Có bước "đếm, lọc, định dạng" đang viết bằng chữ không?** Nếu kết quả phải giống nhau giữa các lần, chuyển thành script. Bỏ qua nếu bước đó cần phán đoán.
6. **Script đi kèm có gọi qua `${CLAUDE_SKILL_DIR}` không?** Đường dẫn gõ cứng sẽ hỏng khi skill nằm trong plugin.
7. **Có đo trước khi tách không?** Cần vài tình huống chạy được trên bản cũ và bản mới. Skill nhỏ chỉ gọi tay thì thử tay một lần là đủ.

## Nguồn

- [Skills](https://code.claude.com/docs/en/skills): supporting files, độ dài `SKILL.md`, nén, `${CLAUDE_SKILL_DIR}`, kiểm 19/12/2026
