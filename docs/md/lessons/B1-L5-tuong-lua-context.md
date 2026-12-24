---
id: "B1-L5"
title: "Tường lửa context: chặn lần đọc làm ngập phiên"
module: "B1"
level: 3
minutes: 40
last_verified: "2026-12-19"
features: ["PreToolUse hooks", "Exit code 2 blocking", "additionalContext", "permissions deny rules", "Read tool offset and limit"]
topics: ["context-and-tokens", "hooks", "token-optimization"]
summary: "Chặn agent đọc thư mục rác và file quá lớn bằng hook PreToolUse, và biết lớp nào mới là chặn cứng."
---

# B1-L5 · Tường lửa context: chặn lần đọc làm ngập phiên

## Tóm tắt

- Một **PreToolUse hook** (hook chạy trước khi tool thực thi) exit 2 sẽ chặn lần gọi và đưa stderr cho model làm lý do.
- Cần để ý hai thứ: thư mục sinh tự động, và file quá lớn dù nằm đúng chỗ.
- Tool không nằm trong matcher thì hook không bao giờ thấy.
- Hook lỗi hoặc quá hạn mặc định không chặn.
- Hook khớp chữ chỉ là lớp giảm nhiễu; lớp chặn cứng là **permission deny rule** và sandbox, mỗi thứ có giới hạn riêng.

## Khi nào nên dùng

Dự án web hay API sinh ra đúng loại thư mục làm ngập context: phụ thuộc, bản build, báo cáo coverage, log vài chục MB. Một lần đọc hoặc `grep -r` lỡ tay tốn token vô ích và đẩy phiên tới ngưỡng nén. Lời dặn "đừng đọc thư mục rác" chỉ là chữ; hook là code chạy trước tool.

Đáng làm khi repo có file sinh tự động lớn hoặc bạn thấy phiên phình ra sau vài lần đọc. Không đáng cho repo nhỏ toàn mã nguồn: hook thêm một tiến trình trước mỗi lần gọi và thêm một thứ phải bảo trì.

## Cơ chế

```mermaid
flowchart TD
  A["Model gọi tool"] --> M{"Tool có trong matcher?"}
  M -->|"không"| P["Luồng quyền bình thường"]
  M -->|"có"| H["PreToolUse hook"]
  H -->|"exit 2"| X["Chặn, stderr thành lý do"]
  H -->|"exit 0"| P
  H -->|"lỗi hoặc quá hạn"| P
```

Các sự kiện dưới đây theo [hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026.

- Exit code 2 chặn lần gọi và đưa stderr cho model. Exit 0 cho đi tiếp, JSON in ra stdout vẫn được áp dụng.
- Hook lỗi hoặc quá hạn mặc định không chặn: lần gọi đi qua luồng quyền bình thường. Muốn chặn khi hook hỏng thì đặt `"onFailure": "block"` (cần Claude Code từ v2.1.295).
- `additionalContext` trong `hookSpecificOutput` được chèn như system reminder cạnh kết quả tool, nên model thấy ở request kế tiếp. Dùng để cảnh báo mà không chặn.
- **Matcher** dạng `Bash|Read` là danh sách tên tool chính xác; có ký tự khác thì thành regex không neo.

Về lớp chặn cứng ([permissions](https://code.claude.com/docs/en/permissions), kiểm 19/12/2026): một luật allow không khoét được ngoại lệ ra khỏi luật deny rộng hơn; luật `Bash(...)` chỉ khớp dạng lệnh Claude thường viết, không phải ranh giới bảo mật quanh chương trình. Luật `Read(...)` áp lên lệnh Bash như `cat` ra sao: chưa kiểm chứng.

## Kỹ thuật

### Một hook kiểm thư mục và cỡ file

`.claude/hooks/read-guard.cjs`. Danh sách thư mục và ngưỡng 200 KB là lựa chọn của ví dụ, hãy chỉnh theo repo:

```js
const fs = require("fs");
const path = require("path");

const JUNK = new Set(["node_modules", "dist", "build", "coverage", "logs"]);
const MAX_BYTES = 200 * 1024;

function block(reason) {
  console.error(reason);
  process.exit(2);
}

let raw = "";
process.stdin.on("data", (chunk) => (raw += chunk));
process.stdin.on("end", () => {
  try {
    const { tool_input: input = {}, cwd = "." } = JSON.parse(raw);
    const target = input.file_path || input.path;
    if (!target) process.exit(0);

    const root = process.env.CLAUDE_PROJECT_DIR || cwd;
    const full = path.resolve(cwd, target);
    const junk = path.relative(root, full).split(path.sep).find((part) => JUNK.has(part));
    if (junk) block(`${junk}/ holds generated files. Read a summary, or ask the user.`);

    const whole = input.file_path && !input.offset && !input.limit;
    if (whole && fs.existsSync(full) && fs.statSync(full).size > MAX_BYTES) {
      block("Large file. Search it first, then Read with offset and limit.");
    }
  } catch (error) {
    console.error(`read-guard: ${error.message}`); // exit 0: fail open
  }
});
```

Đăng ký trong `.claude/settings.json`:

```json
{
  "hooks": {
    "PreToolUse": [
      {
        "matcher": "Read|Grep|Glob",
        "hooks": [
          { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/read-guard.cjs\"", "timeout": 5 }
        ]
      }
    ]
  },
  "permissions": {
    "deny": ["Read(./logs/**)"]
  }
}
```

Ví dụ này không xem lệnh Bash, nên `cat` một file lớn vẫn lọt. Muốn phủ Bash phải phân tích chuỗi lệnh, và kết quả chỉ là gần đúng.

### Thói quen đi kèm

1. **Thông báo chặn phải chỉ đường thay thế**: tìm trước, đọc theo cửa sổ. Chỉ nói "không" thì model dễ thử cách vòng.
2. **Ngưỡng theo byte** cho phán quyết tái lập được; đổi lại nó không biết nội dung đắt hay rẻ theo token.
3. **Chọn ngưỡng theo file thật trong repo,** sao cho việc bình thường không bị chặn.
4. **Log thì đọc phần cuối** bằng `tail`, đừng đọc cả file.
5. **Ghi vào CLAUDE.md**: "bị chặn thì dừng và báo cáo, không tìm cách lách".

## Bẫy thường gặp

- **Đi vòng rào.** Agent đang cố xong việc có thể đổi cách viết lệnh để qua hook khớp chữ. Đọc transcript; thứ thật sự cấm thì dùng deny và sandbox.
- **Lỗ hổng matcher.** Chỉ gắn `Read` thì `Grep` vào thư mục rác vẫn chạy. Liệt kê từng tool có thể đọc.
- **Hỏng im lặng.** Không thấy chặn không có nghĩa là đang hoạt động. Chạy bài kiểm input giả định kỳ.
- **Chặn nhầm.** Thư mục tên `build` có thể chứa mã nguồn. Đối chiếu danh sách với repo.

## Tự làm thử

Cần Node. Làm trong thư mục tạm.

1. `mkdir -p guard-lab/.claude/hooks guard-lab/logs guard-lab/src && cd guard-lab && git init`.
2. Tạo file mẫu: `head -c 400000 /dev/zero > src/big.txt; echo ok > src/small.txt`.
3. Tạo `read-guard.cjs` và `settings.json` như trên.
4. Viết `check.sh`:

```bash
run() {
  echo "{\"cwd\":\"$PWD\",\"tool_input\":$1}" |
    CLAUDE_PROJECT_DIR="$PWD" node .claude/hooks/read-guard.cjs 2>/dev/null
  echo -n "$? "
}
run '{"file_path":"logs/app.log"}'
run '{"file_path":"src/big.txt"}'
run '{"file_path":"src/big.txt","limit":50}'
run '{"file_path":"src/small.txt"}'
run '{"path":"logs"}'
```

5. Mở Claude Code tại đây, nhờ đọc `src/big.txt` và `logs/app.log`, xem cách nó phản ứng khi bị chặn.
6. Nhờ nó `cat src/big.txt` bằng Bash: ví dụ này không chặn. Ghi lại.

Xong khi lệnh sau in ra `OK`:

```bash
[ "$(bash check.sh)" = "2 2 0 0 2 " ] && echo OK
```

## Đối chiếu với dự án của bạn

1. **Thư mục sinh tự động nào lớn?** Chạy `du -sh */`. Có thì đưa vào danh sách chặn; không thì chưa cần hook.
2. **Đã có hook hoặc deny rule nào che chúng chưa?** Đọc `.claude/settings.json`. Đã đủ thì đừng thêm lớp thứ hai trùng việc.
3. **Matcher có phủ mọi tool đọc không?** So với `Read`, `Grep`, `Glob`, `Bash`. Lỗ nào chấp nhận thì ghi rõ.
4. **Thông báo chặn có nói cách làm khác không?** Chạy hook với input giả và đọc stderr.
5. **Hook hỏng thì sao?** Đưa input rỗng. Hook giảm nhiễu nên fail-open; hook an toàn thì cân nhắc `onFailure: "block"`.
6. **Thứ không được phép đọc có đang chỉ dựa vào hook?** Thêm deny rule và tự thử cả đường `cat`.
7. **Trước và sau, `/context` khác nhau thế nào?** Không thấy lợi và hay chặn nhầm thì gỡ.

## Nguồn

- [Hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026
- [Permissions](https://code.claude.com/docs/en/permissions), kiểm 19/12/2026
