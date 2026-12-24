---
id: "B9-L4"
title: "Agent SDK: dựng agent ngoài Claude Code"
module: "B9"
level: 8
minutes: 50
last_verified: "2026-12-24"
features: ["Agent SDK", "SDK hooks", "permission modes", "sessions", "subagents"]
topics: ["agent-sdk", "permissions-and-safety", "hooks"]
summary: "Viết agent chạy không người trông với tool hẹp, hook chặn, trần lượt và chi phí, và biết nó đăng nhập bằng gì."
---

# B9-L4 · Agent SDK: dựng agent ngoài Claude Code

## Tóm tắt

- **Agent SDK** chạy vòng lặp agent của Claude Code bên trong chương trình của bạn; quyền, hook, trần chi phí và cách chạy tiếp phải viết bằng code.
- `allowedTools` là duyệt sẵn, không phải giới hạn; muốn bỏ tool khỏi tầm tay model, dùng `tools` hoặc `disallowedTools`.
- Hook ném lỗi thì mặc định hành động vẫn đi tiếp; đặt `onFailure: "block"`.
- `subtype: "success"` chưa chắc thành công, hãy đọc cả `is_error`.

## Khi nào nên dùng

Trong phiên tương tác, bạn là lớp điều khiển: đọc diff, bấm duyệt, dừng khi agent đi lạc. Khi muốn một việc tự chạy (sau mỗi lần chạy test đêm, đọc log, phân loại lỗi, viết báo cáo), chỗ bạn đứng phải được thay bằng code.

Việc chạy một lần thì `claude -p` với `--output-format json` đã đủ, và tài liệu cũng gợi ý cách này cho ngôn ngữ ngoài Python và TypeScript ([overview](https://code.claude.com/docs/en/agent-sdk/overview), kiểm 24/12/2026). Xem [B8-L1](B8-L1-headless-claude-p-va-json.md). SDK đáng tiền khi quyết định chặn hay cho cần code thật, hoặc ứng dụng phải giữ phiên và xử lý message. Agent team ([B9-L1](B9-L1-agent-teams-va-nhan-tin-giua.md)) là tính năng của CLI, không cấu hình trực tiếp qua tuỳ chọn SDK ([features](https://code.claude.com/docs/en/agent-sdk/claude-code-features), kiểm 24/12/2026).

## Cơ chế

SDK là thư viện Python hoặc TypeScript chạy binary Claude Code, kèm tool dựng sẵn, quyền, phiên, hook, subagent ([overview](https://code.claude.com/docs/en/agent-sdk/overview), kiểm 24/12/2026). Gói mang theo binary, nên đa số trường hợp không cần cài Claude Code riêng ([agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop), kiểm 24/12/2026).

### Đăng nhập và tiền

| Điều trang chính thức nói | Nguồn (kiểm 24/12/2026) |
| --- | --- |
| Quickstart yêu cầu `ANTHROPIC_API_KEY` từ Claude Console, hoặc nhà cung cấp cloud (Bedrock, Vertex, Foundry, Claude Platform on AWS) | [quickstart](https://code.claude.com/docs/en/agent-sdk/quickstart) |
| Người dựng sản phẩm hay dịch vụ, kể cả bằng Agent SDK, nên dùng API key; không được mời người dùng đăng nhập claude.ai hay đẩy request của họ qua gói Free, Pro, Max | [legal](https://code.claude.com/docs/en/legal-and-compliance) |
| Hạn mức công bố của Pro, Max giả định việc dùng cá nhân thông thường Claude Code và Agent SDK | [legal](https://code.claude.com/docs/en/legal-and-compliance) |
| Có `ANTHROPIC_API_KEY` trong môi trường thì nó đứng trên đăng nhập subscription; `claude setup-token` tạo token OAuth một năm của subscription cho CI và script | [authentication](https://code.claude.com/docs/en/authentication) |

Đường tài liệu SDK hướng dẫn là API key, tính tiền theo token, tách khỏi phí gói. Với script cá nhân chạy bằng đăng nhập gói của chính bạn: trang legal cho thấy việc dùng cá nhân Agent SDK được tính đến, nhưng các trang SDK không hướng dẫn cách này, và SDK có nhận đúng đăng nhập trên máy bạn hay không là **chưa kiểm chứng**. Agent dùng chung cho đội: dùng API key hoặc cloud của tổ chức, đừng đưa token cá nhân vào CI chung.

### Cửa quyền có thứ tự

```mermaid
flowchart TD
  T["Model xin gọi tool"] --> H{"PreToolUse hook"}
  H -->|"deny"| X["Chặn"]
  H --> D{"Deny rule khớp?"}
  D -->|"có"| X
  D --> A{"Ask rule khớp?"}
  A -->|"có"| C{"canUseTool"}
  A --> M{"Permission mode"}
  M -->|"tự duyệt"| R["Chạy tool"]
  M --> L{"Allow rule hoặc tool không cần duyệt?"}
  L -->|"có"| R
  L --> C
  C -->|"cho"| R
  C -->|"từ chối"| X
```

Theo [permissions](https://code.claude.com/docs/en/agent-sdk/permissions) (kiểm 24/12/2026): call đã được duyệt sớm không bao giờ tới `canUseTool`, nên kiểm tra bắt buộc phải nằm ở hook. `dontAsk` biến mọi lần cần hỏi thành từ chối, hợp với chạy không người trông; đọc file trong thư mục làm việc vốn không cần hỏi nên vẫn chạy. `bypassPermissions` không bị `allowedTools` ràng buộc.

### Hook, trần, phiên, subagent

- Hook SDK là hàm nhận input, `tool_use_id` và context, trả JSON như shell hook; `{}` là không có ý kiến; nhiều hook chạy song song, kết quả chặt nhất thắng. Callback ném lỗi thì hành động vẫn đi tiếp xuống luồng quyền thường, trừ khi đặt `onFailure: "block"` (TypeScript SDK từ v0.3.317); riêng timeout ở `PreToolUse` thì call bị chặn. Bản Python thiếu callback `SessionStart`, `SessionEnd` ([hooks](https://code.claude.com/docs/en/agent-sdk/hooks), kiểm 24/12/2026).
- `maxTurns` và `maxBudgetUsd` mặc định không giới hạn; chạm trần cho `error_max_turns` hoặc `error_max_budget_usd`. Chi phí là ước tính, có thể vượt trần bằng giá của phản hồi cuối ([agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop), kiểm 24/12/2026).
- Phiên ghi vào `~/.claude/projects/<cwd đã mã hoá>/*.jsonl`. `resume` nối theo ID, `continue` lấy phiên mới nhất của thư mục, `forkSession` rẽ nhánh. Phiên giữ hội thoại, không giữ filesystem ([sessions](https://code.claude.com/docs/en/agent-sdk/sessions), kiểm 24/12/2026). CI container mất phiên, cần `SessionStore` hoặc chuyển file.
- Subagent khai bằng `agents`; loại thường (không fork) không thấy lịch sử của cha. Mặc định lồng tối đa 3 tầng, đồng thời 64; `maxBudgetUsd` tính cả chi phí của chúng ([subagents](https://code.claude.com/docs/en/agent-sdk/subagents), kiểm 24/12/2026).
- Bỏ trống `settingSources` thì SDK nạp user, project, local như CLI: CLAUDE.md, skill, hook. Truyền `[]` để tắt, nhưng managed settings, `~/.claude.json` và auto memory vẫn được đọc ([features](https://code.claude.com/docs/en/agent-sdk/claude-code-features), kiểm 24/12/2026).

## Kỹ thuật

Agent phân loại test đỏ: chỉ đọc, chỉ ghi vào `reports/`. Bắt đầu hẹp (`tools`, `settingSources: []`, `dontAsk`) rồi mới nới. `guard.ts`:

```ts
import { resolve, sep } from "node:path";

export function denyReason(tool: string, input: any, root: string): string | null {
  const p = resolve(root, input?.file_path ?? input?.path ?? ".");
  const inside = (dir: string) => p.startsWith(resolve(root, dir) + sep);
  if (p !== root && !p.startsWith(root + sep)) return "Ngoài thư mục làm việc";
  if (inside("private") || p === resolve(root, "private")) return "Không đụng private/";
  if ((tool === "Write" || tool === "Edit") && !inside("reports")) return "Chỉ được ghi vào reports/";
  return null;
}
```

`guard.test.ts`:

```ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { denyReason } from "./guard.ts";

test("guard", () => {
  assert.equal(denyReason("Write", { file_path: "reports/a.md" }, "/w"), null);
  assert.ok(denyReason("Write", { file_path: "reports/../logs/a" }, "/w"));
  assert.ok(denyReason("Read", { file_path: "/w/private/a.txt" }, "/w"));
  assert.ok(denyReason("Read", { file_path: "/etc/hosts" }, "/w"));
});
```

`agent.ts`:

```ts
import { query, type HookCallback } from "@anthropic-ai/claude-agent-sdk";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { denyReason } from "./guard.ts";

const root = process.cwd();
const guard: HookCallback = async (input) => {
  if (input.hook_event_name !== "PreToolUse") return {};
  const reason = denyReason(input.tool_name, input.tool_input, root);
  return reason
    ? { hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "deny", permissionDecisionReason: reason } }
    : {};
};
const resume = existsSync(".last-session") ? readFileSync(".last-session", "utf8") : undefined;

try {
  for await (const m of query({
    prompt: process.argv[2] ?? "Phân loại lỗi trong logs/run.log, ghi vào reports/triage.md",
    options: {
      resume,
      tools: ["Read", "Glob", "Grep", "Write"],
      allowedTools: ["Read", "Glob", "Grep", "Edit(/reports/**)"],
      permissionMode: "dontAsk",
      settingSources: [],
      strictMcpConfig: true,
      maxTurns: 8,
      maxBudgetUsd: 0.5,
      hooks: { PreToolUse: [{ hooks: [guard], onFailure: "block" }] },
    },
  })) {
    if (m.type === "system" && m.subtype === "init") writeFileSync(".last-session", m.session_id);
    if (m.type === "result") console.log(m.subtype, m.is_error, m.num_turns, m.total_cost_usd);
  }
} catch (e) {
  console.error(String(e));
}
```

Rule ghi viết là `Edit(...)` vì rule đường dẫn `Write(...)` không khớp call nào ([permissions](https://code.claude.com/docs/en/agent-sdk/permissions), kiểm 24/12/2026). `session_id` được lưu ngay từ message `init`, nên đứt giữa chừng vẫn nối lại được. Ví dụ không đặt tuỳ chọn `env`; nếu đặt, nhớ rằng TypeScript thay toàn bộ môi trường của tiến trình con còn Python thì gộp thêm ([subagents](https://code.claude.com/docs/en/agent-sdk/subagents), kiểm 24/12/2026).

## Bẫy thường gặp

- **Matcher chỉ khớp tên tool.** Hook `Write|Edit` không thấy file bị ghi qua Bash ([hooks](https://code.claude.com/docs/en/agent-sdk/hooks), kiểm 24/12/2026). Chắc nhất là không cấp Bash.
- **Chặn theo mẫu chữ trên cả câu lệnh** sai cả hai chiều; hãy đọc trường có cấu trúc như `file_path`.
- **`Grep` đọc được nội dung mà không qua `Read`.** Hook chỉ xét `path` vẫn để một lệnh tìm cả thư mục trả về dòng trong file bí mật. Đừng để secret trong `cwd` của agent.
- **Symlink.** `path.resolve` không đi theo symlink, nên kiểm "nằm trong `reports/`" có thể bị lừa.
- **Thành công giả.** Lỗi đăng nhập hay rate limit có `is_error: true` mà subtype vẫn là `success`; `query()` một lần còn ném exception sau khi trả kết quả lỗi ([agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop), kiểm 24/12/2026).
- **Secret trong transcript.** Transcript chứa mọi câu lệnh và kết quả tool. Truyền khóa bằng biến môi trường, không bằng cờ trên dòng lệnh.

## Tự làm thử

Cần Node 22 và pnpm. Bước 1 đến 4 không gọi model.

1. Tạo project: `mkdir -p sdk-triage/{logs,reports} && cd sdk-triage && pnpm init && pnpm pkg set type=module`.
2. `pnpm add @anthropic-ai/claude-agent-sdk && pnpm add -D tsx`. Nếu pnpm báo `Ignored build scripts: esbuild`, cứ làm tiếp.
3. `printf 'FAIL login: button not found after 10000ms\nFAIL cart: expected 2 received 3\n' > logs/run.log`, rồi lưu ba file ở trên.
4. Xong phần miễn phí khi test báo `pass 1` và lệnh thứ hai in `ok`:

```bash
node --import tsx --test guard.test.ts
node --import tsx -e "import('@anthropic-ai/claude-agent-sdk').then(()=>console.log('ok'))"
```

5. Tuỳ chọn, tốn tiền hoặc hạn mức, chưa được chạy thử khi viết bài: đặt `ANTHROPIC_API_KEY` qua secret store của bạn, chạy `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1 pnpm exec tsx agent.ts`, rồi kiểm `test -s reports/triage.md && cat .last-session`.
6. Chạy lại với câu hỏi "Lỗi nào giống flaky nhất?" làm tham số để thấy `resume`.

## Đối chiếu với dự án của bạn

1. **Việc này có cần SDK không?** Nếu một lệnh `claude -p` trong script đủ, giữ nguyên.
2. **Tool hẹp bằng `tools` hay chỉ duyệt sẵn bằng `allowedTools`?** Đọc options. Agent chỉ đọc không nên có Bash.
3. **Luật bắt buộc có nằm ở hook có test và `onFailure: "block"` không?** Luật chỉ ở `canUseTool` hay trong prompt là chưa đủ.
4. **Có đủ `maxTurns`, `maxBudgetUsd` và timeout của job CI không?** Thiếu thì thêm, rồi chỉnh theo `num_turns`, `total_cost_usd` thật.
5. **Code có đọc `is_error` và bắt exception không?** Mở vòng lặp nhận message; chỉ xét `subtype` là thiếu.
6. **`settingSources` và auto memory có được đặt chủ ý không?** Agent chạy trong repo thừa hưởng CLAUDE.md và hook của repo.
7. **Đăng nhập bằng gì, ai trả tiền, transcript lưu ở đâu, ai đọc được?** CI chung phải dùng API key hoặc cloud của tổ chức.

## Nguồn

Kiểm 24/12/2026:

- [Agent SDK overview](https://code.claude.com/docs/en/agent-sdk/overview)
- [Quickstart](https://code.claude.com/docs/en/agent-sdk/quickstart)
- [Agent loop](https://code.claude.com/docs/en/agent-sdk/agent-loop)
- [Permissions](https://code.claude.com/docs/en/agent-sdk/permissions)
- [Hooks](https://code.claude.com/docs/en/agent-sdk/hooks)
- [Sessions](https://code.claude.com/docs/en/agent-sdk/sessions)
- [Subagents](https://code.claude.com/docs/en/agent-sdk/subagents)
- [Claude Code features trong SDK](https://code.claude.com/docs/en/agent-sdk/claude-code-features)
- [Authentication](https://code.claude.com/docs/en/authentication)
- [Legal and compliance](https://code.claude.com/docs/en/legal-and-compliance)
