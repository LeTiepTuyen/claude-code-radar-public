---
id: "B0-L1"
title: "Vòng lặp agent từ bên trong"
module: "B0"
level: "foundation"
minutes: 45
last_verified: "2026-12-18"
features: ["agentic loop", "permissions", "permission modes", "hooks", "prompt caching", "session transcripts"]
topics: ["agent-fundamentals", "token-optimization"]
summary: "Vẽ lại vòng lặp của một phiên thật, biết bước nào tốn token, bước nào cần quyền và ai quyết định."
---

# B0-L1 · Vòng lặp agent từ bên trong

## Tóm tắt

- Claude Code là một vòng lặp: model xin gọi tool, máy chạy tool, kết quả quay về model, cho tới khi model trả lời mà không gọi tool.
- Một kết quả tool dài không trả tiền một lần: nó được gửi lại ở mọi request sau cho tới khi lịch sử được tóm tắt.
- Model chỉ đề xuất; hook, luật quyền và permission mode quyết định lời gọi có chạy không.
- Bị từ chối chưa phải là dừng: lời từ chối về model như một kết quả tool và nó thử cách khác.
- Matcher và luật quyền bám theo tên tool, nên một đường đi khác tới cùng dữ liệu có thể lọt.

## Khi nào nên dùng

Bạn giao "chạy test, tìm nguyên nhân test đỏ, sửa lỗi" và nhận về vài chục lời gọi tool. Chi phí, tốc độ và độ an toàn của phiên đó do cơ học vòng lặp quyết định. **Harness** (lớp bọc quanh model: cấp tool, quản context, giữ quyền) chỉ can thiệp được tại các điểm trên vòng lặp.

Học phần này trước khi viết hook, luật quyền hoặc chạy Claude không người trực, và khi một phiên đắt hay chậm mà không rõ vì sao. Chỉ hỏi đáp ngắn thì chưa cần.

## Cơ chế

**Agentic loop** (vòng lặp: model trả `tool_use`, máy chạy tool, gửi `tool_result`, lặp lại) dừng khi model trả lời mà không gọi tool; mỗi vòng là một **turn** (lượt). Agent SDK chạy cùng vòng lặp, cho đặt trần `max_turns` và `max_budget_usd`, mặc định không giới hạn. Tool chỉ đọc như `Read` có thể chạy song song; `Edit`, `Write`, `Bash` chạy tuần tự ([agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop), kiểm 18/12/2026).

```mermaid
flowchart TD
  U["Prompt<br/>UserPromptSubmit"] --> M["Gọi model<br/>TOKEN"]
  M -->|không gọi tool| S["Stop"]
  S -.->|hook chặn để làm tiếp| M
  M -->|tool_use| P["PreToolUse"]
  P -->|deny| R
  P --> Q{"QUYỀN<br/>luật, rồi mode"}
  Q -->|từ chối| R
  Q -->|cho phép| X["Máy chạy tool"]
  X --> O["PostToolUse"]
  O --> R["tool_result<br/>TOKEN ở mọi lượt sau"]
  R --> M
```

### Token nằm ở đâu

Model không nhớ gì giữa các request, nên Claude Code gửi lại system prompt, định nghĩa tool, context dự án, tin nhắn và kết quả tool. **Prompt caching** khớp theo **prefix** (phần đầu request): đổi gì phía trước thì mọi thứ sau nó tính lại. Gói thuê bao còn trong hạn mức được TTL (thời gian sống của cache) 1 giờ cho hội thoại chính, 5 phút cho subagent ([prompt caching](https://code.claude.com/docs/en/prompt-caching), kiểm 18/12/2026). So với giá input thường: ghi cache 5 phút 1,25 lần, ghi 1 giờ 2 lần, đọc mặc định 0,1 lần (Opus và Sonnet 5.5, 5.6: 0,05 lần) ([giá cache](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), kiểm 22/12/2026). Đọc cache bào hạn mức Pro bao nhiêu: chưa kiểm chứng.

Vì vậy một kết quả 5.000 token được ghi cache, rồi được đọc lại ở mọi request sau cho tới khi **compaction** (tóm tắt lịch sử cũ) thay nó.

### Ai quyết định quyền

Hook `PreToolUse` chạy trước. Luật xét theo thứ tự `deny`, `ask`, `allow`; `deny` và `ask` vẫn áp dụng dù hook trả `allow`. Luật do Claude Code thực thi; CLAUDE.md chỉ đổi điều model muốn làm ([permissions](https://code.claude.com/docs/en/permissions), kiểm 18/12/2026). Không luật nào khớp thì **permission mode** (chế độ quyền) quyết:

- **Manual**: đọc file trong thư mục làm việc không hỏi. Sửa file, WebFetch và Bash thì hỏi, trừ lệnh chỉ đọc (`ls`, `cat`, `grep`...) và vài domain tài liệu duyệt sẵn ([permissions](https://code.claude.com/docs/en/permissions), kiểm 18/12/2026).
- **Auto**: đọc và sửa file trong thư mục làm việc được tự duyệt, trừ đường dẫn được bảo vệ. Phần còn lại qua **classifier** (model phụ xét an toàn), thêm một vòng mạng. Tài liệu nói request này tính token ở Enterprise, API và nền tảng cloud, không nhắc gói Pro ([permission modes](https://code.claude.com/docs/en/permission-modes), kiểm 18/12/2026).

Lời từ chối về model dưới dạng `tool_result` và nó thử cách khác ([agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop), kiểm 18/12/2026). Với hook, exit code 2 đưa stderr cho model, nên câu chặn của bạn là một chỉ dẫn mới. Hook khớp cùng sự kiện chạy song song; text hook đưa vào context bị giới hạn 10.000 ký tự mỗi chuỗi ([hooks](https://code.claude.com/docs/en/hooks), kiểm 18/12/2026).

Bash thành công đưa thẳng khoảng 30.000 ký tự, thất bại khoảng 10.000. Trên macOS, `Glob` và `Grep` mặc định không có; Claude tìm bằng `find`, `grep` qua Bash ([tools](https://code.claude.com/docs/en/tools-reference), kiểm 18/12/2026).

## Kỹ thuật

**1. Lọc output test tại nguồn, giữ exit code.** Tránh `| tail`: exit code thành của `tail`, model dễ tưởng test xanh. Ví dụ với một dự án Node:

```bash
node --test > run.log 2>&1; echo "exit=$?"; grep -nE "Error|fail" run.log | head -n 40
```


**2. Chốt model và effort từ đầu phiên.** Đổi model làm mất cache; đổi effort cũng vậy trên đa số model ([prompt caching](https://code.claude.com/docs/en/prompt-caching), kiểm 18/12/2026).

**3. Đẩy phần dò tìm sang subagent.** Chỉ bản tóm tắt quay về context của bạn ([how Claude Code works](https://code.claude.com/docs/en/how-claude-code-works), kiểm 18/12/2026). Tổng token chưa chắc giảm, nhưng phiên chính nhẹ hơn.

**4. Hook đã cho qua ngoại lệ thì trả `ask`, đừng trả `allow`.** Đây là lời khuyên của chúng tôi: `allow` bỏ luôn câu hỏi cho cả lời gọi, gồm mọi phần khác của cùng một lệnh shell. Cái giá là thêm prompt, và lượt chạy không người trực sẽ kẹt hoặc bị từ chối. Xem [B5-L2](B5-L2-guardrail-va-giao-thuc-xin-phep.md).

## Bẫy thường gặp

- **Chặn nhầm tốn lượt.** Mẫu so khớp quá rộng làm model phải hỏi bạn rồi thử lại. Đếm số lần bị chặn trong phiên.
- **Matcher lệch tên.** Matcher dạng `A|B|C` khớp chính xác từng tên ([hooks](https://code.claude.com/docs/en/hooks), kiểm 18/12/2026); tool tên khác không kích hoạt hook và không báo lỗi. Các tool Task mặc định chỉ có trên Opus 4.7, Sonnet 4.6, Haiku 4.5 và cũ hơn ([tools](https://code.claude.com/docs/en/tools-reference), kiểm 18/12/2026), nên hook chờ các tool này có thể im lặng trên model mới.
- **Phủ theo tên tool dễ thủng.** Chặn `Read` và `Bash` mà quên `Grep` thì lỗ lộ ra trên Windows hoặc ở subagent có `Grep` nhưng không có `Bash`. Luật `deny` cho `Read`, ví dụ `Read(./config/private/**)`, áp cả cho `Grep` ở mức best-effort ([permissions](https://code.claude.com/docs/en/permissions), kiểm 18/12/2026).
- **Lộ bí mật qua transcript.** **Transcript** (bản ghi phiên) là plaintext, gồm nội dung file và output lệnh ([.claude directory](https://code.claude.com/docs/en/claude-directory), kiểm 18/12/2026).

## Tự làm thử

Cần Node, Git, thư mục trống.

1. Tạo một test đỏ:

```bash
git init && mkdir -p .claude/hooks
echo 'module.exports = (a, b) => a - b;' > sum.js
cat > sum.test.js <<'EOF'
const assert = require('node:assert');
require('node:test')('sum', () => assert.strictEqual(require('./sum')(2, 3), 5));
EOF
```

2. Viết hook ghi dấu vết. Nó không in gì nên không can thiệp quyết định quyền.

```bash
cat > .claude/hooks/trace.cjs <<'EOF'
const fs = require('fs');
const e = JSON.parse(fs.readFileSync(0, 'utf8'));
const size = v => (v === undefined ? undefined : JSON.stringify(v).length);
fs.appendFileSync(`${process.env.CLAUDE_PROJECT_DIR}/trace.log.jsonl`, JSON.stringify({
  ev: e.hook_event_name, tool: e.tool_name, mode: e.permission_mode,
  inChars: size(e.tool_input), outChars: size(e.tool_response),
  transcript: e.transcript_path,
}) + '\n');
EOF
cat > make-settings.cjs <<'EOF'
const run = [{ hooks: [{ type: 'command',
  command: 'node "${CLAUDE_PROJECT_DIR}/.claude/hooks/trace.cjs"' }] }];
const events = ['PreToolUse', 'PermissionRequest', 'PostToolUse', 'Stop'];
require('fs').writeFileSync('.claude/settings.json',
  JSON.stringify({ hooks: Object.fromEntries(events.map(n => [n, run])) }, null, 2));
EOF
node make-settings.cjs && git add -A && git commit -m "chore: baseline"
```

3. Mở phiên Claude Code mới ở thư mục này, chọn **Manual** trước tin nhắn đầu. Gửi: "Chạy node --test, sửa lỗi, chạy lại."

4. Đọc transcript. Định dạng là nội bộ và đổi giữa các phiên bản ([sessions](https://code.claude.com/docs/en/sessions), kiểm 18/12/2026), nên bảng rỗng thì mở một dòng và chỉnh tên trường.

```bash
cat > loop.cjs <<'EOF'
const fs = require('fs');
const jsonl = f => fs.readFileSync(f, 'utf8').split('\n')
  .flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } });
const file = jsonl('trace.log.jsonl').map(r => r.transcript).filter(Boolean).pop();
const req = new Map();
for (const { message: m } of jsonl(file)) {
  if (!m?.id || !m.usage) continue;
  const u = m.usage;
  const row = req.get(m.id) ?? { input: u.input_tokens,
    cache_ghi: u.cache_creation_input_tokens, cache_doc: u.cache_read_input_tokens, tools: '' };
  for (const b of Array.isArray(m.content) ? m.content : [])
    if (b.type === 'tool_use') row.tools += b.name + ' ';
  req.set(m.id, row);
}
console.table([...req.values()]);
EOF
node loop.cjs
```

Mỗi dòng là một request. Script gộp theo `message.id` vì một phản hồi nhiều tool lặp cùng usage ([cost tracking](https://code.claude.com/docs/en/agent-sdk/cost-tracking), kiểm 18/12/2026; tài liệu nói về SDK, áp cho transcript là suy luận).

5. Chạy `git restore sum.js`, làm lại trong phiên mới ở **Auto**, so số dòng `PermissionRequest`. Hook này chỉ chạy khi sắp hỏi bạn hoặc sắp tự từ chối, còn `PreToolUse` chạy với mọi lời gọi ([hooks](https://code.claude.com/docs/en/hooks), kiểm 18/12/2026).

6. Viết `loop.md`: sơ đồ mermaid của phiên Manual, mỗi lời gọi gắn nhãn token và quyền.

**Xong khi** lệnh này in `XONG`:

```bash
node --test && grep -q '"mode":"default"' trace.log.jsonl && grep -q '"mode":"auto"' trace.log.jsonl && grep -q mermaid loop.md && echo XONG
```

## Đối chiếu với dự án của bạn

1. **Lệnh test và build trả về bao nhiêu chữ?** Chạy lệnh chính, đếm bằng `wc -c`. Tốt: tóm tắt ngắn kèm đường dẫn log, giữ exit code. Dài thì thêm script lọc. Để nguyên nếu output vốn ngắn.
2. **Lệnh nào tự chạy, phải hỏi, bị cấm?** Đọc `permissions` trong `.claude/settings.json`. Tốt: hành động khó đảo ngược nằm ở `deny` hoặc `ask`. Thiếu thì viết luật. Bỏ qua với thư mục thử bỏ đi.
3. **Matcher có khớp đúng tool mà hook chờ không?** So mỗi `matcher` với tên tool trong code hook. Lệch thì sửa. Hook không lọc theo tool thì bỏ qua.
4. **Dữ liệu cấm đọc có còn đường khác không?** Thử liệt kê `Read`, `Grep`, `Bash` tới cùng file. Tốt: có luật `deny` cho file đó. Không có bí mật trong repo thì bỏ qua.
5. **Lượt không người trực làm gì khi gặp prompt?** Xem script CI và lịch chạy. Tốt: mode và allow list được chọn rõ, và có trần lượt hoặc ngân sách. Không chạy tự động thì bỏ qua.

## Nguồn

Kiểm ngày 18/12/2026: [how Claude Code works](https://code.claude.com/docs/en/how-claude-code-works), [agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop), [cost tracking](https://code.claude.com/docs/en/agent-sdk/cost-tracking), [tools](https://code.claude.com/docs/en/tools-reference), [hooks](https://code.claude.com/docs/en/hooks), [permissions](https://code.claude.com/docs/en/permissions), [permission modes](https://code.claude.com/docs/en/permission-modes), [prompt caching](https://code.claude.com/docs/en/prompt-caching), [sessions](https://code.claude.com/docs/en/sessions), [.claude directory](https://code.claude.com/docs/en/claude-directory).

Kiểm ngày 22/12/2026: [giá prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
