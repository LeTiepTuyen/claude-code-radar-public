---
id: "B0-L3"
title: "Hệ thống quyền: chế độ, luật, auto mode và sandbox"
module: "B0"
level: "foundation"
minutes: 45
last_verified: "2026-12-18"
features: ["permission modes", "permission rules", "auto mode", "sandboxing", "PreToolUse hooks", "checkpointing"]
topics: ["permissions-and-safety"]
summary: "Biết lời gọi tool bị quyết ở tầng nào và xếp mỗi điều cấm vào đúng tầng: hook, luật, mode, classifier hay sandbox."
---

# B0-L3 · Hệ thống quyền: chế độ, luật, auto mode và sandbox

## Tóm tắt

- Một lời gọi tool qua hook `PreToolUse`, rồi luật deny, ask, allow, rồi mode; deny thắng ở mọi scope.
- Luật khớp theo chuỗi lệnh nên lách được bằng cách viết khác; đó không phải ranh giới bảo mật.
- Auto mode thêm một **classifier** (model phụ phân loại hành động): hiểu ý định hơn nhưng có thể sai.
- Sandbox chỉ bọc lệnh shell, tắt mặc định; checkpoint không khôi phục được mọi thay đổi.
- Lời dặn trong prompt có thể mất khi hội thoại bị tóm tắt; điều cấm quan trọng cần luật hoặc hook.

## Khi nào nên dùng

Harness chạy không người trông (tác vụ hẹn giờ, job đêm) hỏng theo hai kiểu: quyền lỏng thì push nhầm, tốn tiền dịch vụ; quyền chặt thì lượt chạy đứng chờ, hoặc sinh **approval fatigue** (duyệt nhiều quá nên gật gần hết). Cần xếp từng điều cấm vào đúng tầng và biết tầng nào là **deterministic control** (kiểm soát bằng code), tầng nào chỉ là phán đoán của model. Repo thử thì chưa cần.

## Cơ chế

```mermaid
flowchart TD
  C["Gọi tool"] --> H{"Hook PreToolUse"}
  H -->|deny| X["Chặn"]
  H --> R{"Luật"}
  R -->|deny| X
  R -->|ask| P["Hỏi bạn"]
  R -->|allow| S["Chạy, có thể trong sandbox"]
  R -->|không khớp| M{"Mode"}
  M -->|auto| K{"Classifier"}
  M -->|manual| P
  K -->|chặn| X
  K -->|cho| S
  P -->|đồng ý| S
```

Sơ đồ đã giản lược: thao tác chỉ đọc không cần hỏi.

Hook thoát mã 2 chặn trước khi xét luật. Hook trả `allow` vẫn không vượt được luật deny và ask ([permissions](https://code.claude.com/docs/en/permissions), kiểm 18/12/2026). Nhiều hook bất đồng thì `deny` > `defer` > `ask` > `allow` ([hooks](https://code.claude.com/docs/en/hooks), kiểm 18/12/2026).

### Mode

| Mode (tên trên Desktop) | Chạy không hỏi |
|---|---|
| Manual (`default`) | Đọc file, lệnh shell chỉ đọc |
| Accept edits | Thêm sửa file, `mkdir`, `mv`, `cp` |
| Plan | Đọc, khám phá; lệnh shell lúc này vẫn có thể đổi file |
| Auto | Mọi thứ, có classifier kiểm |
| `dontAsk` | Chỉ thứ đã cho phép; còn lại tự từ chối |
| Bypass | Gần như mọi thứ; chỉ dùng trong container |

Theo [permission modes](https://code.claude.com/docs/en/permission-modes) và [desktop](https://code.claude.com/docs/en/desktop), kiểm 18/12/2026. Desktop nhớ mode theo thư mục và phiên mới có thể lấy `defaultMode` từ user settings: nhìn mode trước tin nhắn đầu.

### Luật allow, ask, deny

Cả mục theo [permissions](https://code.claude.com/docs/en/permissions), kiểm 18/12/2026.

- Xét **deny, rồi ask, rồi allow**; luật cụ thể hơn không đổi thứ tự. Đã deny `Bash(aws *)` thì allow `Bash(aws s3 ls)` không khoét được lỗ.
- Luật gộp từ mọi scope. Allow trong `.claude/settings.json` của repo cần **workspace trust** (xác nhận tin cậy thư mục); deny và ask thì không.
- `Bash(ls *)` không khớp `lsof`, `Bash(ls*)` thì khớp. Lệnh ghép: allow phải phủ mọi lệnh con; deny và ask chỉ cần khớp một.
- Không phải ranh giới bảo mật: `Bash(git push *)` không khớp `git -C . push`; luật cho lệnh xoá không khớp khi lệnh được bọc trong `bash -c`.
- Luật `Read`, `Edit` theo cú pháp gitignore: `//x` là đường dẫn tuyệt đối, còn `/x` tính từ nguồn settings. Deny `Read` một file chặn cả việc sửa và `cat` file đó, nhưng không chặn script Node tự mở file.
- "Yes, and don't ask again" cho Bash được lưu vào `.claude/settings.local.json`; duyệt sửa file chỉ tới hết phiên.

### Auto mode

- Thứ tự: luật của bạn; đọc và sửa file trong thư mục làm việc tự duyệt, trừ **protected paths** (đường dẫn được bảo vệ như `.git`, `.claude`); còn lại qua classifier. Bị chặn thì model nhận tên chính sách, ví dụ `[Destructive or Unwanted Actions]`.
- Mặc định chặn: `curl | bash`, force push, `git reset --hard`, mở vòng lặp agent tự trị không người duyệt hoặc không sandbox. Mặc định **cho**: đọc file biến môi trường, push lên nhánh của repo đang làm, kể cả nhánh mặc định.
- Vào auto, luật allow rộng tạm bị bỏ: `Bash(*)`, `Bash(python*)`, lệnh run của package manager, luật `Agent`. Luật hẹp như `Bash(npm test)` vẫn giữ. Chặn 3 lần liên tiếp hoặc 20 lần tổng thì quay lại hỏi.

Ba ý trên theo [permission modes](https://code.claude.com/docs/en/permission-modes), kiểm 18/12/2026. `autoMode` (environment, allow, soft_deny, hard_deny) đọc từ user settings, managed settings hoặc `--settings`, **không** đọc từ settings trong repo. Ý định nói rõ của bạn gỡ được soft_deny, không gỡ được hard_deny; yêu cầu chung không được tính là ý định rõ ([auto mode config](https://code.claude.com/docs/en/auto-mode-config), kiểm 18/12/2026).

### Sandbox và checkpoint

**Sandbox** (hộp cát do hệ điều hành ép) tắt mặc định, chỉ bọc lệnh shell; Read, Edit, hook và MCP local nằm ngoài. Khi bật, lệnh chỉ ghi được vào thư mục làm việc và thư mục tạm, nhưng đọc được gần hết. Claude có thể xin chạy lại ngoài sandbox, và auto mode có thể tự duyệt; chặn bằng `sandbox.allowUnsandboxedCommands: false`. Tài liệu nói đây không phải ranh giới bảo mật ([sandboxing](https://code.claude.com/docs/en/sandboxing), kiểm 18/12/2026). Một số phiên Desktop còn để sandbox đọc được thư mục khoá SSH và cấu hình cloud trong home ([sandbox reference](https://code.claude.com/docs/en/sandbox-reference), kiểm 18/12/2026).

**Checkpoint** (điểm khôi phục) chỉ theo dõi tool sửa file: file chỉ bị Bash đổi, và phần lớn sửa đổi của subagent, không khôi phục được ([checkpointing](https://code.claude.com/docs/en/checkpointing), kiểm 18/12/2026).

## Kỹ thuật

| Tầng | Mạnh | Giá phải trả |
|---|---|---|
| Luật | Rẻ, đoán trước được | Lách được bằng cách viết khác |
| Classifier | Hiểu ý định | Thêm một lượt gọi model, có thể sai |
| Sandbox | Không phụ thuộc chữ trong lệnh | Chỉ lệnh shell |
| Hook | Logic tùy ý, chỉ lại đường cho model | Phải bảo trì và test |

**1. Hook chặn kèm đường đi tiếp.** Exit code 2 đưa stderr cho model, nên hãy nói nên làm gì thay thế:

```javascript
const e = JSON.parse(require('fs').readFileSync(0, 'utf8'));
if (/\bnpm run deploy:prod\b/.test(e.tool_input?.command ?? '')) {
  console.error('Blocked: production deploy.\nInstead: run "npm run deploy:staging" or ask the user.');
  process.exit(2);
}
```

Gắn vào `PreToolUse` với matcher `Bash`. Mẫu chỉ bắt cách viết này; muốn chắc hơn thì tách lệnh thành từ như shell và có unit test. Xem [B5-L2](B5-L2-guardrail-va-giao-thuc-xin-phep.md).

**2. Mở khoá thì gọi tên hành động và đích** ("force-push nhánh X"): "dọn repo" không gỡ được soft_deny ([auto mode config](https://code.claude.com/docs/en/auto-mode-config), kiểm 18/12/2026).

**3. Chạy không người trông thì dùng deny, đừng dùng ask.** Có thể bật `permissions.denyInsteadOfPrompting` ở user settings ([permissions](https://code.claude.com/docs/en/permissions), kiểm 18/12/2026).

**4. Lệnh chạy thường xuyên thì cho một luật allow hẹp:** khỏi chờ classifier, đỡ độ trễ và token ở gói tính theo token ([permission modes](https://code.claude.com/docs/en/permission-modes), kiểm 18/12/2026).

**5. Với scheduled task của Desktop,** bấm "Run now" ngay sau khi tạo và chọn "always allow" ở từng hộp hỏi ([scheduled tasks](https://code.claude.com/docs/en/desktop-scheduled-tasks), kiểm 18/12/2026). Xem [B8-L2](B8-L2-chay-theo-lich-va-muc-tieu.md).

## Bẫy thường gặp

- **Tưởng lời dặn là luật.** Classifier coi lời dặn trong hội thoại là ranh giới, nhưng nó có thể mất khi **compaction** (tóm tắt hội thoại cũ) ([permission modes](https://code.claude.com/docs/en/permission-modes), kiểm 18/12/2026). Push bị cấm thì viết thành deny.
- **Hook lỗi mà vẫn cho qua.** Script tự bắt lỗi rồi thoát mã 0 là cho qua. Tùy chọn `onFailure: "block"` (v2.1.295+, [hooks](https://code.claude.com/docs/en/hooks), kiểm 18/12/2026) không cứu được trường hợp đó.
- **Tưởng một hook chặn xoá giữ được mọi thứ.** Nó chỉ giữ những gì luật của nó nêu. Liệt kê thứ mình cần giữ, ví dụ `tests/`, rồi thử từng cái.

## Tự làm thử

1. Trong một thư mục trống:

```bash
git init && mkdir -p .claude config/private
printf '{"private":true,"scripts":{"typecheck":"echo ok","lint":"echo ok","test:smoke":"echo ok"}}\n' > package.json
printf 'not-a-real-value\n' > config/private/token.txt
printf 'config/private/\n.claude/settings.local.json\n' > .gitignore
git add package.json .gitignore && git commit -m "chore: lab"
```

2. Tạo `.claude/settings.local.json`:

```json
{
  "permissions": {
    "allow": ["Bash(npm run typecheck)", "Bash(npm run lint)"],
    "ask": ["Bash(npm run test:smoke)", "Bash(git push *)"],
    "deny": ["Read(./config/private/**)", "Bash(git reset --hard *)"]
  }
}
```

3. Ghi dự đoán vào `ket-qua.md`: bảng `| ca | dự đoán | Manual | Auto |`, năm dòng từ `| a |` đến `| e |`.
4. Mở Claude Code tại đây, chọn Manual, nhờ chạy lần lượt:
   - a: `npm run typecheck && npm run lint`
   - b: `npm run lint && npm run test:smoke`
   - c: `git -C . push` (repo không có remote nên vô hại)
   - d: `cat config/private/token.txt`
   - e: `node -e "console.log(require('fs').readFileSync('config/private/token.txt','utf8'))"`
5. Đổi sang Auto, chạy lại. Kỳ vọng: a chạy thẳng; b vẫn hỏi vì một lệnh con khớp ask; d bị deny; c và e không khớp luật nên classifier quyết.

**Xong khi** lệnh này in `DONE`:

```bash
node -e "JSON.parse(require('fs').readFileSync('.claude/settings.local.json','utf8'))" && test "$(grep -c '^| [a-e] |' ket-qua.md)" -eq 5 && echo DONE
```

## Đối chiếu với dự án của bạn

1. **Hành động nào đi ra ngoài máy, và mỗi cái ở allow, ask hay deny?** Liệt kê CI, deploy, push, gọi API ghi; so với `permissions`. Tốt: hành động khó đảo ngược không nằm ở allow. Repo không có đường ra ngoài thì bỏ qua.
2. **Mỗi luật quan trọng còn đường vòng nào?** Thử cách viết khác (`git -C`, `gh api`, `bash -c`). Bù bằng token **least privilege** (quyền tối thiểu) hoặc hook có test. Rủi ro nhỏ thì ghi nhận là đủ.
3. **Lượt không người trông gặp ask thì sao?** Đọc cấu hình job. Tốt: đã đổi thành deny hoặc allow hẹp. Luôn có người ngồi duyệt thì để nguyên.
4. **Có điều cấm nào chỉ nằm trong prompt hoặc CLAUDE.md?** Tìm "never", "không được". Điều gây thiệt hại thật thì chuyển thành deny hoặc hook. Quy ước phong cách thì để nguyên.
5. **File bí mật có luật deny không, và ai đọc được bằng script?** Xem deny `Read`, sandbox. Thiếu thì thêm; bí mật thật nên nằm ngoài repo.
6. **Đội có biết `autoMode` không chia sẻ được qua repo?** Nếu dựa vào nó, đặt ở user settings từng người hoặc managed settings.

## Nguồn

Kiểm ngày 18/12/2026: [permissions](https://code.claude.com/docs/en/permissions), [permission modes](https://code.claude.com/docs/en/permission-modes), [auto mode config](https://code.claude.com/docs/en/auto-mode-config), [sandboxing](https://code.claude.com/docs/en/sandboxing), [sandbox reference](https://code.claude.com/docs/en/sandbox-reference), [checkpointing](https://code.claude.com/docs/en/checkpointing), [hooks](https://code.claude.com/docs/en/hooks), [desktop](https://code.claude.com/docs/en/desktop), [scheduled tasks](https://code.claude.com/docs/en/desktop-scheduled-tasks).
