---
id: "B5-L1"
title: "Vòng đời sự kiện và hợp đồng vào/ra của hook"
module: "B5"
level: 6
minutes: 45
last_verified: "2026-12-19"
features: ["hook events", "hook stdin JSON", "exit code 2", "hookSpecificOutput", "additionalContext", "permissionDecision", "matcher"]
topics: ["hooks", "permissions-and-safety"]
summary: "Viết hook đọc JSON từ stdin, chặn đúng bằng exit 2, bơm context đúng định dạng và thử bằng pipe trước khi cắm vào Claude Code."
---

# B5-L1 · Vòng đời sự kiện và hợp đồng vào/ra của hook

## Tóm tắt

- **Hook** (lệnh chạy tất định tại một sự kiện) nhận JSON ở stdin và trả lời bằng mã thoát hoặc JSON ở stdout.
- Ở sự kiện chặn được, chỉ exit 2 mới chặn; exit 1 là lỗi không chặn, hành động vẫn chạy (trừ khi cấu hình `onFailure: "block"`).
- JSON trên stdout chỉ có tác dụng khi hook thoát 0.
- `PostToolUse` chạy sau khi tool đã xong, nên không hoàn tác được gì.
- Hook thử được bằng pipe JSON giả, không cần mở phiên và không tốn token.

## Khi nào nên dùng

Quy tắc viết trong CLAUDE.md là lời đề nghị: model có thể quên, hiểu lệch hoặc bị lời khác lấn át. Hook là chỗ gắn code tất định vào vòng lặp agent. Đáng dùng khi một việc phải xảy ra mọi lần: chặn force push, chạy kiểm tra sau khi sửa file, nhắc một ràng buộc đúng lúc.

Không đáng khi điều bạn muốn là gợi ý về phong cách, hoặc cần phán đoán theo ngữ cảnh mà một script không làm được. Mỗi hook là một tiến trình chạy thêm và một đoạn code phải bảo trì.

## Cơ chế

```mermaid
sequenceDiagram
  participant M as "Model"
  participant H as "Claude Code"
  participant P as "Hook PreToolUse"
  participant T as "Tool"
  participant Q as "Hook PostToolUse"
  M->>H: "Đề nghị gọi Bash"
  H->>P: "stdin JSON có tool_name và tool_input"
  P-->>H: "Exit 0, exit 2 hoặc JSON quyết định"
  H->>T: "Chạy nếu không bị chặn"
  T-->>H: "Kết quả tool"
  H->>Q: "stdin JSON có thêm kết quả"
  Q-->>H: "additionalContext hoặc lý do phản hồi"
  H-->>M: "Kết quả cộng nội dung hook"
```

### Sự kiện và đầu vào

Sự kiện chia theo nhịp: mỗi phiên (`SessionStart`, `SessionEnd`), mỗi lượt (`UserPromptSubmit`, `Stop`), mỗi lần gọi tool (`PreToolUse`, `PostToolUse`). Còn có `SubagentStart`/`SubagentStop`, `PreCompact`/`PostCompact`, `PermissionRequest`, `ConfigChange`, `FileChanged`, `Notification` và nhiều sự kiện khác ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026). Danh sách còn đổi theo phiên bản, nên coi trang tham chiếu là nguồn đúng.

Mọi hook nhận một đối tượng JSON ở stdin có `session_id`, `transcript_path`, `cwd`, `permission_mode`, `hook_event_name`. Hook của **subagent** (agent phụ có context riêng) có thêm `agent_id` và `agent_type`. Sự kiện tool thêm `tool_name`, `tool_input`, `tool_use_id` ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026). Hook là tiến trình riêng, không chia sẻ bộ nhớ với phiên: mọi thứ nó cần biết phải nằm trong JSON này hoặc trên đĩa.

### Đầu ra: mã thoát và JSON

| Tín hiệu | Ý nghĩa |
|---|---|
| Exit 0 | Thành công; JSON trên stdout được áp dụng. Chữ thường trên stdout chỉ thành context ở một số sự kiện như `UserPromptSubmit`, `SessionStart` |
| Exit 2 | Chặn ở sự kiện chặn được, stderr là lý do. `PreToolUse` chặn lời gọi, `UserPromptSubmit` chặn prompt, `Stop` ngăn việc dừng. Với `PostToolUse`, stderr chỉ được đưa cho Claude |
| Exit khác, kể cả 1 | Lỗi không chặn: hành động tiếp tục, trừ khi cấu hình `onFailure: "block"` |

([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026.)

JSON cho điều khiển chi tiết hơn. Trường chung: `continue` (mặc định `true`; `false` thì Claude kết thúc lượt), `stopReason`, `systemMessage` (cảnh báo cho người dùng). Trường theo sự kiện nằm trong `hookSpecificOutput`, bắt buộc có `hookEventName`, và có thể mang `additionalContext` (được bọc thành system reminder rồi đưa vào context). Với `PreToolUse` còn có `permissionDecision` là `allow`, `deny`, `ask` hoặc `defer`, cùng `permissionDecisionReason` và `updatedInput`. `updatedInput` thay cả đối tượng input, nên phải chép lại các trường không đổi. Khi nhiều hook bất đồng, thứ tự ưu tiên là `deny`, `defer`, `ask`, `allow`; exit 2 tính như `deny`. Chuỗi `additionalContext`, `systemMessage` hoặc stdout bị cắt ở 10.000 ký tự, phần dư lưu ra file kèm bản xem trước ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026).

### Matcher, song song, thời hạn

**Matcher** (bộ lọc chọn hook nào chạy) là `"*"`, rỗng hoặc bỏ trống thì khớp tất cả. Chuỗi chỉ gồm chữ, số, `_`, `-`, dấu cách, `,`, `|` được hiểu là danh sách tên chính xác (`Edit|Write`); có ký tự khác thì là regex JavaScript không neo đầu cuối. Với sự kiện tool, matcher so với `tool_name`. Các hook khớp cùng sự kiện chạy song song, nên đừng giả định thứ tự. Thời hạn mặc định là 600 giây cho hook `command`; `UserPromptSubmit` là 30 giây; các hook `SessionEnd` chia nhau ngân sách 1,5 giây. Hook khai được ở settings người dùng, project, local, managed policy, `hooks/hooks.json` của plugin, hoặc frontmatter của skill và subagent; các tầng gộp lại chứ không ghi đè nhau ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026). Sửa settings giữa phiên thì lúc nào có hiệu lực: chưa kiểm chứng.

## Kỹ thuật

**1. Tách hai đường rõ ràng.** Không đọc được input thì thoát 0 và ghi cảnh báo; đã khớp luật thì thoát 2, kể cả khi ghi log hỏng. Đừng để một `catch` rộng nuốt cả hai. Cho qua khi "chưa biết" tránh việc một lỗi script làm đứng cả phiên; cái giá là bảo vệ rơi mất đúng lúc code có bug, nên phải có log và test.

**2. Lý do chặn viết cho model đọc.** Stderr của exit 2 là thứ Claude thấy để đổi hướng. Ghi cái gì sai và nên làm gì thay thế; chữ "blocked" trơ trụi dẫn tới vòng thử lại tốn token.

**3. Matcher càng hẹp càng tốt.** Hook chỉ cần `Bash` thì đừng bắt `*`. Có thể lọc thêm bằng `if` kiểu `Bash(git *)` ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026).

**4. Dùng `${CLAUDE_PROJECT_DIR}` trong lệnh** để hook vẫn chạy khi thư mục làm việc đã đổi.

**5. Đừng đặt công tắc mở khoá ở nơi agent ghi được.** Nếu cần bypass, dùng biến môi trường do người đặt trước khi mở phiên, không dùng file config trong repo.

**6. Giữ `additionalContext` ngắn.** Mỗi lần bơm là thêm token trong context; 10.000 ký tự là trần, không phải mục tiêu.

Ví dụ hoàn chỉnh, `.claude/hooks/guard.cjs`:

```js
const fs = require('fs');

let input;
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  console.error('guard: cannot parse input, allowing');
  process.exit(0);
}

const command = String(input?.tool_input?.command ?? '');
if (/\bgit\s+push\b[^;&|]*\s(--force|-f)(\s|$)/.test(command)) {
  console.error('Blocked: force push rewrites shared history. Use --force-with-lease, or ask the user to run it.');
  process.exit(2);
}
process.exit(0);
```

`.claude/hooks/note.cjs`, bơm một lời nhắc sau khi sửa file test:

```js
const fs = require('fs');

try {
  const input = JSON.parse(fs.readFileSync(0, 'utf8'));
  if (String(input?.tool_input?.file_path ?? '').endsWith('.test.js')) {
    console.log(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: 'PostToolUse',
        additionalContext: 'A test file changed. Run it before reporting done.',
      },
    }));
  }
} catch {
  console.error('note: cannot parse input');
}
```

`.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [{ "type": "command", "command": "node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/guard.cjs\"" }]
      }
    ],
    "PostToolUse": [
      {
        "matcher": "Edit|Write",
        "hooks": [{ "type": "command", "command": "node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/note.cjs\"" }]
      }
    ]
  }
}
```

Regex trên chỉ là ví dụ: nó đọc chữ trong lệnh, không hiểu shell. Hàng rào lớp này xem [B5-L2](B5-L2-guardrail-va-giao-thuc-xin-phep.md).

## Bẫy thường gặp

- **Exit 1 là cho qua.** Script Node ném exception chưa bắt thoát với mã 1, tức guardrail im lặng để lệnh chạy. Dùng `exit 1` với ý "từ chối" cũng vậy. Mọi đường từ chối nên đi qua một hàm trả 2.
- **Chờ `PostToolUse` hoàn tác.** Tool đã chạy khi hook này nổ. Muốn ngăn phải đặt ở `PreToolUse`.
- **Chặn nhầm vì phân tích văn bản.** `PreToolUse` thấy chuỗi lệnh, không thấy ý định: một mẫu quá rộng có thể khớp chữ nằm trong chuỗi trích dẫn.
- **Hook bắt `*` sau mọi tool.** Chi phí tính bằng thời gian, và bằng context nếu hook in chữ. Cách đo xem [B5-L5](B5-L5-dung-hook-ben-thu-vien-hieu-nang.md).
- **In JSON rồi thoát mã khác 0.** JSON bị bỏ qua.

## Tự làm thử

Cần Node.

1. Tạo thư mục trống: `mkdir -p hook-lab/.claude/hooks && cd hook-lab`.
2. Chép ba file ở trên vào đúng đường dẫn.
3. Chạy `echo '{"tool_name":"Bash","tool_input":{"command":"git push --force"}}' | node .claude/hooks/guard.cjs; echo $?`. Kỳ vọng `2` và lý do ở stderr.
4. Đổi lệnh thành `git status` rồi `git push --force-with-lease`. Kỳ vọng `0` cả hai.
5. Chạy `echo 'not json' | node .claude/hooks/guard.cjs; echo $?`. Kỳ vọng `0` kèm cảnh báo.
6. Mở Claude Code trong thư mục này, nhờ chạy `git push --force origin x`, đọc lý do trong phản hồi.
7. Nhờ tạo `a.test.js` và xem lời nhắc có ảnh hưởng tới bước tiếp theo không.

Xong khi lệnh sau in `OK`:

```bash
run() { echo "{\"tool_input\":{\"command\":\"$1\"}}" | node .claude/hooks/guard.cjs 2>/dev/null; echo $?; }
[ "$(run 'git push -f')" = 2 ] && [ "$(run 'git status')" = 0 ] && echo '{"tool_input":{"file_path":"a.test.js"}}' | node .claude/hooks/note.cjs | grep -q additionalContext && echo OK
```

## Đối chiếu với dự án của bạn

1. **Quy tắc chữ nào đang bị bỏ qua lặp lại?** Đọc CLAUDE.md và hỏi người dùng. Tốt: quy tắc bắt buộc đã có hook. Nếu quy tắc hiếm khi bị phạm thì để nguyên.
2. **Hook chặn nào có đường thoát bằng exit 1?** Tìm `exit 1`, `sys.exit(1)` và code không bắt lỗi trong mọi script hook. Đổi đường từ chối sang 2.
3. **Matcher có rộng hơn cần không?** Mở khối `hooks` trong các file settings. Hook bắt `*` mà chỉ xử lý một tool thì thu hẹp. Hook ghi log mọi tool có thể cố ý.
4. **Lý do chặn có chỉ đường khác không?** Đọc chuỗi stderr. Thiếu "nên làm gì" thì bổ sung.
5. **Hook có test bằng JSON giả không?** Tốt: mỗi hook chặn có ca chặn, ca cho qua, ca JSON hỏng. Thiếu thì thêm trước khi sửa luật.
6. **Có công tắc tắt hook mà agent tự ghi được không?** Nếu có, chuyển sang biến môi trường hoặc managed settings. Hook chỉ để nhắc thì để nguyên.

## Nguồn

- [Hooks reference](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026
