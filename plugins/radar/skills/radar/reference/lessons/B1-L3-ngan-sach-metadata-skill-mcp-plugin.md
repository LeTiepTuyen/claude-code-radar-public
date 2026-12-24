---
id: "B1-L3"
title: "Ngân sách metadata: skill, MCP, plugin"
module: "B1"
level: 3
minutes: 45
last_verified: "2026-12-19"
features: ["skill listing budget", "skillOverrides", "disable-model-invocation", "MCP tool search", "claude plugin details", "/skill-doctor", "/context"]
topics: ["token-optimization", "skills", "mcp"]
summary: "Đo token mà skill, MCP, plugin tốn ở mọi lượt và cắt bớt mà không làm hỏng việc chọn skill."
---

# B1-L3 · Ngân sách metadata: skill, MCP, plugin

## Tóm tắt

- Tên và mô tả của skill nằm trong context ở mọi request, kể cả khi không ai gọi skill đó.
- `disable-model-invocation: true` đưa mô tả ra khỏi context mà bạn vẫn gõ `/tên` được.
- `skillOverrides` cắt từ phía settings, không cần sửa file skill; nó không áp cho skill của plugin cài từ marketplace.
- Khi **tool search** (hoãn nạp định nghĩa tool) bật, chi phí cố định của MCP thường nhỏ; kết quả tool mới đắt.
- Mô tả ngắn hơn có thể làm skill ngừng tự bật, nên mỗi lần cắt phải đo cả token lẫn định tuyến.

## Khi nào nên dùng

Danh mục skill lớn dần theo thời gian. Mỗi skill thêm vào là thêm một mô tả trong context của mọi người, kể cả phiên chỉ sửa một dòng README. Hai hậu quả: hạn mức cạn sớm, và các mô tả cạnh tranh nhau khiến model chọn nhầm hoặc không chọn.

Đáng làm khi `/context` cho thấy phần skill, MCP đáng kể, khi cài nhiều plugin, hoặc khi skill bật nhầm. Không đáng khi bạn có vài skill ngắn: công đo và thử định tuyến lớn hơn phần tiết kiệm.

## Cơ chế

### Skill nạp theo ba tầng

Tên cộng mô tả luôn nằm trong context; thân `SKILL.md` chỉ nạp khi skill được gọi và sau đó ở lại hội thoại; tài nguyên đi kèm nạp theo nhu cầu ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026). Vì vậy chi phí cố định tỷ lệ với số skill và độ dài mô tả, không phụ thuộc độ dài thân. Con số "always-on" của plugin được tính từ tên cộng `description` và `when_to_use` ([plugins/measure](https://code.claude.com/docs/en/plugins/measure), kiểm 19/12/2026).

Các giới hạn:

- `description` cộng `when_to_use` bị cắt ở 1.536 ký tự mỗi mục ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026).
- Ngân sách tổng cho danh sách mô tả bằng 1% context window; tràn thì skill ít dùng mất mô tả trước ([skills](https://code.claude.com/docs/en/skills), kiểm 18/12/2026). Đơn vị của 1% (token hay ký tự) và cách tính trên cửa sổ 200K: chưa kiểm chứng.
- `disable-model-invocation: true` (mặc định `false`): mô tả không vào context, Claude không tự gọi được, và chặn preload vào **subagent** (agent phụ có context riêng) ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026).
- `skillOverrides` đặt từng skill ở một trong bốn trạng thái: `on`, `name-only` (Claude chỉ thấy tên, menu `/` vẫn có), `user-invocable-only` (ẩn với Claude, còn trong menu), `off`. Skill không nhắc tới là `on`; skill của plugin cài từ marketplace không bị ảnh hưởng ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026).
- Sau `/compact`, mỗi skill đã gọi được gắn lại tối đa 5.000 token đầu, tổng 25.000, ưu tiên skill gọi gần nhất ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026). Thân dài vì thế không vô hại.

### MCP và tool search

Với tool search bật mặc định, đầu phiên chỉ có tên tool và hướng dẫn của server (cắt ở 4.096 ký tự), định nghĩa đầy đủ nạp khi cần ([mcp](https://code.claude.com/docs/en/mcp), kiểm 18/12/2026). Khi tắt (`ENABLE_TOOL_SEARCH=false`, hoặc model quá cũ trên một số nền tảng) thì định nghĩa nạp hết. Server có ba phạm vi: local, project (`.mcp.json`, chia sẻ qua git), user ([mcp](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026).

### Công cụ đo

`claude plugin details <tên>` chạy ở shell, in danh sách thành phần và "Projected token cost" gồm always-on và on-invoke. Hook và MCP server không có ước tính ở lệnh này; xem MCP bằng `/context` mục "MCP tools". Trong `/plugin`, khi always-on từ 2.000 token trở lên, dòng `Every turn:` được tô nổi. `/skill-doctor` cho biết mỗi skill tốn bao nhiêu và skill nào chưa từng được gọi; `/doctor` khuyên tắt thứ không dùng ([plugins/measure](https://code.claude.com/docs/en/plugins/measure), kiểm 19/12/2026).

Trang đó cũng cảnh báo: Claude dùng mô tả để khớp yêu cầu, nên sau khi cắt phải kiểm bằng eval rằng skill vẫn được gọi ([plugins/measure](https://code.claude.com/docs/en/plugins/measure), kiểm 19/12/2026).

## Kỹ thuật

```mermaid
flowchart TD
  A["Một skill trong danh sách"] --> B{"Model cần tự chọn?"}
  B -->|"không"| C["disable-model-invocation: true"]
  B -->|"có"| D{"Dùng thường xuyên?"}
  D -->|"không"| E["name-only"]
  D -->|"có"| F["Giữ mô tả, viết gọn, đo định tuyến"]
```

**1. Việc chỉ người chạy thì khoá.** Deploy, xuất báo cáo, dọn dữ liệu: thêm `disable-model-invocation: true`.

**2. Skill không thuộc quyền bạn thì cắt ở settings,** ví dụ `.claude/settings.local.json`, đảo lại chỉ bằng một dòng:

```json
{
  "skillOverrides": {
    "export-report": "name-only",
    "legacy-migration": "off"
  }
}
```

**3. Viết mô tả theo mẫu "làm gì, khi nào, không phải khi nào".** Gợi ý của chúng tôi: nhắm dưới 150 ký tự rồi đo, không coi đó là giới hạn chính thức.

**4. Chia plugin theo vai trò** (core, frontend, data) để mỗi repo chỉ bật phần cần. Với plugin từ marketplace, người dùng không cắt từng skill bằng `skillOverrides` được.

**5. Server MCP dùng chung để ở `.mcp.json`,** server thử nghiệm ở local. Server quên tắt ở phạm vi user sẽ theo bạn sang mọi dự án.

**6. Ước lượng nhanh danh mục trong repo** trước khi mở phiên:

```bash
for f in .claude/skills/*/SKILL.md; do
  grep -q '^disable-model-invocation: true' "$f" && continue
  n=$(awk '/^---$/{c++;next} c==1 && /^(name|description|when_to_use):/' "$f" \
    | sed 's/^[a-z_-]*: *//' | tr -d '\n' | wc -m)
  echo "$((n)) $f"
done | sort -rn
```

Script chỉ đọc giá trị viết trên một dòng và không thấy skill của plugin. Chia 4 ra số token thô; tiếng Việt và tên riêng làm phép chia lệch, nên số quyết định là `/context`.

## Bẫy thường gặp

- **Cắt mô tả làm hỏng định tuyến** mà không có lỗi nào. Nếu dựa vào model tự chọn, chạy bộ câu thử trước và sau.
- **Tin phép chia ký tự.** Dùng nó để xếp thứ tự, không để báo cáo.
- **Tưởng `skillOverrides` đã cắt được skill của plugin.** Kiểm lại bằng `/context`.
- **Chỉ đếm số MCP server.** Một kết quả tool khổng lồ, ví dụ dump cả trang, có thể đắt hơn mọi định nghĩa.
- **Thứ luôn bật không có người chịu trách nhiệm.** Skill không ai gọi vẫn trả phí; rà bằng `/skill-doctor` định kỳ.

## Tự làm thử

1. `mkdir -p budget-lab/.claude/skills/triage-flaky budget-lab/.claude/skills/export-report && cd budget-lab && git init`.
2. Mở Claude Code, chạy `/context`, ghi dòng skills vào `measure.md` thành `run1: <số>`.
3. Viết hai `SKILL.md` có `name`, `description` dài chừng 400 ký tự. Phiên mới, `/context`, ghi `run2`.
4. Thêm `disable-model-invocation: true` cho `export-report`. Phiên mới, ghi `run3`.
5. Rút mô tả `triage-flaky` còn dưới 150 ký tự. Phiên mới, ghi `run4`.
6. Gõ "test này lúc xanh lúc đỏ, tìm nguyên nhân" và xem Claude có gọi skill không.

Xong khi `measure.md` có bốn dòng, `run3` và `run4` nhỏ hơn `run2`, và lệnh sau in ra `OK`:

```bash
[ "$(grep -cE '^run[1-4]: ' measure.md)" -eq 4 ] && grep -q '^disable-model-invocation: true' .claude/skills/export-report/SKILL.md && echo OK
```

## Đối chiếu với dự án của bạn

1. **Skill chiếm bao nhiêu trong `/context`?** Ghi số. Nhỏ và định tuyến tốt thì dừng ở đây.
2. **Skill nào chỉ người chạy mà chưa khoá?** Đọc frontmatter. Khoá, trừ khi cần preload vào subagent.
3. **Skill nào chưa từng được gọi?** Chạy `/skill-doctor`. Chuyển sang `name-only` hoặc `off`; giữ skill hiếm dùng nhưng quan trọng.
4. **Mô tả nào dài hoặc chồng nhau?** Đo độ dài mọi `description` (bài có script), đọc nhóm dài nhất. Viết lại rồi đo định tuyến.
5. **Server MCP nào đang bật mà không dùng?** Xem `.mcp.json` và cấu hình user. Gỡ hoặc đổi phạm vi.
6. **Tool search có đang tắt không?** Tìm `ENABLE_TOOL_SEARCH`. Bật lại nếu không có lý do ghi rõ.
7. **Có bộ câu thử định tuyến không?** Thiếu thì tạo vài câu thật trước khi cắt.

## Nguồn

- [Skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026 (ngân sách 1%: kiểm 18/12/2026)
- [Plugins: measure](https://code.claude.com/docs/en/plugins/measure), kiểm 19/12/2026
- [MCP](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026 (tool search và 4.096 ký tự: kiểm 18/12/2026)
