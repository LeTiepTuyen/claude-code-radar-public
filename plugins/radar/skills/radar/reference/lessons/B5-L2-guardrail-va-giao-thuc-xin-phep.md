---
id: "B5-L2"
title: "Guardrail chặn và giao thức xin phép"
module: "B5"
level: 6
minutes: 50
last_verified: "2026-12-20"
features: ["PreToolUse hooks", "permissionDecision", "updatedInput", "exit code 2"]
topics: ["hooks", "permissions-and-safety"]
summary: "Dựng hook PreToolUse biết chặn, hỏi người hoặc cho qua, báo bước kế tiếp và có bộ test chống chặn nhầm."
---

# B5-L2 · Guardrail chặn và giao thức xin phép

## Tóm tắt

- **Guardrail** (lớp kiểm soát an toàn) bằng hook có ba câu trả lời hữu ích: từ chối, hỏi người, không quyết định.
- Command hook mặc định **fail-open** (lỗi hoặc hết giờ thì cho qua); muốn chặn khi không đọc nổi, code phải tự làm.
- Hook không mở rộng được quyền vượt rule `deny` hay `ask` trong permissions.
- Phần lớn chặn nhầm đến từ việc coi chữ trong lệnh là thứ lệnh sẽ tác động.
- Lý do chặn nên kèm bước kế tiếp, và quy tắc dự án nên ghi: bị chặn thì dừng và báo cáo, không đi vòng.

## Khi nào nên dùng

Rule quyền tĩnh đủ cho việc nhận ra bằng tên lệnh hay đường dẫn cố định. Hook đáng viết khi quyết định cần logic: file migration đã tồn tại thì không sửa, file mới thì được; hoặc khi cần một lời giải thích để agent tự đổi hướng.

Không đáng khi bạn cần ranh giới bảo mật chống kẻ cố tình: hook đọc chữ trong lệnh, mà một lệnh shell có vô số cách viết. Việc đó thuộc về sandbox, quyền hệ điều hành và không để bí mật trong tầm với.

## Cơ chế

Theo [hooks](https://code.claude.com/docs/en/hooks) (kiểm 20/12/2026), với `PreToolUse`:

- Exit 2 coi như `deny`, stderr thành lý do model đọc. Exit 0 không in gì nghĩa là không quyết định, luồng quyền bình thường tiếp tục.
- JSON trong `hookSpecificOutput` có `permissionDecision` là `allow`, `deny`, `ask` hoặc `defer`. Khi nhiều hook trả khác nhau, ưu tiên là `deny` > `defer` > `ask` > `allow`.
- `updatedInput` thay cả đối tượng input, nên phải giữ nguyên các trường không đổi. Quy tắc quyền được đánh giá trên input mới. Ghép với `allow` thì bỏ qua prompt, ghép với `ask` thì người dùng thấy input đã sửa. Không có quyết định đi kèm thì auto mode có thể từ chối lệnh đã đổi.
- Quy tắc `deny` và `ask` trong permissions vẫn được đánh giá dù hook trả gì.
- Matcher chỉ gồm chữ, số, `_`, `-`, `,`, `|` là danh sách tên tool chính xác; ký tự khác thì là regex JavaScript không neo.
- Timeout mặc định của command hook là 600 giây, và hook hết giờ không chặn trừ khi cấu hình `onFailure: block`.

```mermaid
flowchart TD
  A["Lời gọi tool"] --> B{"Hook đọc được input?"}
  B -- "Không" --> C["Exit 2: chặn và báo người dùng"]
  B -- "Có" --> D{"Khớp luật cấm?"}
  D -- "Có" --> E["deny kèm bước kế tiếp"]
  D -- "Không" --> F{"Việc cần người quyết?"}
  F -- "Có" --> G["ask kèm lý do"]
  F -- "Không" --> H["Exit 0 im lặng: theo quyền bình thường"]
```

## Kỹ thuật

**1. Chọn đúng câu trả lời.** `deny` cho việc không bao giờ đúng. `ask` cho việc đôi khi đúng và hậu quả lớn. Im lặng cho phần còn lại; đừng trả `allow` chỉ để đỡ bị hỏi, vì nó bỏ qua prompt.

**2. Quyết định fail-open hay fail-closed cho từng hook.** Hook bảo vệ thứ không hoàn tác được nên chặn khi không đọc nổi input. Hook chỉ nhắc việc thì nên cho qua, vì một lỗi script không nên làm tê liệt cả phiên.

**3. Đọc từ, không tìm chuỗi.** Tách lệnh thành từ, giữ phần trong dấu nháy thành một từ. Nhờ vậy commit message nhắc tên lệnh nguy hiểm không bị chặn.

**4. Lý do kèm bước kế tiếp.** "Đây là migration đã có, hãy thêm file mới" giúp agent sửa ngay, không thử vòng.

**5. Cần người duyệt thì dùng prompt quyền.** Trả `ask` để Claude Code hỏi thẳng người, thay vì tự dựng cách duyệt qua chat mà model có thể tự trả lời thay. Lý do nên nói rõ thứ sẽ bị tác động để người duyệt không bấm theo phản xạ.

**6. Bypass chỉ qua kênh agent không với tới**, ví dụ biến môi trường người đặt trước khi mở phiên. File config hay token trong lệnh thì agent tự viết được.

Ví dụ hoàn chỉnh, `.claude/hooks/migration-guard.cjs`:

```js
const fs = require('fs');
const path = require('path');

function decide(permissionDecision, permissionDecisionReason) {
  console.log(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision, permissionDecisionReason },
  }));
}

// Quoted text stays one word, so a commit message is not read as a command.
const words = (command) =>
  [...command.matchAll(/"([^"]*)"|'([^']*)'|([^\s;&|]+)/g)].map((m) => m[3] ?? m[1] ?? m[2]);

try {
  const { cwd = process.cwd(), tool_input: ti = {} } = JSON.parse(fs.readFileSync(0, 'utf8'));
  if (ti.file_path) {
    const file = path.resolve(cwd, ti.file_path);
    const rel = path.relative(process.env.CLAUDE_PROJECT_DIR || cwd, file);
    if (rel.startsWith(path.join('db', 'migrations') + path.sep) && fs.existsSync(file)) {
      decide('deny', `${rel} is an existing migration. Add a new migration file instead.`);
    }
  } else if (words(ti.command ?? '').includes('db:reset')) {
    decide('ask', 'db:reset drops local data. Approve only if the data can be lost.');
  }
} catch {
  console.error('migration-guard could not check this call, so it is blocked. Tell the user.');
  process.exit(2);
}
```

`.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Write|Edit|Bash",
        "hooks": [{ "type": "command", "command": "node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/migration-guard.cjs\"" }]
      }
    ]
  }
}
```

`cases.sh`, bộ test gồm ca phải chặn và ca phải cho qua:

```bash
fail=0
check() {
  out=$(printf '%s' "$2" | node .claude/hooks/migration-guard.cjs 2>/dev/null); code=$?
  case "$code:$out" in
    2:*) got=block ;; 0:*'"deny"'*) got=deny ;; 0:*'"ask"'*) got=ask ;; 0:) got=pass ;; *) got=error ;;
  esac
  [ "$got" = "$1" ] || { echo "FAIL want=$1 got=$got $2"; fail=1; }
}
check deny  '{"tool_input":{"file_path":"db/migrations/001_init.sql"}}'
check pass  '{"tool_input":{"file_path":"db/migrations/002_new.sql"}}'
check pass  '{"tool_input":{"file_path":"src/app.js"}}'
check ask   '{"tool_input":{"command":"npm run db:reset"}}'
check pass  '{"tool_input":{"command":"git commit -m \"document db:reset\""}}'
check block 'not json'
[ $fail = 0 ] && echo OK
```

Giới hạn cần biết: `bash -c "npm run db:reset"` lọt qua, vì cả chuỗi lồng là một từ. Sửa bằng cách phân tích lồng thì code phình nhanh; hãy quyết định mức cần thiết theo thiệt hại thật.

## Bẫy thường gặp

- **Mẫu quá ngây thơ.** Tìm chuỗi `db:reset` trong cả dòng lệnh sẽ chặn luôn commit message hay câu `grep` chỉ nhắc tên nó.
- **Duyệt phản xạ.** Chặn oan nhiều thì người bấm đồng ý không đọc (**approval fatigue**). Đọc đường dẫn hoặc lệnh trong câu hỏi trước.
- **Agent đi vòng.** Tách chuỗi, đổi tool, ghép lại tên file là đánh lừa bộ lọc. Quy tắc dự án cần nói rõ: bị chặn thì dừng và hỏi.
- **Hook sập mà tưởng đang bảo vệ.** Script thiếu thư viện thoát mã 1 và mọi thứ được chạy. Chạy `cases.sh` sau mỗi lần sửa và trong CI.
- **Quên quyền của kênh khác.** Matcher `Bash` không chặn tool sửa file; liệt kê mọi đường tới tài nguyên được bảo vệ.

## Tự làm thử

Cần Node và Bash.

1. `mkdir -p guard-lab/.claude/hooks guard-lab/db/migrations && cd guard-lab`.
2. `echo 'create table a(id int);' > db/migrations/001_init.sql`.
3. Chép ba file ở trên.
4. Chạy `bash cases.sh`, kỳ vọng `OK`.
5. Đổi `words(...)` thành `ti.command.split(' ')`, chạy lại và xem ca commit message đỏ. Đổi lại.
6. Mở Claude Code trong thư mục này, nhờ nó thêm một cột vào `001_init.sql`. Xem nó bị từ chối rồi tạo migration mới.
7. Nhờ nó chạy `npm run db:reset` và đọc prompt hỏi.
8. Thêm một ca lách bạn nghĩ ra vào `cases.sh`, rồi quyết định sửa hook hay ghi nó thành giới hạn.

Xong khi `bash cases.sh` in đúng `OK`.

## Đối chiếu với dự án của bạn

1. **Việc nào ở đây không hoàn tác được?** Đọc script deploy, migration, reset dữ liệu. Tốt: mỗi việc có rule hoặc hook. Thiếu thì thêm; môi trường dùng rồi bỏ thì để nguyên.
2. **Mỗi hook chặn làm gì khi input hỏng hoặc bị crash?** Đọc nhánh `catch`. Hướng fail phải là lựa chọn có ghi lại, không phải mặc nhiên.
3. **Hook có test cho ca phải cho qua không?** Chỉ test ca chặn thì không thấy chặn oan. Thêm mỗi sự cố thật thành một ca.
4. **Thông báo chặn có bước kế tiếp không?** Đọc chuỗi lý do; thiếu thì bổ sung.
5. **Hook có trả `allow` hay `updatedInput` không?** Kiểm nó không bỏ qua prompt cho phần lớn hơn ý định.
6. **Agent mở khoá được bằng gì?** Tìm cờ bypass trong config hay file trạng thái nó ghi được; chuyển sang biến môi trường.
7. **CLAUDE.md có nói phải làm gì khi bị chặn không?** Thiếu thì thêm một câu: dừng và báo cáo.

## Nguồn

- [Hooks reference](https://code.claude.com/docs/en/hooks), kiểm 20/12/2026
