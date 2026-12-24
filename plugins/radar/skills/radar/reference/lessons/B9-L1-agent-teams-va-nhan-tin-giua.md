---
id: "B9-L1"
title: "Agent teams và nhắn tin giữa phiên"
module: "B9"
level: 8
minutes: 45
last_verified: "2026-12-24"
features: ["agent teams", "cross-session messaging", "shared task list", "TaskCompleted hook"]
topics: ["agent-teams-and-workflows", "subagents-and-orchestration", "token-optimization", "permissions-and-safety"]
summary: "Chọn giữa subagent, nhắn tin giữa phiên và agent team, rồi dựng một đội có quality gate và điểm dừng rõ."
---

# B9-L1 · Agent teams và nhắn tin giữa phiên

## Tóm tắt

- **Agent teams** (đội nhiều phiên Claude Code tự phối hợp) là tính năng thử nghiệm, tắt mặc định, chỉ có ở CLI và không có trong Desktop.
- Chỉ lập đội khi các agent cần nói chuyện **với nhau**; nếu chỉ cần kết quả, **subagent** (agent phụ có context riêng) rẻ hơn.
- Token tăng gần tuyến tính theo số teammate.
- Trong một số trường hợp, plan của teammate được tự duyệt mà lead không đọc, nên đừng coi duyệt plan là cổng an toàn.
- Tin nhắn giữa phiên không bao giờ được tính là bạn đồng ý, và tin bị giữ có thể hết hạn rồi mất.

## Khi nào nên dùng

Một việc lớn thường cần nhiều góc nhìn: test chập chờn vì chờ sai, vì locator, hay vì tiêu chí kiểm yếu? Một agent điều tra tuần tự dễ bám vào giả thuyết đầu tiên. Đội có thể tranh luận để bác bỏ nhau. Cái giá là token, quyền hạn lan sang nhiều phiên và trạng thái khó theo dõi.

Đáng dùng khi có ít nhất hai, ba luồng thật sự độc lập hoặc các giả thuyết cạnh tranh cần phản biện, và mỗi luồng có file đầu ra riêng. Không đáng khi việc tuần tự, mọi luồng sửa chung một file, hay chỉ cần một câu trả lời gọn.

## Cơ chế

```mermaid
flowchart TD
  Q{"Agent cần trao đổi với nhau?"}
  Q -->|"Không, chỉ cần kết quả"| S["Subagent"]
  Q -->|"Có"| W{"Ai tạo các phiên?"}
  W -->|"Bạn tự mở, thỉnh thoảng báo tin"| M["Nhắn tin giữa phiên"]
  W -->|"Claude tạo, có task chung"| D{"CLI tương tác?"}
  D -->|"Có"| T["Agent team"]
  D -->|"Không"| S
```

| | Subagent | Nhắn tin giữa phiên | Agent team |
|---|---|---|---|
| Context | Riêng, trả kết quả về bên gọi | Mỗi phiên tự có | Riêng cho từng teammate |
| Phối hợp | Agent chính quản | Bạn quản | Lead, mailbox, task list |
| Token | Thấp hơn | Mỗi tin tính như một prompt | Cao hơn nhiều |

Nguồn: [agent-teams](https://code.claude.com/docs/en/agent-teams) và [cross-session-messaging](https://code.claude.com/docs/en/cross-session-messaging), kiểm 24/12/2026. Về subagent xem [B6-L1](B6-L1-subagent-gioi-han-tool-va-model.md).

### Agent team

Theo [agent-teams](https://code.claude.com/docs/en/agent-teams) (kiểm 24/12/2026):

- Bật bằng `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`. Cần phiên tương tác; `claude -p` và Agent SDK không tạo teammate.
- Không có bước "tạo đội" riêng. Cấu hình đội sinh sẵn theo tên `session-<8 ký tự đầu của session ID>`. Teammate xuất hiện khi Claude gọi tool Agent kèm `name`, **không hỏi xác nhận**. Vì vậy khi đã bật, một subagent được đặt tên cũng thành teammate.
- Mỗi agent có **mailbox** là file JSON trong `~/.claude/teams/{team}/inboxes/`. Task list nằm ở `~/.claude/tasks/{team}/`, còn lại trên đĩa sau phiên.
- Teammate nạp CLAUDE.md, MCP và skill như phiên thường, **không** thừa kế lịch sử của lead. Trường `skills` trong định nghĩa subagent không được áp cho teammate.
- Teammate khởi động với permission mode của lead; teammate in-process chạy dưới allow/deny đang hiệu lực của lead, và hộp xin quyền hiện ở phiên lead.
- Mỗi phiên một đội, không đội lồng, không đổi lead. Resume phiên để lại teammate in-process ở trạng thái dừng.

Agent teams không có trong Desktop ([desktop](https://code.claude.com/docs/en/desktop), kiểm 24/12/2026).

**Task list không tự có trên model mới.** Các tool `TaskCreate`, `TaskList`, `TaskUpdate` mặc định chỉ có trên Opus 4.7, Sonnet 4.6, Haiku 4.5 và cũ hơn; model khác phải đặt `CLAUDE_CODE_ENABLE_TODO_TOOLS=1` ([tools-reference](https://code.claude.com/docs/en/tools-reference), kiểm 24/12/2026). Thiếu nó, đội chỉ phối hợp bằng tin nhắn.

**Hook chất lượng** có ba sự kiện: `TaskCreated`, `TaskCompleted`, `TeammateIdle`. Exit code 2 lần lượt huỷ việc tạo task, không cho đánh dấu xong, giữ teammate làm tiếp. Ba sự kiện này bỏ qua `matcher` ([hooks](https://code.claude.com/docs/en/hooks), kiểm 24/12/2026). Hợp đồng vào/ra xem [B5-L1](B5-L1-vong-doi-su-kien-va-hop-dong.md).

### Nhắn tin giữa phiên

Theo [cross-session-messaging](https://code.claude.com/docs/en/cross-session-messaging) (kiểm 24/12/2026):

- Cần v2.1.224 trở lên trên macOS. Claude dùng `ListAgents` tìm đích và `SendMessage` để gửi; bạn gõ `/list-agents` để xem. Trên cùng máy, tin đi qua socket cục bộ.
- Tin chỉ là văn bản, không kèm lịch sử hay file, không được tính là bạn đồng ý và không chạy được slash command.
- `crossSessionInbound` nhận `accept`, `hold`, `refuse`. Không đặt thì Claude Code chia hai lớp: phiên bypass permissions và mọi phiên còn lại; tin đi từ lớp này sang lớp kia bị giữ.
- Desktop không hiện được hộp duyệt, nên tin bị giữ nằm chờ tới hạn `dialogExpiry` (mặc định 5 phút) rồi mất.

Desktop còn cho Claude liệt kê và nhắn các phiên Code khác của chính app; bề mặt này không thấy phiên mở từ Terminal, dù cross-session messaging vẫn nhắn được chúng ([desktop](https://code.claude.com/docs/en/desktop), kiểm 24/12/2026).

## Kỹ thuật

**1. Spawn prompt tự đủ.** Teammate không có lịch sử của lead, nên prompt phải nói: việc gì và để làm gì, được sửa file nào, để kết quả ở đâu, thế nào là xong. Viết ngắn, vì mọi thứ trong đó nằm trong context ngay từ đầu ([costs](https://code.claude.com/docs/en/costs), kiểm 24/12/2026).

**2. Giả thuyết cạnh tranh.** Mỗi teammate một giả thuyết, bắt buộc nêu bằng chứng ủng hộ và bác bỏ, rồi phản biện phát hiện mạnh nhất của người khác.

**3. Mỗi teammate một file.** Bắt đầu bằng đội chỉ đọc (review, điều tra). Báo "xong" chưa phải bằng chứng; lead tự kiểm lại. Teammate rảnh cũng chưa chắc đã làm xong.

**4. Quyết trước chi phí.** Tài liệu ước tính đội dùng khoảng 7 lần token của phiên thường khi teammate chạy plan mode ([costs](https://code.claude.com/docs/en/costs), kiểm 24/12/2026). Điểm khởi đầu được khuyên là ba đến năm teammate, khoảng năm đến sáu task mỗi người ([agent-teams](https://code.claude.com/docs/en/agent-teams), kiểm 24/12/2026). Nói rõ model rẻ hơn cho teammate. Viết sẵn điều kiện dừng: số task, thời gian, mức `/usage`.

**5. Pre-approve lệnh đọc và chạy test** trước khi spawn, nếu không hộp xin quyền dồn về lead và sinh approval fatigue.

**6. Gom tin thành một lần gửi.** Phiên đang rảnh nhận tin sẽ mở lượt mới và gửi lại toàn bộ context ([costs](https://code.claude.com/docs/en/costs), kiểm 24/12/2026).

**7. Gate bằng hook.** Script này không cho đóng task khi teammate chưa viết report của mình:

```bash
#!/bin/bash
# .claude/hooks/require-report.sh
name=$(jq -r '.teammate_name // empty')
[ -z "$name" ] && exit 0
[ -s "$CLAUDE_PROJECT_DIR/reports/$name.md" ] && exit 0
echo "Thiếu reports/$name.md. Ghi report trước khi đóng task." >&2
exit 2
```

```json
{"hooks":{"TaskCompleted":[{"hooks":[{"type":"command",
"command":"\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/require-report.sh"}]}]}}
```

## Bẫy thường gặp

- **Cổng duyệt plan không chắc tồn tại.** Với teammate sinh ra khi lead ở plan mode, nếu bạn không đổi mode của nó, Claude Code tự duyệt plan ngay khi nhận. Lead chỉ xét khi bạn tự đưa một teammate đang chạy vào plan mode bằng Shift+Tab ([agent-teams](https://code.claude.com/docs/en/agent-teams), kiểm 24/12/2026). Hãy giao đọc và viết report ở lượt đầu, đọc report rồi mới giao sửa code.
- **Lời dặn "lead chỉ điều phối" không ép được.** Deny `Edit` cho lead sẽ chặn luôn teammate in-process. Ý tưởng chưa chạy thử: PreToolUse hook chỉ chặn khi input không có `agent_id`.
- **Task trễ trạng thái.** Teammate đôi khi quên đánh dấu xong và chặn task phụ thuộc ([agent-teams](https://code.claude.com/docs/en/agent-teams), kiểm 24/12/2026).
- **Teammate chờ lâu tốn lại cache.** Cache của teammate in-process mặc định chỉ sống 5 phút ([agent-teams](https://code.claude.com/docs/en/agent-teams), kiểm 24/12/2026).
- **Gate mở khi thiếu công cụ.** Máy không có `jq` thì script trên thoát 0. Kiểm `which jq` trước.
- **Đừng phân tích `agent_id`.** Trang hooks chỉ mô tả nó là định danh duy nhất, không hứa định dạng nào ([hooks](https://code.claude.com/docs/en/hooks), kiểm 24/12/2026).

## Tự làm thử

Cần CLI `claude` ([setup](https://code.claude.com/docs/en/setup), kiểm 24/12/2026) và `jq`. Bước 4 tốn token.

1. `mkdir -p team-lab/{tests,reports,.claude/hooks} && cd team-lab && git init`.
2. Viết một, hai file test ngắn vào `tests/`, commit.
3. Lưu hai khối ở mục Kỹ thuật thành `.claude/hooks/require-report.sh` và `.claude/settings.json`, rồi `chmod +x` script. Thử gate không cần model; phải in `2`:

```bash
echo '{"teammate_name":"flaky"}' | CLAUDE_PROJECT_DIR="$PWD" .claude/hooks/require-report.sh; echo $?
```

4. Mở phiên với `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1 CLAUDE_CODE_ENABLE_TODO_TOOLS=1 claude`.
5. Dán: "Spawn three teammates named flaky, locator and oracle, using Sonnet. Each reviews tests/ read-only and writes reports/<its name>.md. Create one task per teammate plus a synthesis task blocked by all three; you write reports/synthesis.md. Have them challenge each other's top finding once, then shut them down."
6. Trong lúc chạy, chọn teammate bằng phím mũi tên để đọc; Ctrl+T bật tắt task list.
7. Xong khi lệnh sau in `ok`:

```bash
(for f in flaky locator oracle synthesis; do test -s reports/$f.md || exit 1; done; [ -z "$(git status --porcelain tests/)" ] && echo ok)
```

## Đối chiếu với dự án của bạn

1. **Có quy tắc chọn subagent hay đội không?** Đọc CLAUDE.md, rules và skill điều phối. Tốt: mặc định là subagent, đội chỉ khi cần phản biện. Dự án không bật agent teams thì bỏ qua mục 2 đến 5.
2. **Biến bật đội có nằm trong settings của repo không?** Mở `.claude/settings.json`. Nên bật theo từng lần chạy, vì khi bật, ủy quyền thường cũng có thể thành teammate.
3. **Spawn prompt có đủ bối cảnh và chỉ rõ ai sửa file nào không?** Tốt: mỗi teammate có file đầu ra riêng. Thiếu thì thêm mẫu vào skill.
4. **Có quality gate bằng hook không, và nó kiểm gì?** Tìm `TaskCompleted`. Kiểm nội dung (file và dòng bằng chứng) tốt hơn chỉ kiểm file tồn tại.
5. **Điều kiện dừng được viết sẵn chưa?** Số teammate, thời gian, mức `/usage`. Dự án hiếm khi lập đội thì ghi ngay trong lời gọi là đủ.
6. **Quy trình có dựa vào duyệt plan hay tin nhắn làm sự đồng ý không?** Nếu có, thay bằng người đọc report trước khi cho sửa.
7. **Đội dùng Desktop đã biết giới hạn chưa?** Ghi rõ agent teams không chạy ở đó và đặt `crossSessionInbound` có chủ ý.

## Nguồn

Kiểm 24/12/2026:

- [Agent teams](https://code.claude.com/docs/en/agent-teams)
- [Cross-session messaging](https://code.claude.com/docs/en/cross-session-messaging)
- [Desktop](https://code.claude.com/docs/en/desktop)
- [Tools reference](https://code.claude.com/docs/en/tools-reference)
- [Hooks](https://code.claude.com/docs/en/hooks)
- [Costs](https://code.claude.com/docs/en/costs)
- [Setup](https://code.claude.com/docs/en/setup)
