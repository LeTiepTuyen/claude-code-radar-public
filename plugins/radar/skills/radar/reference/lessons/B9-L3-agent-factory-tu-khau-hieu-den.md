---
id: "B9-L3"
title: "Agent factory: từ khẩu hiệu đến công cụ"
module: "B9"
level: 8
minutes: 45
last_verified: "2026-12-24"
features: ["claude plugin eval", "skill-creator", "subagents", "plugins", "Agent SDK", "Managed Agents"]
topics: ["agent-teams-and-workflows", "evals", "skills", "plugins-and-distribution"]
summary: "Dựng dây chuyền sinh, chấm, phát hành và quản lý skill, agent bằng công cụ thật, với eval làm cổng chặn."
---

# B9-L3 · Agent factory: từ khẩu hiệu đến công cụ

## Tóm tắt

- **Agent factory** (nhà máy sản xuất agent) là chữ của các hãng, chưa có định nghĩa kỹ thuật thống nhất; thứ bạn dựng được là dây chuyền sinh, chấm, phát hành, quản lý.
- Khâu sinh rẻ nhất; thiếu khâu chấm có **baseline** (mốc so sánh không có plugin) thì không biết skill nào có ích.
- Với `claude plugin eval`, `Δ` (phần plugin đóng góp) không bao giờ đổi exit code.
- Eval đạt không có nghĩa an toàn, và khâu chấm sản phẩm không kiểm quyền của agent đang sinh ra nó.
- Cần có luật khai tử, vì không công cụ nào làm hộ.

## Khi nào nên dùng

Nhờ Claude sinh thêm mười skill mất vài phút, còn biết skill nào làm việc tốt hơn thì không tự nhiên mà có. Một "nhà máy" chỉ có khâu sinh đẩy nợ sang người dùng: description tranh nhau định tuyến, metadata phình ra, không ai dám xóa. Cách nghĩ đúng: skill và agent là sản phẩm chưa được tin, eval là test suite của chúng, phát hành phải qua cổng. Khác test thường ở chỗ đối tượng không tất định, nên cần chạy lặp và cần đối chứng.

Đáng dựng khi bạn có nhiều skill, nhiều người dùng, và phải rà lại mỗi lần model đổi. Không đáng cho một skill nhỏ dùng một tuần; dưới chục skill thì người review tay vẫn ổn.

Định nghĩa của các hãng (nguồn cộng đồng, kiểm 18/12/2026): [UX Magazine](https://uxmag.com/articles/what-is-an-ai-agent-factory), [Salesforce](https://www.salesforce.com/br/blog/agent-factory/), [Context Studios](https://www.contextstudios.ai/glossary/ai-agent-factory.md).

## Cơ chế

```mermaid
flowchart LR
  F["Lỗi thật"] --> G["Sinh skill và subagent"]
  G --> E{"Chấm"}
  E -- "Δ không dương" --> G
  E -- "đạt ngưỡng" --> R["Phát hành"]
  R --> M["Version, chi phí, khai tử"]
  M --> F
```

### Sinh

- **Subagent** là file Markdown có frontmatter. Chỉ `name` và `description` bắt buộc, `tools` bỏ trống thì kế thừa mọi tool dành cho subagent, và field gõ sai bị bỏ qua không báo lỗi ([sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 24/12/2026). Agent "read-only" viết nhầm tên field sẽ có đủ quyền mà không ai hay.
- File mới trong `.claude/agents/` được nhận sau vài giây, trừ một số trường hợp như thư mục thêm bằng `--add-dir` (cùng nguồn, cùng ngày).
- **Skill** đặt ở cá nhân, dự án, hoặc phân phối qua plugin và managed settings; skill có tác dụng phụ nên đặt `disable-model-invocation: true` ([skills](https://code.claude.com/docs/en/skills), kiểm 24/12/2026).

### Chấm

Hai công cụ, hai định dạng case, không cái nào đọc được case của cái kia ([plugin evals](https://code.claude.com/docs/en/plugin-evals), kiểm 24/12/2026):

| | skill-creator (plugin chính thức) | `claude plugin eval` |
|---|---|---|
| Dùng khi | Lặp một skill ngay trong phiên | Cổng cho cả plugin, chạy CI |
| Case | `evals/evals.json` trong thư mục skill | Mỗi case một thư mục dưới `evals/` |
| Cách chạy | Một subagent mỗi case, ghi token và thời gian | Phiên headless cô lập mỗi lần chạy |

Cài skill-creator bằng `/plugin install skill-creator@claude-plugins-official` ([skills](https://code.claude.com/docs/en/skills), kiểm 24/12/2026).

Mặc định của `claude plugin eval` ([plugin evals](https://code.claude.com/docs/en/plugin-evals), kiểm 24/12/2026):

- Cần v2.1.269 trở lên. Mỗi case chạy 3 lần có plugin, 3 lần baseline.
- `--threshold` là `1.0`; case dưới ngưỡng làm lệnh exit 1.
- `--max-cost-usd` không giới hạn; chạm trần thì exit 2 với kết quả dở dang. Trần tính theo ước lượng giá niêm yết, không theo hạn mức gói.
- `regex`, `tool_used`, `tool_order`, `file_exists` không tốn model call; `llm` và `baseline` gọi model chấm. Không có grader viết bằng code riêng.
- Run không nạp `.claude/`, `CLAUDE.md`, memory hay skill cá nhân; thứ case cần phải nằm trong plugin.

Cách thiết kế eval cho skill: [B3-L4](B3-L4-do-skill-bang-eval.md).

### Phát hành và quản lý

| Đích | Ai chạy vòng lặp | Hợp với | Cái giá |
|---|---|---|---|
| Plugin | Claude Code của từng người | Đội đã dùng Claude Code | Mỗi máy một môi trường |
| **Agent SDK** | Tiến trình bạn vận hành | Nhúng agent vào công cụ nội bộ | Tự lo hosting, khóa, log |
| **Managed Agents** (beta) | Anthropic chạy harness; sandbox của họ hoặc tự host | Việc dài, bất đồng bộ, theo lịch | Không đủ điều kiện ZDR trừ ngoại lệ self-hosted |

Nguồn: [Agent SDK](https://code.claude.com/docs/en/agent-sdk/overview) và [Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview), kiểm 24/12/2026. Hai điểm dễ vấp: sản phẩm dựng bằng Agent SDK không được dùng đăng nhập hay hạn mức claude.ai nếu chưa được Anthropic chấp thuận, hãy dùng API key; Managed Agents cần beta header `managed-agents-2026-04-01` và hành vi còn có thể đổi. Trong Managed Agents, **agent** (model, system prompt, tool, MCP, skill) được tạo một lần, tham chiếu bằng ID, tách khỏi **environment** và **session**: phần gần nhất với chữ "quản lý".

## Kỹ thuật

1. **Viết case trước, sinh skill sau.** Lấy prompt từ lỗi thật, chạy không skill. Đã đạt thì khỏi sinh.
2. **Quyết luật chơi trước khi chạy:** so với cái gì, kết quả thế nào thì giữ skill, được tốn bao nhiêu. Thấy điểm rồi mới đổi luật thì phép đo mất giá trị.
3. **Chấm rẻ và chắc trước:** grader tất định, rồi rubric, người chỉ xem phần buộc phải phán đoán.
4. **Một grader kết quả, một grader đường đi.** `llm` cho output, `tool_used: Skill` để biết skill có được gọi. `Δ` gần 0 kèm grader này trượt thường là lỗi `description` ([plugin evals](https://code.claude.com/docs/en/plugin-evals), kiểm 24/12/2026).
5. **Lặp bằng một nhánh, chốt bằng hai:** `--runs 1 --ablation none` khi đang sửa, xác nhận ở mặc định 3 run vì một run rất nhiễu (cùng nguồn).
6. **Chia hai tầng cổng**, vì baseline nhân đôi chi phí. Số lượt agent xấp xỉ số case nhân số run, nhân đôi vì baseline, cộng ba lượt chấm ngắn cho mỗi grader `llm` hoặc `baseline` mỗi run (cùng nguồn). Ví dụ: 10 skill, mỗi skill 3 case, 3 run, là 180 phiên agent chưa tính judge. Mỗi PR chạy phần rẻ, trước release chạy đủ.
7. **Đặt trần tiền và giữ báo cáo ở máy:** `--max-cost-usd`, `--no-publish` (cùng nguồn).
8. **Người chấm dùng context riêng,** không thấy transcript của tác giả. Xem [B6-L5](B6-L5-multi-agent-tach-oracle.md).

Manifest tối thiểu của plugin thử:

```bash
mkdir -p skill-factory/.claude-plugin skill-factory/skills
printf '{"name":"skill-factory","version":"0.1.0","description":"Skills lab"}\n' > skill-factory/.claude-plugin/plugin.json
```

## Bẫy thường gặp

- **Công nhân quá quyền.** Một subagent sinh nội dung vừa đọc text không tin cậy, vừa đọc repo, vừa `Write` không giới hạn đường dẫn thì text bị tiêm có thể ghi đè một script sẽ được chạy tự động. Cổng chấm sản phẩm không thấy lỗ này. Luật trong prompt không phải hàng rào.
- **Eval đạt nhưng không an toàn.** Cô lập của `claude plugin eval` giới hạn agent đang được kiểm, không chặn code của plugin; hook và MCP server thật chạy ngoài sandbox, có thể sửa file mà grader đọc ([plugin evals](https://code.claude.com/docs/en/plugin-evals), kiểm 24/12/2026). Plugin người khác viết thì đọc code trước.
- **CI xanh mà skill vô ích.** Case đạt 1.0 cả khi không có plugin vẫn qua. Muốn chặn thì tự đọc `aggregate-result.json` hoặc output `--json` (cùng nguồn).
- **Chỉ đưa vào, không gỡ ra.** Tự đặt luật, ví dụ `Δ` không dương qua hai đời model thì gỡ.

## Tự làm thử

Mỗi run là model call thật. Các lệnh `claude` dưới đây chưa được chạy thử khi viết bài.

1. Kiểm `claude --version` từ 2.1.269. Chạy khối manifest ở trên, `cd skill-factory && git init`.
2. `claude plugin eval init --bare flaky-triage`.
3. Sửa `evals/flaky-triage/prompt.md`: giữ `allowed_tools: [Read, Glob, Grep, Skill]`; thân là câu hỏi thật kèm log, vì mỗi run bắt đầu ở thư mục trống. Ví dụ: "Test login lúc pass lúc fail, log báo `element not interactable`. Phân loại giúp tôi."
4. Sửa `graders/criteria.md` (`type: llm`): PASS nếu nêu một loại nguyên nhân, có bằng chứng từ log, và không coi tăng timeout là cách sửa duy nhất.
5. Chạy mốc chưa có skill: `claude plugin eval . --runs 1 --ablation none --max-cost-usd 1 --no-publish`.
6. Nhờ Claude viết `skills/flaky-triage/SKILL.md` không quá 40 dòng. Thêm `graders/skill-fired.md` với `type: tool_used`, `tool: Skill`, `input_match: '"skill"\s*:\s*"(?:[\w-]+:)?flaky-triage"'`.
7. `claude plugin eval . --max-cost-usd 3 --no-publish`, rồi ghi `result.md` một dòng gồm quyết định (giữ, sửa hay bỏ) và ba số `WITH`, `W/OUT`, `Δ`.
8. Xong khi lệnh sau in `ok` (quyết định bỏ skill vẫn là hoàn thành):

```bash
ls evals/results/*/report.html >/dev/null && grep -q 'W/OUT' result.md && echo ok
```

## Đối chiếu với dự án của bạn

1. **Skill nào đã được đo so với không có skill?** Tìm thư mục `evals/`. Skill quan trọng mà chưa đo là việc đầu tiên; skill chỉ gọi tay, dùng hiếm thì để sau.
2. **Mỗi skill tự kích hoạt có case nên bật và case không nên bật chưa?** Lấy từ việc thật đã ẩn danh.
3. **CI đọc `Δ` hay chỉ exit code?** Mở workflow CI. Nên đọc cả hai, có `--max-cost-usd` và pin model chạy lẫn model chấm.
4. **Agent nào thiếu `tools` tường minh hoặc có field gõ sai?** Mở `.claude/agents/`, kiểm bằng script.
5. **Agent sinh nội dung có quyền rộng hơn việc của nó không?** Xem nó đọc gì và ghi được vào đâu.
6. **Phát hành có version và người duyệt không?** Xem manifest và lịch sử. Dự án một người thì commit history là đủ.
7. **Ai khai tử skill, theo luật nào?** Thiếu thì viết một dòng luật và tên người phụ trách.

## Nguồn

Chính thức, kiểm 24/12/2026:

- [Subagents](https://code.claude.com/docs/en/sub-agents)
- [Skills](https://code.claude.com/docs/en/skills)
- [Test plugins with evals](https://code.claude.com/docs/en/plugin-evals)
- [Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview)
- [Claude Managed Agents overview](https://platform.claude.com/docs/en/managed-agents/overview)

Cộng đồng, kiểm 18/12/2026:

- [UX Magazine](https://uxmag.com/articles/what-is-an-ai-agent-factory)
- [Salesforce](https://www.salesforce.com/br/blog/agent-factory/)
- [Context Studios](https://www.contextstudios.ai/glossary/ai-agent-factory.md)
