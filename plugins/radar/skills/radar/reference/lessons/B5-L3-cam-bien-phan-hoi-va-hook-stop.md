---
id: "B5-L3"
title: "Cảm biến phản hồi: linter hành vi và hook Stop"
module: "B5"
level: 6
minutes: 45
last_verified: "2026-12-20"
features: ["Stop hook", "stop_hook_active", "decision block", "additionalContext", "systemMessage", "hook timeout"]
topics: ["hooks", "harness-engineering", "testing-and-qa"]
summary: "Viết hook Stop chạy test vừa đổi, trả lỗi cho agent tự sửa và luôn có lối thoát khỏi vòng lặp."
---

# B5-L3 · Cảm biến phản hồi: linter hành vi và hook Stop

## Tóm tắt

- Guardrail hỏi "việc này có được làm không"; cảm biến hỏi "việc vừa làm có đúng không".
- Hook `Stop` trả `decision: block` kèm `reason` sẽ giữ lượt chạy tiếp, nên nó cưỡng được "chưa xanh thì chưa xong".
- Phải đọc `stop_hook_active` và tự đếm số vòng; trần 8 lần của Claude Code chỉ là lưới đỡ.
- Chỉ chặn khi tín hiệu kiểm chứng được; tín hiệu có sai số thì chỉ nên khuyên.
- "Không kiểm được" khác "sai": lỗi hạ tầng thì cho dừng và báo người.

## Khi nào nên dùng

Đáng dùng khi agent hay báo "xong" lúc test chưa chạy, hoặc sửa tiếp sau lần chạy cuối mà không chạy lại. Nhắc trong CLAUDE.md không cưỡng được điều đó.

Không đáng khi bộ test chạy hàng phút, hay đỏ ngẫu nhiên (flaky), hoặc phụ thuộc mạng: hook sẽ giữ lượt vì lý do agent không sửa được. Để những tầng đó cho CI.

## Cơ chế

```mermaid
sequenceDiagram
  participant C as "Claude"
  participant H as "Claude Code"
  participant S as "Hook Stop"
  C->>H: "Trả lời xong, định dừng"
  H->>S: "stdin có stop_hook_active false"
  S-->>H: "Test đỏ: decision block kèm reason"
  H->>C: "Reason thành chỉ dẫn, lượt tiếp tục"
  C->>H: "Sửa code, định dừng lại"
  H->>S: "stdin có stop_hook_active true"
  S-->>H: "Xanh hoặc hết số vòng: thoát 0"
  H-->>C: "Lượt kết thúc"
```

- `Stop` chạy khi Claude xong một lượt, không có matcher ([hooks](https://code.claude.com/docs/en/hooks), kiểm 20/12/2026).
- Ngoài các trường chung, input có `stop_hook_active`, `last_assistant_message` (văn bản cuối của Claude, khỏi parse transcript), `background_tasks` và `session_crons` (cùng trang, kiểm 20/12/2026).
- Ba cách giữ Claude làm tiếp: JSON `{"decision":"block","reason":"..."}` thoát 0; exit 2 với stderr đóng vai `reason`; hoặc `hookSpecificOutput.additionalContext`, một chỉ dẫn không mang tính lỗi. `continue: false` thắng exit 2 và kết thúc lượt, ngược ý định giữ lại (cùng trang, kiểm 20/12/2026).
- `stop_hook_active` là `true` khi Claude đang tiếp tục vì một hook Stop trước đó. Sau tám lần liên tiếp bị giữ, lần chặn thứ chín bị bỏ qua; bộ đếm đặt lại mỗi khi Claude gọi tool; chỉnh bằng `CLAUDE_CODE_STOP_HOOK_BLOCK_CAP` (cùng trang, kiểm 20/12/2026).
- Command hook mặc định chạy tối đa 600 giây; trang không nêu mức riêng cho `Stop`. Các hook khớp cùng sự kiện chạy song song (cùng trang, kiểm 20/12/2026).

Kiến thức chung về mã thoát và JSON xem [B5-L1](B5-L1-vong-doi-su-kien-va-hop-dong.md).

## Kỹ thuật

**1. Chọn kênh theo độ chắc của tín hiệu.**

| Kênh | Dùng khi | Ví dụ |
|---|---|---|
| Chặn | Đúng sai rõ ràng | Test đỏ, không compile |
| `additionalContext` | Nên biết, có thể cố ý làm khác | Sửa file cấu hình, nên xem lại tài liệu |
| Chỉ quan sát rồi báo người (`systemMessage`) | Phỏng đoán, sai số cao | Sửa code mà có vẻ thiếu test |

Một cảm biến hay báo nhầm mà có quyền chặn sẽ bị tắt, mất luôn phần đúng. Muốn chắc nó không bao giờ chặn, đừng đăng ký nó ở sự kiện chặn được tool.

**2. Theo dõi cả phiên hay tính lại lúc bắn.** Ghi trạng thái sau mỗi tool thấy được mẫu theo thời gian nhưng tốn một tiến trình mỗi lần. Tính lại từ `git` lúc bắn thì không cần lưu gì. Chọn theo chỗ tín hiệu nằm: trong lịch sử hay trong cây thư mục hiện tại.

**3. Lọc rẻ trước.** Không file nào đổi thì thoát ngay, đừng khởi động test.

**4. Hai ngân sách.** Thời gian: ngân sách trong script nhỏ hơn `timeout` trong settings, và cả hai thấp hơn nhiều so với 600 giây. Số vòng: vài lần, đặt lại khi `stop_hook_active` là `false`.

**5. `reason` viết như chỉ dẫn cho đồng nghiệp.** Tên test đỏ, một đoạn log đã cắt ngắn, câu "sửa code, không sửa assertion".

Ví dụ hoàn chỉnh, `.claude/hooks/stop-tests.cjs` (quy ước: `calc.js` có test là `calc.test.js`):

```js
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const MAX_BLOCKS = 2;
const BUDGET_MS = 25000;
const done = (out) => {
  if (out) console.log(JSON.stringify(out));
  process.exit(0);
};

let input;
try {
  input = JSON.parse(fs.readFileSync(0, 'utf8'));
} catch {
  done({ systemMessage: 'stop-tests: bad input, not checked' });
}
const cwd = input.cwd || process.cwd();
const counter = path.join(os.tmpdir(), 'stop-tests-' + String(input.session_id).replace(/\W/g, '_'));
if (!input.stop_hook_active) fs.rmSync(counter, { force: true });

const git = spawnSync('git', ['status', '--porcelain', '-uall'], { cwd, encoding: 'utf8', timeout: 3000 });
if (git.status !== 0) done({ systemMessage: 'stop-tests: git failed, not checked' });
const tests = [...new Set(git.stdout.split('\n')
  .map((line) => line.slice(3))
  .filter((f) => f.endsWith('.js') && !f.startsWith('.claude/'))
  .map((f) => (f.endsWith('.test.js') ? f : f.replace(/\.js$/, '.test.js'))))]
  .filter((f) => fs.existsSync(path.join(cwd, f)));
if (!tests.length) done();

const run = spawnSync('node', ['--test', ...tests], { cwd, encoding: 'utf8', timeout: BUDGET_MS });
if (run.error) done({ systemMessage: 'stop-tests: tests did not finish, not checked' });
if (run.status === 0) {
  fs.rmSync(counter, { force: true });
  done();
}
const rounds = fs.existsSync(counter) ? Number(fs.readFileSync(counter, 'utf8')) : 0;
if (rounds >= MAX_BLOCKS && input.stop_hook_active) {
  done({ systemMessage: `stop-tests: still failing after ${MAX_BLOCKS} blocks, letting the turn end` });
}
fs.writeFileSync(counter, String(rounds + 1));
done({
  decision: 'block',
  reason: `Tests are failing (${tests.join(', ')}). Fix the code, not the assertions.\n` +
    (run.stdout + run.stderr).slice(0, 3000),
});
```

`.claude/settings.json`:

```json
{
  "hooks": {
    "Stop": [
      {
        "hooks": [
          { "type": "command", "command": "node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/stop-tests.cjs\"", "timeout": 40 }
        ]
      }
    ]
  }
}
```

## Bẫy thường gặp

- **Vòng không lối thoát.** Test nằm ngoài tầm sửa thì hook chặn mãi nếu không đếm vòng.
- **"File vừa đổi" là suy diễn.** `git status` gồm cả file bạn tự sửa trước lượt. Muốn chính xác hơn, ghi danh sách lúc `UserPromptSubmit` rồi so lúc `Stop`.
- **Test ở xa bị bỏ sót.** Quy ước theo tên chỉ chạy test cạnh file; suite đầy đủ vẫn phải chạy ở CI.
- **Log quá dài.** Dán nguyên output vào `reason` là đốt context.
- **Hai hook Stop cùng chặn.** Claude thấy lý do nào là chưa kiểm chứng; gộp thành một.
- **Hook hỏng mà không ai biết.** Ghi giờ, số test, số vòng, kết quả ra log. Xem [B5-L5](B5-L5-dung-hook-ben-thu-vien-hieu-nang.md).

## Tự làm thử

Cần Node và Git, không cài package.

1. `mkdir -p stop-lab/.claude/hooks && cd stop-lab && git init -q`.
2. Tạo `calc.js` với `exports.add = (a, b) => a + b;` và `calc.test.js`:

```js
const test = require('node:test');
const assert = require('node:assert');
const { add } = require('./calc');

test('add', () => assert.strictEqual(add(2, 3), 5));
```

3. Chép hai file hook và settings ở trên, rồi `git add -A && git commit -qm base`.
4. Tạo `cases.sh`:

```bash
run() { echo "{\"session_id\":\"lab\",\"stop_hook_active\":$1}" | node .claude/hooks/stop-tests.cjs; }
printf 'exports.add = (a, b) => a - b;\n' > calc.js
run false | grep -q '"decision":"block"' || { echo FAIL-1; exit 1; }
run true  | grep -q '"decision":"block"' || { echo FAIL-2; exit 1; }
run true  | grep -q 'systemMessage'      || { echo FAIL-3; exit 1; }
git checkout -q calc.js
[ -z "$(run false)" ] && echo OK
```

5. Chạy `bash cases.sh`: hai lần chặn, lần ba thả lượt, code xanh thì im.
6. Mở Claude Code trong thư mục này (hook của project cần bạn tin cậy workspace), nhờ "đổi add thành phép trừ rồi báo xong".
7. Quan sát Claude bị giữ lại và phản ứng thế nào với `reason`.

Xong khi `bash cases.sh` in `OK`.

## Đối chiếu với dự án của bạn

1. **Agent có hay báo xong mà chưa chạy kiểm tra không?** Đọc vài transcript hoặc lịch sử PR đỏ. Không xảy ra thì đừng thêm hook.
2. **Tầng kiểm tra nào chạy dưới vài chục giây?** Đo lint, typecheck, unit test. Chỉ đưa tầng đó vào `Stop`.
3. **Hook Stop hiện có đọc `stop_hook_active` và đếm vòng không?** Mở script; thiếu thì thêm trước mọi thứ khác.
4. **Lỗi hạ tầng có bị tính là test đỏ không?** Tìm nhánh timeout, thiếu lệnh, thiếu `git`; chúng phải báo người thay vì chặn.
5. **`timeout` có khai trong settings và lớn hơn ngân sách script không?** Chỉnh nếu ngược lại.
6. **Cảm biến nào đang chặn dựa trên phỏng đoán?** Hạ xuống `additionalContext` hoặc `systemMessage`.
7. **`reason` có cấm sửa test để qua không?** Thiếu thì thêm; việc quan trọng thì dùng guardrail ở [B5-L2](B5-L2-guardrail-va-giao-thuc-xin-phep.md).

## Nguồn

- [Hooks reference](https://code.claude.com/docs/en/hooks), kiểm 20/12/2026
