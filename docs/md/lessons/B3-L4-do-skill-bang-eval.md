---
id: "B3-L4"
title: "Đo skill bằng eval"
module: "B3"
level: 5
minutes: 50
last_verified: "2026-12-19"
features: ["claude plugin eval", "skill eval cases", "no-plugin baseline", "tool_used grader", "skill routing"]
topics: ["evals", "skills"]
summary: "Dựng bộ ca eval cho skill, so với khi không có skill và gắn vào CI để biết sửa xong có lùi không."
---

# B3-L4 · Đo skill bằng eval

## Tóm tắt

- Skill là prompt: đổi một câu có thể làm nó ngừng bật hoặc bật nhầm mà không lỗi nào báo (**silent drift**: hành vi đổi âm thầm).
- Điểm cao một mình không chứng minh gì; phải so với **baseline** (nhánh đối chứng không có skill).
- Bộ ca cần cả ca dương (skill phải bật) và ca âm (không được bật), bằng ngôn ngữ người dùng thật sự gõ.
- Kiểm được bằng code thì đừng dùng model chấm.
- Lời model nói "xong rồi" không phải bằng chứng.

## Khi nào nên dùng

Đáng khi skill cần tự bật, nhiều người dùng, hay được sửa, hoặc khi model có thể đổi. Không đáng khi bạn viết một skill nhỏ cho riêng mình, gọi bằng tay và kiểm kết quả bằng mắt ngay.

Cách ánh xạ cho người quen viết test: ca eval là test case, **grader** (bộ chấm) là oracle, chạy lặp là cách xử lý flakiness, baseline là nhóm đối chứng.

## Cơ chế

```mermaid
flowchart TD
    A["Bộ ca: prompt tự nhiên và grader"] --> B["Nhánh có plugin"]
    A --> C["Nhánh không plugin"]
    B --> F["Grader chấm từng run"]
    C --> F
    F --> G["WITH, W/OUT và Δ mỗi ca"]
    G --> H{"WITH đạt ngưỡng?"}
    H -->|"có"| I["exit 0"]
    H -->|"không"| J["exit 1, đọc trace"]
```

`claude plugin eval` là lệnh shell chạy plugin của bạn qua một bộ ca và chấm điểm; mỗi ca là một prompt cộng một hoặc nhiều grader. Cần Claude Code từ v2.1.269, và git từ 2.31 nếu máy có git ([plugin-evals](https://code.claude.com/docs/en/plugin-evals), kiểm 19/12/2026).

| Chủ đề | Cơ chế ([plugin-evals](https://code.claude.com/docs/en/plugin-evals), kiểm 19/12/2026) |
|---|---|
| Cách chạy | Mỗi run là một phiên không tương tác, cô lập, chỉ nạp plugin đang thử, bắt đầu ở thư mục rỗng |
| Cấu trúc | `evals/<tên-ca>/prompt.md`, `graders/*.md`, `case.yaml` tùy chọn; kết quả ở `evals/results/` |
| Lặp | Mặc định 3 run mỗi ca, điểm là trung bình; đạt khi ≥ `--threshold` (mặc định 1.0) |
| Grader | `regex`, `tool_used`, `tool_order`, `file_exists` không tốn tiền; `llm`, `baseline` gọi model chấm. Không có grader bằng code tự viết |
| Baseline | Báo `WITH`, `W/OUT`, `Δ` cho mỗi ca |
| Kiểm "skill đã bật" | `tool_used` với `tool: Skill` bị loại khỏi điểm khi có hai nhánh, chỉ là chỉ báo. Muốn chấm cả hai thì đặt `arm: both`; kiểm "không được gọi" dùng `min: 0`, `max: 0` |
| Chi phí | Khoảng ca × run lượt agent, nhân đôi nếu có baseline, cộng ba lần gọi judge mỗi grader `llm` mỗi run |
| Mã thoát | 0 đạt; 1 có ca dưới ngưỡng hoặc lỗi chạy; 2 dở dang vì chạm trần chi phí hoặc credential bị từ chối |

Tùy chọn cho CI (cùng trang, kiểm 19/12/2026): `--json <path>`, `--threshold`, `--model`, `--judge-model`, `--trust-plugin`, `--max-cost-usd`, `--ablation none` (một nhánh, rẻ một nửa), `--runs`, `--case`, `--allow-tools`.

Chưa kiểm chứng: giá thực tế của một lượt chạy trên gói của bạn, và việc lệnh này có kích hoạt skill nằm ngoài plugin (ví dụ skill cấp project) hay không.

## Kỹ thuật

**1. Tách ca định tuyến và ca chức năng.** Ca định tuyến hỏi skill có bật không, đo bằng trace, nên prompt không nêu tên skill; trang chính thức dặn viết như người dùng thật sẽ gõ ([plugin-evals](https://code.claude.com/docs/en/plugin-evals), kiểm 19/12/2026). Ca chức năng được phép ép nạp skill, nhưng ghi nhãn riêng. Trộn hai loại thì một ca đỏ không cho biết lỗi ở mô tả hay ở thân.

**2. Viết ca âm trước,** ở vùng chung từ khoá với skill. Ca âm quá xa làm precision cao giả.

**3. Mỗi ca hai grader:** một trên kết quả, một trên các bước (`tool_used`, `tool_order`). Trang chính thức khuyên dùng `regex` trên file cho đầu ra dài, giữ `llm` cho đầu ra ngắn (kiểm 19/12/2026).

**4. Giữ ca holdout** (không dùng để sửa). Sửa mô tả theo ca đỏ lâu ngày sẽ overfit vào chính bộ đó.

**5. Ca phải cần quy ước riêng.** "Viết commit message" thì model tự làm được; một định dạng bug report của đội thì không đoán được.

**6. Dùng fixture thay môi trường thật:** file log cắt gọn, file cấu hình mẫu. Không đưa token hay dữ liệu khách hàng vào.

**7. Chia rẻ và đắt.** Mỗi commit chạy grader không cần judge với `--ablation none`; bộ đầy đủ chạy trước khi phát hành. Ghim cả model và judge, vì đổi judge là đổi thước đo.

Một grader kiểm skill đã bật, viết theo các trường ở bảng trên (đối chiếu cú pháp frontmatter với trang chính thức):

```markdown
---
type: tool_used
tool: Skill
input_match: bug-report
---
```

Một lệnh CI:

```bash
claude plugin eval . --trust-plugin --no-publish --json results.json \
  --model <model-id> --judge-model <model-id> --max-cost-usd 5
```

## Bẫy thường gặp

- **Điểm tuyệt đối đánh lừa.** Ca đạt 1.0 ở cả hai nhánh nghĩa là skill không đóng góp gì ([plugin-evals](https://code.claude.com/docs/en/plugin-evals), kiểm 19/12/2026).
- **Đọc một chỉ số.** `Δ` gần 0 kèm `tool_used: Skill` đỏ: model không chọn skill, sửa `description` (xem [B3-L1](B3-L1-giai-phau-skill-md-description.md)). `tool_used` xanh mà `Δ` âm: nghi judge trước (cùng trang, kiểm 19/12/2026).
- **Baseline bị thiếu thông tin.** Nếu nhánh đối chứng không có tài liệu cần để giải bài, khác biệt đo được là của thông tin, chưa phải của skill. Muốn tách, cho cả hai nhánh cùng đọc được tài liệu đó.
- **Chỉ thử tiếng Anh.** Kết quả định tuyến tiếng Anh không suy ra được cho tiếng Việt.
- **Nới ngưỡng cho xanh** thay vì tìm xem skill hay ca sai.
- **Tác dụng phụ trong eval.** `--allow-tools Bash(...)` cho ca chạy lệnh thật; lệnh shell cần sandbox và máy managed có thể từ chối ([plugin-evals](https://code.claude.com/docs/en/plugin-evals), kiểm 19/12/2026). Đừng cấp quyền ghi rộng.

## Tự làm thử

Lệnh này tốn token thật; `--max-cost-usd` là trần.

1. Kiểm `claude --version` (từ 2.1.269) và `git --version` (từ 2.31). Tạo khung: `mkdir -p skill-eval-lab/{.claude-plugin,skills/bug-report,evals} && cd skill-eval-lab`.
2. Viết `.claude-plugin/plugin.json` với tên `skill-eval-lab`, và `skills/bug-report/SKILL.md` có description "Write a bug report in the team format when someone reports a crash or a defect", thân liệt kê ba mục: Steps, Actual, Expected.
3. Chạy `claude plugin eval init --bare positive-vi`. Trong `prompt.md` viết câu xuề xoà, ví dụ "app crash khi xoay màn hình ở trang login, ghi giúp mình cái bug", và thêm `allowed_tools: [Read, Glob, Grep, Skill]`.
4. Thêm hai grader: `graders/skill-fired.md` như ví dụ, `graders/format.md` loại `regex` hoặc `llm` kiểm đủ ba mục.
5. Thêm ca `positive-en` và `indirect-vi` (dán một log lỗi), mỗi ca hai grader; thêm `negative-vi`, `negative-en` ("giải thích stack trace này giúp mình") với grader "không được gọi" (`min: 0`, `max: 0`, `arm: both`).
6. Vòng rẻ: `claude plugin eval . --runs 1 --ablation none --max-cost-usd 2 --no-publish --json results.json; echo "exit=$?"`.
7. Chạy đầy đủ: `claude plugin eval . --runs 3 --max-cost-usd 5 --no-publish`; ghi bảng `WITH`, `W/OUT`, `Δ`.
8. Cố ý làm hỏng description ("Useful for many things") rồi chạy lại bước 6. Ít nhất một ca dương phải đỏ; ca không bao giờ đỏ là ca vô dụng.

Xong khi lệnh sau in ra `OK`, và bước 8 có ca đổi từ xanh sang đỏ:

```bash
[ "$(ls evals/*/graders/*.md | wc -l)" -ge 8 ] && [ -s results.json ] && echo OK
```

Ca đỏ một lần thì chạy `--case <tên> --runs 5 --ablation none` trước khi sửa skill.

## Đối chiếu với dự án của bạn

1. **Skill nào được tự gọi mà chưa có ca nào?** Liệt kê `SKILL.md` và tìm thư mục `evals/`. Ưu tiên skill dùng nhiều. Skill chỉ gọi tay, kết quả kiểm bằng mắt thì có thể để nguyên.
2. **Có ca âm gần từ khoá không?** Đọc prompt các ca. Chỉ có ca dương thì thêm.
3. **Prompt có giống cách người dùng gõ không?** Tốt: đủ ngôn ngữ đội dùng, không nêu tên skill.
4. **Grader nào là `llm` mà code kiểm được?** Đổi sang `regex` hoặc `file_exists`.
5. **Có so với baseline không?** Tìm `--ablation none` trong CI. Được, miễn trước khi phát hành vẫn chạy đủ hai nhánh.
6. **CI có ghim model, judge, trần chi phí và `.gitignore` cho `evals/results/` không?** Thiếu mục nào thì thêm.
7. **Ca của skill có tác dụng phụ có chạm hệ thống thật không?** Phải chạy bằng fixture; skill đó nên đặt `disable-model-invocation: true`.
8. **Có kết quả nền trước lần sửa gần nhất không?** Không có thì lưu một bản trước khi sửa tiếp.

## Nguồn

- [Test plugins with evals](https://code.claude.com/docs/en/plugin-evals), kiểm 19/12/2026
- [CLI reference](https://code.claude.com/docs/en/cli-reference), kiểm 19/12/2026 (không tìm thấy mục riêng cho `plugin eval`; dựa vào trang plugin-evals)
