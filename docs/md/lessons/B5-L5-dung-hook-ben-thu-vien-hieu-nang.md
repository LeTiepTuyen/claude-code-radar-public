---
id: "B5-L5"
title: "Dựng hook bền: thư viện, hiệu năng, test"
module: "B5"
level: 6
minutes: 45
last_verified: "2026-12-20"
features: ["hook timeout", "onFailure", "exit codes", "mods"]
topics: ["hooks", "testing-and-qa"]
summary: "Tách logic hook thành thư viện có test, chọn hướng hỏng có chủ đích, đặt timeout và đo chi phí mỗi lần chạy."
---

# B5-L5 · Dựng hook bền: thư viện, hiệu năng, test

## Tóm tắt

- Mặc định của nền tảng là **fail-open** (hook lỗi thì hành động vẫn chạy); chặn khi lỗi phải là lựa chọn viết ra.
- Hook hết giờ không chặn tool, trừ khi cấu hình `onFailure: "block"`.
- Tách quyết định thành hàm thuần thì test được không cần mở phiên.
- Mỗi hook là một tiến trình mới: matcher rộng và hook chậm cộng thành thời gian chờ.
- Mỗi lần hook chặn oan hay bỏ lọt là một test miễn phí.

## Khi nào nên dùng

Đáng làm khi hook chặn việc có hậu quả thật, khi nhiều người dùng chung, hoặc khi chạy sau mọi lần gọi tool. Lúc đó cần biết nó hỏng theo hướng nào, tốn bao nhiêu mili giây, và còn đúng sau lần sửa gần nhất không.

Một script năm dòng chỉ in lời nhắc thì không cần thư viện và log; một phép thử bằng pipe là đủ.

## Cơ chế

- Các hook khớp cùng sự kiện chạy song song, nên độ trễ gần với hook chậm nhất chứ không phải tổng; handler giống hệt ở nhiều file settings chỉ chạy một lần ([hooks](https://code.claude.com/docs/en/hooks), kiểm 20/12/2026). Mỗi hook vẫn là một tiến trình tốn CPU thật.
- Timeout mặc định: hook `command` tối đa 600 giây, `prompt` 30 giây, `agent` 60 giây; chỉnh bằng trường `timeout` tính bằng giây. Quá hạn thì hook bị huỷ và output bị bỏ (cùng trang, kiểm 20/12/2026).
- Với `PreToolUse`, hook quá hạn không chặn tool; lời gọi đi tiếp theo luồng quyền thường. Muốn fail-closed thì đặt `onFailure: "block"` (cùng trang, kiểm 20/12/2026). Tài liệu chỉ nêu ví dụ `PreToolUse`; giá trị này ở sự kiện khác: chưa kiểm chứng.
- Chỉ exit 2 mới chặn. Exit 1, mã khác, lỗi khởi động hay JSON hỏng đều là lỗi không chặn: hành động vẫn chạy, người dùng thấy cảnh báo `hook failed` (cùng trang, kiểm 20/12/2026).

```mermaid
flowchart TD
  A["stdin: JSON"] --> B["Vỏ mỏng gọi hàm quyết định"]
  B -- "lỗi bất ngờ" --> F["Ghi log crash, exit theo hướng đã chọn"]
  B -- "không khớp" --> C["exit 0"]
  B -- "khớp" --> G["exit 2 kèm lý do"]
  G --> H["Ghi log, không đổi quyết định"]
```

### Settings hook hay mod

**Mod** là plugin gồm hàm JavaScript hoặc TypeScript chạy trong tiến trình Claude Code, không phải lệnh shell. Theo [mods overview](https://code.claude.com/docs/en/plugins/mods/overview) (kiểm 20/12/2026): chọn settings hook khi muốn chặn, cho phép hoặc ghi log bằng script sẵn có; chọn mod khi cần vẽ giao diện, thêm lệnh `/`, viết lại sự kiện hoặc chia sẻ biến giữa các handler. Mod không bị sandbox, chạy với quyền của bạn, và có thể duyệt trước các tool call mà `deny`/`ask` hay hook `PreToolUse` sẽ chặn, trừ khi guard `cc-plugin-sec-default` được nạp (cùng trang, kiểm 20/12/2026). Vì vậy guardrail an toàn nên ở lại settings hook, và đừng cài mod của người lạ. Mod không tốn tiến trình mới mỗi lần gọi là suy luận, chưa đo.

## Kỹ thuật

**1. Vỏ mỏng, lõi thuần.** `lib/` không đọc stdin, không gọi `process.exit`. Vỏ đọc input, gọi hàm, ghi log, thoát. Dùng `require.main === module` để test gọi thẳng hàm `run`.

**2. Chọn hướng hỏng theo hậu quả.** Fail-closed khi việc không đảo ngược được và hook là chốt duy nhất; kèm lối thoát rõ ràng mà agent không tự bật được. Còn lại cho qua và ghi log crash, vì một hook sập liên tục mà chặn sẽ làm tê liệt phiên.

**3. Đặt `timeout` ngắn** (vài giây) cho hook tự viết. Không đặt thì một hook treo đứng tới 10 phút rồi vẫn cho qua.

**4. Log không được làm hỏng hook.** Mọi đường ghi bọc `try/catch`; mỗi dòng có `status`, thời gian chạy, lỗi. Thêm file log vào `.gitignore` và giới hạn kích thước.

**5. Đo hai số:** thời gian `node -e 0` (nền) và thời gian hook. Hiệu số là phần code bạn giảm được: thu hẹp matcher, `require` muộn thư viện nặng, thoát sớm với tool không liên quan.

**6. Trạng thái trên đĩa thì không tin ngay.** Giới hạn kích thước khi đọc, đọc lỗi thì trả rỗng, ghi vào file tạm rồi `rename`.

Ví dụ hoàn chỉnh. `.claude/hooks/lib/decide.cjs`:

```js
// Pure logic: no stdin, no exit, no file access.
function decide(payload) {
  const command = payload?.tool_input?.command;
  if (typeof command !== 'string') throw new TypeError('no command in payload');
  if (/\bnpm\s+publish\b/.test(command) && !command.includes('--dry-run')) {
    return { block: true, reason: 'npm publish cannot be undone. Use --dry-run, or ask the user to publish.' };
  }
  return { block: false };
}
module.exports = { decide };
```

`.claude/hooks/lib/log.cjs`:

```js
const fs = require('node:fs');

// Logging must never change the decision, so every error is swallowed.
function log(file, entry) {
  try {
    fs.appendFileSync(file, JSON.stringify({ ts: new Date().toISOString(), ...entry }) + '\n');
  } catch {}
}
module.exports = { log };
```

`.claude/hooks/publish-guard.cjs`:

```js
const fs = require('node:fs');
const path = require('node:path');
const { decide } = require('./lib/decide.cjs');
const { log } = require('./lib/log.cjs');

function run(raw, logFile = path.join(__dirname, 'hook.log.jsonl')) {
  const start = Date.now();
  try {
    const { block, reason } = decide(JSON.parse(raw));
    log(logFile, { status: block ? 'block' : 'ok', dur: Date.now() - start });
    return block ? { code: 2, message: reason } : { code: 0 };
  } catch (error) {
    log(logFile, { status: 'crash', error: error.message, dur: Date.now() - start });
    return { code: 2, message: `publish-guard crashed, failing closed: ${error.message}` };
  }
}

if (require.main === module) {
  const { code, message } = run(fs.readFileSync(0, 'utf8'));
  if (message) console.error(message);
  process.exit(code);
}
module.exports = { run };
```

`test/publish-guard.test.cjs`:

```js
const test = require('node:test');
const assert = require('node:assert');
const { spawnSync } = require('node:child_process');
const os = require('node:os');
const { run } = require('../.claude/hooks/publish-guard.cjs');

const code = (command) => run(JSON.stringify({ tool_input: { command } }), os.devNull).code;

test('allows tests', () => assert.strictEqual(code('npm test'), 0));
test('allows dry run', () => assert.strictEqual(code('npm publish --dry-run'), 0));
test('blocks publish', () => assert.strictEqual(code('npm publish'), 2));
test('fails closed on bad input', () => assert.strictEqual(run('{bad', os.devNull).code, 2));
test('real process exit code', () => {
  const r = spawnSync('node', ['.claude/hooks/publish-guard.cjs'], { input: '{bad' });
  assert.strictEqual(r.status, 2);
});
```

`.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Bash",
        "hooks": [
          {
            "type": "command",
            "command": "node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/publish-guard.cjs\"",
            "timeout": 5,
            "onFailure": "block"
          }
        ]
      }
    ]
  }
}
```

## Bẫy thường gặp

- **Crash không ai nhìn.** Fail-open mà không log thì guardrail chỉ còn trên giấy. Đếm dòng `crash` định kỳ.
- **Fail-closed không lối thoát.** Lỗi cú pháp trong hook chặn mọi lệnh Bash. Chạy test trước khi commit.
- **Chỉ test hàm, không test tiến trình.** Hàm trả đúng mà script thật thoát mã khác 2 thì vẫn mất chặn; chạy cả script, trên từng nền bạn hỗ trợ.
- **Log làm chậm hook.** Khoá file hay đọc cả log mỗi lần ghi trở thành chi phí khi nhiều hook chạy song song.

## Tự làm thử

Cần Node, không cài gì.

1. `mkdir -p hook-lib-lab/.claude/hooks/lib hook-lib-lab/test && cd hook-lib-lab`.
2. Chép năm file ở trên.
3. `node --test`, kỳ vọng 5 test qua.
4. `echo '{bad' | node .claude/hooks/publish-guard.cjs; echo $?`, kỳ vọng `2` và một dòng `crash` trong log.
5. So `time (for i in {1..50}; do node -e 0; done)` với vòng lặp tương tự chạy hook với một payload hợp lệ; ghi hai số vào `NOTES.md`.
6. Đổi `code: 2` trong `catch` thành `0`, chạy test để thấy đỏ, rồi đổi lại.

Xong khi lệnh sau in `OK`:

```bash
node --test >/dev/null && grep -q '"crash"' .claude/hooks/hook.log.jsonl && test -s NOTES.md && echo OK
```

## Đối chiếu với dự án của bạn

1. **Mỗi hook hỏng theo hướng nào?** Đọc `catch` và cấu hình `onFailure`. Tốt: có chủ ý và được ghi lại. Hook nhắc việc fail-open là ổn.
2. **Hook chặn có test không?** Tìm file test cạnh hook, gồm ca cho qua, ca chặn, ca input hỏng. Thiếu thì thêm trước khi sửa luật.
3. **Có đặt `timeout` không?** Mở settings; hook chặn dùng mặc định 600 giây thì rút ngắn.
4. **Bao nhiêu tiến trình chạy cho một lệnh Bash?** Đếm hook khớp ở trước và sau tool. Thu hẹp matcher thừa.
5. **Crash xem ở đâu?** Không có log thì thêm; có mà không ai đọc thì thêm một bước đếm cuối phiên (xem [B5-L3](B5-L3-cam-bien-phan-hoi-va-hook-stop.md)).
6. **Sự cố cũ đã thành test chưa?** Đọc lịch sử commit của hook.
7. **Có guardrail nào nằm trong mod không?** Chuyển về settings hook; mod giao diện thì để nguyên.

Giao thức chặn và hỏi xem [B5-L2](B5-L2-guardrail-va-giao-thuc-xin-phep.md).

## Nguồn

- [Hooks reference](https://code.claude.com/docs/en/hooks), kiểm 20/12/2026
- [Mods overview](https://code.claude.com/docs/en/plugins/mods/overview), kiểm 20/12/2026
