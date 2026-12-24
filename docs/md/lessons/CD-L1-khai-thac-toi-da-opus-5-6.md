---
id: "CD-L1"
title: "Khai thác tối đa Opus 5.6: giao việc lớn, đưa ảnh, đặt giới hạn kiểm tra"
module: "CD"
minutes: 40
last_verified: "2026-12-22"
features: ["effort", "computer use", "subagent reviewer", "CLAUDE.md", "/doctor prompt-audit"]
topics: ["prompt-engineering", "planning-and-delegation", "verification-and-review", "models-and-releases"]
source_post: https://claude.dev/blog/getting-the-most-out-of-opus-5-6/
summary: "Giao trọn bài toán kèm thước đo, đặt giới hạn kiểm tra theo rủi ro và gỡ các luật cũ đang làm Opus 5.6 chậm."
---

# CD-L1 · Khai thác tối đa Opus 5.6

## Tóm tắt

- Giao kết quả mong muốn kèm thước đo tự kiểm được, để ngỏ cách làm.
- Opus 5.6 tự kiểm nhiều hơn đời trước, nên lời nhắc "kiểm lại đi" giờ chỉ làm việc chạy lâu hơn; hãy đặt điểm dừng, kèm ngoại lệ cho việc rủi ro.
- Đưa thẳng ảnh và bản vẽ vào, và hỏi "chỗ nào không khớp nhau".
- Người góp ý nên là subagent mới, có trần số vòng.
- Đổi model thì thử lại effort từ đầu, bắt đầu ở medium.

## Khi nào nên dùng

Bài này diễn giải playbook **Getting the most out of Opus 5.6** của Addy Osmani, đăng ngày 21/12/2026 trên claude.dev, blog kỹ thuật của Anthropic. Con số không có link riêng đều lấy từ [bài gốc](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/) (kiểm 22/12/2026). Đó là số của bên bán, do Anthropic tự chạy và có mục chỉ chạy một lượt, nên hãy đo lại trên việc của bạn.

Dùng khi bạn vừa đổi model và harness cũ bắt đầu thừa, khi có việc dài mà đời trước từng bó tay, hoặc khi vòng kiểm tra tốn nhiều thời gian hơn việc chính. Quy trình mà sai thứ tự là hỏng, như deploy hay migration, vẫn nên ghi từng bước.

## Cơ chế

```mermaid
flowchart LR
  A["Kết quả mong muốn"] --> B["Thước đo"]
  B --> C["Claude chọn cách làm"]
  C --> D["Tự chạy thước đo"]
  D -->|"chưa đạt"| C
  D -->|"đạt"| E["Bạn góp ý cụ thể"]
  E -->|"vòng hai"| C
```

- **Để ngỏ cách làm.** Trong thử thách viết **chess engine** (chương trình chơi cờ) trong một giờ không Internet, Opus 5.6 dựng bản cơ bản, cho tự đấu, rồi huấn luyện một mạng nơ-ron nhỏ để đánh giá thế cờ. Không ai gợi ý bước đó. Nó thắng engine của Opus 5.5 98 trên 100 ván.
- **Việc khó hơn.** Phần mềm cảng mô phỏng: dỡ đủ 360 container so với 89 của Opus 5.5. Tìm điểm chậm lớn nhất của thư viện Python-Markdown: 5/5 lần so với 2/5.
- **Đọc bản vẽ.** Với 12 trang bản vẽ sửa nhà cổ, Opus 5.5 đọc nhầm đoạn gờ mái 25 feet thành 15, Opus 5.6 đọc đúng.
- **Computer use** (Claude nhìn màn hình và điều khiển chuột, phím): ghép xong bộ 144 mảnh cả 5 lần, mỗi lần 13–17 phút; Opus 5.5 không lần nào. Trên gói Pro tính năng này tắt sẵn, bạn tự bật ([computer use](https://code.claude.com/docs/en/computer-use), kiểm 22/12/2026).
- **Hoạt hình và video:** model không sinh ảnh, nó viết code dựng ra. Hãy nói rõ cần chạy trực tiếp (ví dụ 60 khung hình mỗi giây) hay dựng sẵn. Không test nào biết hoạt hình trông đúng chưa.
- **Effort** mặc định là medium. Các mức không tương đương giữa hai đời model, và mức bạn từng lưu cho 5.5 không được mang sang ([changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md), kiểm 22/12/2026).
- **Lớp bảo vệ mới** đôi khi chặn nhầm việc an toàn. Claude Code thường tự chuyển sang model khác và làm tiếp; thấy chặn sai thì gửi `/feedback`.

### Chọn model

| Việc | Bắt đầu với |
|---|---|
| Có bản vẽ, ảnh chụp, 3D hoặc cần chuột | Opus 5.6 |
| Bài toán mở có điểm số để vượt | Opus 5.6 |
| Tính năng, sửa lỗi thường ngày | Opus 5.6 ở medium, có giới hạn test |
| Hỏi đáp nhanh | Opus 5.6 hoặc Sonnet 5.6 ở low |
| Đội agent lớn, nhiều ngày không người trông | Fable 5.2 |
| Prompt đang chạy tốt trên Opus 5.5 | Chạy cả hai rồi so thời gian, chi phí |

## Kỹ thuật

**1. Mở prompt bằng đích, thước đo, thứ phải giữ nguyên.** Viết không nổi thước đo nghĩa là việc chưa sẵn sàng để giao. Ví dụ cho việc tối ưu:

```text
`slug.mjs` chạy chậm. Đo bằng `node bench.mjs` trước, sửa nguyên nhân lớn nhất,
chỉ giữ thay đổi nếu nhanh hơn rõ rệt và `node --test` vẫn qua.
Không sửa file test. Báo thời gian trước và sau.
```

**2. Hỏi chỗ lệch** khi đưa từ hai nguồn trở lên (ảnh và code, spec và test): "Chỗ nào không khớp nhau?". Bạn biết tài liệu sai ở đâu, và thấy model có đọc thật không.

**3. Đổi yêu cầu giữa chừng** bằng bốn ý: thay đổi nằm ở đâu (ảnh đánh dấu hoặc diff); chỗ không đánh dấu giữ nguyên; tiêu chí đạt vẫn là danh sách cũ, kèm đường dẫn; ghi kết quả vào thư mục mới để so.

**4. Computer use:** tả cách điều khiển (cuộn làm gì, khi nào hai phần dính nhau) để đỡ tốn ảnh chụp, và đừng ngắt sớm.

**5. Kiểm theo rủi ro.** Sửa nhỏ thì kiểm phần đã đổi một lần rồi dừng. Bản người khác sẽ xem thì cho subagent mới chỉ ra chỗ tệ nhất, sửa, so hai bản mà không biết bản nào mới, tối đa hai vòng. Vòng hai tả kết quả cụ thể, không viết "làm cho đẹp hơn". Việc khó quay lại thì kiểm đủ mức cần. Bốn dòng cho `CLAUDE.md`:

```markdown
- Run the tests for what changed once, then the whole suite once at the end.
- Do not benchmark or rerun passing checks unless asked.
- If you see other work worth doing, list it at the end instead of doing it.
- A hard-to-reproduce bug or a risky change gets as much checking as it needs.
```

**6. Việc dài.** "Làm trong khoảng 60 phút" giúp nhanh hơn đáng kể, nhưng có lượt dừng khi chưa xong, nên chỉ dùng khi bạn sẽ tự xem lại. Nhờ nó nói kế hoạch một hai câu và báo khi đổi hướng hay chạy lệnh lâu.

**7. Đa agent.** Opus 5.6 đôi khi dừng chỉ vì agent khác phản đối, kể cả phản đối sai. Coi cảnh báo của agent khác là điều cần kiểm, không phải luật ([hướng dẫn prompt](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6), kiểm 22/12/2026); luật an toàn và cổng duyệt của người thì giữ nguyên. Ghi luật quan trọng thẳng vào `CLAUDE.md`.

**8. Bỏ luật văn phong cũ** kiểu "hy sinh ngữ pháp cho ngắn", vì nó làm câu trả lời khó đọc. `/doctor prompt-audit` tìm giúp; cần v2.1.283 trở lên ([commands](https://code.claude.com/docs/en/commands), kiểm 22/12/2026).

**Nếu tự gọi API** (Claude Code đã lo sẵn): đặt `max_tokens` 128.000 cho agent viết code và bật streaming; chừa ít nhất 16.000 token cho compaction (64.000 ở xhigh, max); không sửa tin nhắn, tool hay system prompt của lượt trước, nếu không nhận lỗi 400; đọc `stop_reason` trước khi parse JSON.

## Bẫy thường gặp

- **Thước đo sai.** Một test đòi giá trị đã lỗi thời, kèm lệnh "sửa cho qua", có thể khiến agent phá đoạn code đang đúng.
- **Chép ba dòng đầu, bỏ dòng ngoại lệ** là tự tháo phanh.
- **Luật trái nhau** giữa `CLAUDE.md`, rules và plugin khiến bạn khó đoán agent theo bên nào. Gỡ mâu thuẫn hoặc ghi rõ bên nào thắng.
- **Vòng review không trần** có thể chạy nhiều giờ.

## Tự làm thử

Bước 3 và 5 gọi model.

1. `mkdir opus-lab && cd opus-lab && git init`.
2. Tạo ba file rồi commit:

```bash
echo 'export const unique = a => a.filter((x, i) => a.indexOf(x) === i);' > slug.mjs
printf 'import { test } from "node:test";\nimport assert from "node:assert/strict";\nimport { unique } from "./slug.mjs";\ntest("unique", () => assert.deepEqual(unique([2, 1, 2, 3, 1]), [2, 1, 3]));\n' > slug.test.mjs
printf 'import { unique } from "./slug.mjs";\nconst a = Array.from({ length: 60000 }, (_, i) => i);\nconsole.time("unique"); unique(a); console.timeEnd("unique");\n' > bench.mjs
git add . && git commit -m baseline
```

3. Mở Claude Code, chọn Opus 5.6, effort medium, gửi prompt ở kỹ thuật 1 và thêm "Ghi hai thời gian vào result.md".
4. Ghi thời gian chạy và số lần Claude gọi lệnh kiểm tra.
5. `git stash -u`, gửi lại ở effort low, ghi hai số đó.
6. Xong khi lệnh sau in `ok`:

```bash
node --test >/dev/null && git diff --quiet HEAD -- slug.test.mjs && test -s result.md && echo ok
```

## Đối chiếu với dự án của bạn

1. **Prompt, skill giao việc có thước đo kiểm được không?** Tìm chữ "tốt hơn", "sạch hơn" không kèm lệnh kiểm. Thay bằng trạng thái quan sát được.
2. **Có luật nào buộc kiểm lặp không?** Đọc CLAUDE.md, rules, skill. Thêm giới hạn kèm ngoại lệ rủi ro; dự án chưa thấy chậm thì để nguyên.
3. **Vòng review có trần và dùng context mới không?** Xem định nghĩa agent reviewer.
4. **Skill làm việc với UI có nhận ảnh và hỏi chỗ lệch không?** Dự án không có UI thì bỏ qua.
5. **Còn luật văn phong cũ không?** Chạy `/doctor prompt-audit`, đọc rồi mới sửa.
6. **Effort và model có được thử lại sau khi đổi đời chưa?** Chạy cùng một việc ở hai cấu hình, so thời gian và chi phí.
7. **"Không cần hỏi" có giới hạn ở việc quay lại được không?** Push, xóa dữ liệu, môi trường thật phải chặn bằng permission hay hook, không chỉ bằng lời nhắc.

Đọc tiếp: [B2-L2](B2-L2-giao-viec-handoff-brief-va-goal.md) về handoff brief, [B2-L3](B2-L3-danh-gia-kiem-chung-truoc-khi-noi-xong.md) về kiểm chứng.

## Nguồn

Chính thức, kiểm 22/12/2026:

- [Getting the most out of Opus 5.6](https://claude.dev/blog/getting-the-most-out-of-opus-5-6/)
- [Thông báo ra mắt](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6)
- [Hướng dẫn prompt cho Opus 5.6](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-6)
- [Changelog Claude Code](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md)
- [Lệnh /doctor](https://code.claude.com/docs/en/commands)
- [Computer use](https://code.claude.com/docs/en/computer-use)
