---
id: "B3-L1"
title: "Giải phẫu SKILL.md: description là bộ định tuyến"
module: "B3"
level: 5
minutes: 45
last_verified: "2026-12-19"
features: ["SKILL.md frontmatter", "description and when_to_use", "disable-model-invocation", "user-invocable", "paths", "skill listing truncation"]
topics: ["skills", "prompt-engineering"]
summary: "Viết description để model chọn đúng skill, khoá skill có tác dụng phụ và đo độ chính xác định tuyến bằng một bộ câu thử."
---

# B3-L1 · Giải phẫu SKILL.md: description là bộ định tuyến

## Tóm tắt

- Khi model tự chọn **skill** (gói hướng dẫn Claude nạp khi liên quan), nó dựa vào chữ trong `description` và `when_to_use`, chưa đọc thân `SKILL.md`.
- Phần `description` cộng `when_to_use` bị cắt ở 1.536 ký tự trong danh sách skill, nên ý chính phải nằm đầu.
- Skill có tác dụng phụ nên đặt `disable-model-invocation: true`; một câu "đừng tự chạy" trong thân không ngăn được việc nạp.
- Chọn sai skill không sinh lỗi nào; muốn thấy phải đo bằng bộ câu thử.
- Thân skill ở lại hội thoại, nên viết nó như hướng dẫn thường trực.

## Khi nào nên dùng

Một skill có thể chạy tốt với chính tác giả vì họ luôn gõ `/tên-skill`. Vấn đề bắt đầu khi người khác gõ "test login bị đỏ, xem giúp mình" và mong skill phân loại lỗi tự bật. Lúc đó `description` là **router** (bộ định tuyến: thứ quyết định skill nào được nạp). Nó hỏng theo hai kiểu:

- Mô tả quá rộng: skill bật ở việc không phải của nó, ví dụ skill sinh test chen vào lúc đang debug.
- Mô tả quá hẹp, hoặc dùng từ vựng khác người dùng: skill không bao giờ tự bật.

Đáng đầu tư khi skill cần tự bật, nhiều người dùng hoặc có skill làm việc gần giống. Không đáng khi bạn luôn tự gõ `/tên`: đặt `disable-model-invocation: true` là xong.

## Cơ chế

```mermaid
flowchart TD
  U["Câu của người dùng"] --> Q{"Gõ /ten-skill?"}
  Q -- "Có" --> L["Nạp thân SKILL.md"]
  Q -- "Không" --> M["Model đọc danh sách tên và mô tả"]
  M --> C{"Mô tả nào khớp ý định?"}
  C -- "Khớp" --> L
  C -- "Mơ hồ hoặc không khớp" --> N["Không gọi skill, model tự làm"]
  D["Skill đặt disable-model-invocation"] -. "mô tả không có trong danh sách" .-> M
  L --> R["Thân ở lại hội thoại"]
```

### Các trường frontmatter

Mọi trường đều tùy chọn, chỉ `description` được khuyến nghị; trường lạ bị bỏ qua mà không báo lỗi ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026). Tên trường gõ sai vì thế không tự lộ ra.

| Trường | Mặc định | Tác dụng |
|---|---|---|
| `description` | dòng đầu không rỗng của thân nếu bỏ trống | Bộ khớp chính |
| `when_to_use` | không có | Nối vào `description`, cùng tính vào giới hạn 1.536 ký tự |
| `disable-model-invocation` | `false` | `true`: model không tự gọi, mô tả không vào context |
| `user-invocable` | `true` | `false`: ẩn khỏi menu `/`, model vẫn gọi được |
| `paths` | không có | Glob file kích hoạt skill, tính từ thư mục làm việc chính |

([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026.) Với `paths`, trang chính thức nói một số trường hợp dùng thư mục hiện tại của Claude thay vì thư mục chính nhưng không nêu chi tiết: chưa kiểm chứng các trường hợp đó.

### Sau khi skill được gọi

Thân skill vào hội thoại như một tin nhắn và ở lại; Claude Code không đọc lại file. Khi **auto-compaction** (tự tóm tắt hội thoại khi context gần đầy), mỗi skill được gắn lại tối đa 5.000 token đầu, tổng 25.000 ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026).

### Ba chế độ gọi

| Chế độ | Bạn gọi | Model gọi | Mô tả trong context |
|---|---|---|---|
| mặc định | có | có | luôn có |
| `disable-model-invocation: true` | có | không | không có |
| `user-invocable: false` | không | có | luôn có |

([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026.) `disable-model-invocation: true` còn chặn preload vào **subagent** (agent phụ có context riêng) và chặn chạy như scheduled task phạm vi phiên.

Trang skills không nói gì về prompt không phải tiếng Anh. Lời khuyên về tiếng Việt ở đây cần tự đo, tài liệu không bảo đảm.

## Kỹ thuật

**1. Mở đầu bằng việc chính skill làm.** "Triage test end-to-end bị đỏ từ log CI" tốt hơn "Công cụ hỗ trợ test". Phần đầu còn sống khi danh sách bị cắt.

**2. Tách việc và tín hiệu.** `description` nói skill làm gì, `when_to_use` nói lúc nào dùng. Hai trường bị cắt chung, nên tách không cho thêm chỗ.

**3. Chỉ thêm ranh giới khi có chồng lấn thật.** Câu "Not for ..." giảm kích hoạt nhầm giữa hai skill đứng cạnh nhau, nhưng tốn ký tự ở mọi request khi mô tả nằm trong context.

**4. Đưa cách nói của người dùng vào.** Nếu đội nói lẫn Việt và Anh, "chạy lại suite cho mình" và "rerun the suite" có thể không được định tuyến giống nhau. Thêm vài yêu cầu tiếng Việt mẫu vào `when_to_use`, rồi đo.

**5. Để cờ, chế độ, cú pháp con ở `argument-hint` và thân,** không nhồi vào mô tả. Cách tách file xem [B3-L2](B3-L2-progressive-disclosure-references-scripts.md).

**6. Khoá tác dụng phụ từ commit đầu** cho skill xoá dữ liệu, gọi thiết bị thật, deploy hay ghi vào hệ thống ngoài.

**7. Thu hẹp bằng `paths`** khi skill chỉ có nghĩa với một phần repo, ví dụ `tests/**/*.test.ts`. Cách `paths` ảnh hưởng tới việc liệt kê mô tả: chưa kiểm chứng, hãy thử trước khi dựa vào.

Ví dụ hoàn chỉnh:

```markdown
---
name: triage-failed-test
description: Triage a failed end-to-end test from its log and classify the cause as flaky, environment or product bug.
when_to_use: A test or CI run failed and someone asks why, e.g. "test login bị đỏ, xem giúp mình". Not for writing new tests.
---

Read the failing log first. Quote the error line, then name one of the three causes
and the evidence for it. Do not edit test code unless asked.
```

## Bẫy thường gặp

- **Chọn sai im lặng.** Skill bật nhầm hoặc không bật đều không có thông báo. Xem trace của phiên. Câu model tự trả lời "tôi đã dùng skill" không phải bằng chứng.
- **Thử sai cách.** Câu thử nêu tên skill thì không đo định tuyến; skill đứng một mình dễ được chọn hơn khi cạnh tranh trong danh mục thật.
- **Sửa mô tả theo chính bộ câu dùng để chấm.** Giữ riêng vài câu **holdout** (không dùng để sửa) để biết cải thiện có thật không.
- **Cắt mô tả rồi không đo lại.** Cắt để tiết kiệm token có thể làm skill ngừng bật; tài liệu plugin cảnh báo phải kiểm bằng eval sau khi cắt ([plugins/measure](https://code.claude.com/docs/en/plugins/measure), kiểm 19/12/2026). Xem thêm [B3-L4](B3-L4-do-skill-bang-eval.md).
- **Danh mục quá tải.** Càng nhiều mô tả cạnh tranh, mô tả mơ hồ càng dễ thua. Ngân sách tổng của danh sách: chưa kiểm chứng ở đây, hãy xem số thật bằng `/context`.

## Tự làm thử

Mục tiêu: đo **precision** (tỷ lệ lần bật là đúng) và **recall** (tỷ lệ lần cần bật mà có bật).

1. Tạo thư mục trống: `mkdir -p skill-routing-lab/.claude/skills/triage-failed-test && cd skill-routing-lab && git init`.
2. Viết `SKILL.md` trong thư mục skill, chỉ có `name`, `description` rộng kiểu "Help with tests" và vài dòng thân về phân loại test đỏ. Commit (bản A).
3. Ghi `queries.md` đúng 10 dòng, mỗi dòng một câu và kỳ vọng có/không: 4 câu nên bật bằng tiếng Việt tự nhiên, 2 câu nên bật bằng tiếng Anh, 2 yêu cầu gián tiếp nên bật, 2 câu gần giống nhưng không được bật (ví dụ "viết thêm test cho màn hình login").
4. Mở Claude Code trong thư mục này. Gõ từng câu, `/clear` giữa các câu, không nêu tên skill. Ghi vào `results.md` skill có được gọi không.
5. Đếm TP (bật đúng), FP (bật nhầm), FN (bỏ sót), TN (im đúng). Tính precision = TP/(TP+FP) và recall = TP/(TP+FN).
6. Sửa mô tả theo ví dụ ở trên, commit (bản B), lặp bước 4 và 5 mà không sửa `queries.md`.
7. Thêm skill `rerun-suite` có `disable-model-invocation: true`; kiểm rằng câu khớp ý không làm nó tự chạy.

Xong khi lệnh sau in ra `OK` (`results.md` cần một dòng "precision" cho mỗi bản):

```bash
[ "$(git log --oneline | wc -l)" -ge 2 ] && [ "$(grep -c . queries.md)" -eq 10 ] && [ "$(grep -ci precision results.md)" -ge 2 ] && echo OK
```

## Đối chiếu với dự án của bạn

1. **Skill có tác dụng phụ nào model vẫn tự gọi được?** Mở mọi `SKILL.md` trong `.claude/skills/` và plugin. Tốt: skill xoá, deploy, ghi ra ngoài có `disable-model-invocation: true`. Để nguyên nếu tự gọi là chủ ý và đã có permission hay hook chặn, hoặc subagent cần preload.
2. **Mô tả có mở đầu bằng việc skill làm không?** Đọc 100 ký tự đầu. Không rõ hành động và đối tượng thì viết lại rồi đo. Bỏ qua skill chỉ gọi tay.
3. **`description` cộng `when_to_use` có vượt 1.536 ký tự không?** Đếm; vượt thì chuyển chi tiết xuống thân.
4. **Skill gần nhau có ranh giới rõ không?** Đặt các mô tả cạnh nhau; mỗi yêu cầu chỉ nên có một skill nhận. Chồng lấn thì thêm "Not for ..." hoặc gộp.
5. **Mô tả có khớp cách nói của người dùng không?** Thử vài yêu cầu họ đã gõ. Trượt thì thêm câu mẫu vào `when_to_use`.
6. **Có bộ câu thử định tuyến trong repo không?** Tốt: có câu trực tiếp, gián tiếp, gần giống. Thiếu thì tạo trước cho skill hay được tự gọi.

## Nguồn

- [Skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026
- [Plugins: measure](https://code.claude.com/docs/en/plugins/measure), kiểm 19/12/2026
