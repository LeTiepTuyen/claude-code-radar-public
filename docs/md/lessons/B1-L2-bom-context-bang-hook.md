---
id: "B1-L2"
title: "Bơm context bằng hook"
module: "B1"
level: 3
minutes: 45
last_verified: "2026-12-19"
features: ["SessionStart hook", "UserPromptSubmit hook", "additionalContext", "hook input cwd", "CLAUDE_PROJECT_DIR"]
topics: ["hooks", "context-and-tokens"]
summary: "Viết hook đưa đường dẫn, nhánh, ngày vào context một cách tất định và chọn đúng thư mục gốc để tính chúng."
---

# B1-L2 · Bơm context bằng hook

## Tóm tắt

- **Hook** (script chạy tại một sự kiện) đưa thông tin vào context bằng code, nên model không phải tự nhớ.
- `cwd` trong input của hook đi theo `cd` và worktree; `CLAUDE_PROJECT_DIR` giữ thư mục phiên khởi động.
- Thông tin về dự án nên neo vào `CLAUDE_PROJECT_DIR`; thông tin về việc đang làm lấy từ `cwd`.
- Output quá 10.000 ký tự bị lưu ra file và context chỉ nhận một đoạn xem trước.
- Hook hỏng mà vẫn exit 0 thì im lặng, nên cần bài kiểm bằng input giả.

## Khi nào nên dùng

CLAUDE.md chỉ là lời dặn ([B1-L1](B1-L1-claude-md-rules-va-pham-vi.md)). Có giá trị không được phép lệch: thư mục ghi báo cáo, môi trường (staging hay production), nhánh git, ngày chạy. Nếu để model nhớ hoặc đoán, sai một lần là file nằm sai chỗ hoặc lệnh chạy nhầm môi trường.

Đáng dùng khi giá trị tính được bằng code, thay đổi giữa các máy hoặc các phiên, và sai thì tốn kém. Không đáng khi đó là quy ước cố định vài dòng: viết vào CLAUDE.md rẻ và dễ bảo trì hơn.

## Cơ chế

```mermaid
flowchart TD
  A["Hook được gọi"] --> B["stdin JSON: cwd, đi theo cd"]
  A --> D["Biến môi trường CLAUDE_PROJECT_DIR: thư mục khởi động"]
  B --> F["Chạy git, xác định file đang làm"]
  D --> G["Đường dẫn báo cáo, cấu hình dự án"]
  F --> H["stdout hoặc additionalContext"]
  G --> H
  H --> M["Context của model"]
```

### Hai sự kiện hay dùng để bơm

- **SessionStart** chạy khi phiên bắt đầu hoặc tiếp tục; matcher gồm `startup`, `resume`, `clear`, `compact`, `fork`. Stdout dạng chữ thường được thêm vào context, hoặc trả JSON có `hookSpecificOutput.additionalContext`; nội dung hiện ở đầu hội thoại, trước prompt đầu tiên. Timeout mặc định của hook dạng command ở đây là 600 giây ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026).
- **UserPromptSubmit** chạy mỗi khi bạn gửi prompt (và cả lượt Claude tự khởi động), không có matcher. Stdout hoặc `additionalContext` đi kèm prompt; exit 2 chặn prompt và stderr là lý do. Timeout mặc định là 30 giây ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026).

### Giới hạn cần biết

- **Kích thước.** Output vượt 10.000 ký tự bị lưu ra file; context chỉ nhận đường dẫn và 2.000 ký tự xem trước ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026).
- **Resume.** Văn bản đã bơm được lưu trong transcript và phát lại, không chạy lại hook cho lượt cũ, nên giờ hay nhánh git có thể đã cũ ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026).
- **Hai thư mục.** Trường `cwd` trong JSON stdin là thư mục hiện tại lúc hook được gọi, có thể khác thư mục khởi động. `CLAUDE_PROJECT_DIR` là thư mục phiên khởi động và không đổi khi `cd` ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026).

## Kỹ thuật

### Một hook bơm đường dẫn

`.claude/hooks/inject-paths.cjs`:

```js
let raw = "";
process.stdin.on("data", (chunk) => (raw += chunk));
process.stdin.on("end", () => {
  try {
    const { cwd } = JSON.parse(raw);
    const root = process.env.CLAUDE_PROJECT_DIR || cwd;
    console.log(JSON.stringify({
      hookSpecificOutput: {
        hookEventName: "UserPromptSubmit",
        additionalContext: `Report directory: ${root}/reports (hook cwd: ${cwd})`,
      },
    }));
  } catch (error) {
    console.error(`inject-paths: ${error.message}`);
    process.exit(0); // fail open: never block the prompt
  }
});
```

Đăng ký trong `.claude/settings.json`:

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/inject-paths.cjs\"",
            "timeout": 5
          }
        ]
      }
    ]
  }
}
```

### Sáu thói quen

1. **Chỉ bơm thứ tất định và ngắn.** Với UserPromptSubmit, mỗi ký tự là token trả ở mọi lượt.
2. **Bơm con trỏ thay vì nội dung.** "Quy ước API ở `docs/api.md`, đọc khi cần" rẻ hơn chép cả file.
3. **Chọn nguồn sự thật cho từng giá trị** và ghi lý do bằng comment đầu hook.
4. **Đặt `timeout` ngắn** cho UserPromptSubmit: hook chậm làm chậm mọi lượt.
5. **Nếu chống bơm lặp, hãy so đúng thứ có thể đổi.** Bỏ qua lần bơm chỉ an toàn khi nội dung thật sự không khác; điều kiện quá thô sẽ giữ lại dữ liệu cũ.
6. **Nghĩ đến SessionStart trước** cho thông tin không đổi trong phiên. Chọn UserPromptSubmit khi giá trị hay đổi hoặc cần nằm gần cuối context.

Với **subagent** (agent phụ có context riêng, không thấy hội thoại chính), đừng cho rằng nó biết những gì đã bơm ở phiên chính. Ghi đường dẫn vào prompt giao việc, hoặc dùng hook ở sự kiện SubagentStart và neo cùng một thư mục gốc. Nếu hai hook bơm tính đường dẫn từ hai nguồn khác nhau, phiên chính và subagent sẽ ghi vào hai nơi.

## Bẫy thường gặp

- **Đường dẫn đi theo `cd`.** Hook ghép `reports/` vào `cwd`; sau khi shell chuyển sang thư mục khác, lượt kế bơm đường dẫn mới, và agent tin nó sẽ ghi báo cáo nhầm chỗ. Không có lỗi nào hiện ra. Cách phát hiện: in cả `cwd` lẫn đường dẫn đã tính, rồi thử với `cwd` lạ.
- **Bơm quá dài bị cắt.** Giữ khối bơm ở vài trăm ký tự, đo bằng `wc -m`.
- **Dữ liệu cũ sau resume.** Với giá trị hay đổi, bơm lại mỗi lượt hoặc bơm lệnh để lấy giá trị.
- **Hỏng mà không ai biết.** **Fail-open** (lỗi thì cho đi tiếp) giữ phiên không bị kẹt, đổi lại bạn mất phần bơm mà không hay. Chạy bài kiểm input giả trong CI.

## Tự làm thử

Cần Node. Làm trong thư mục tạm.

1. `mkdir -p inject-lab/.claude/hooks inject-lab/sub && cd inject-lab && git init`.
2. Tạo `.claude/hooks/inject-paths.cjs` như trên.
3. Tạo `.claude/settings.json` như trên.
4. Kiểm bằng input giả, không cần Claude: `echo '{"cwd":"/tmp"}' | CLAUDE_PROJECT_DIR="$PWD" node .claude/hooks/inject-paths.cjs`. `Report directory:` phải nằm trong `inject-lab`, còn `hook cwd` là `/tmp`.
5. Tái hiện lỗi: đổi `root` thành `cwd`, chạy lại bước 4, thấy `Report directory:` trỏ vào `/tmp`. Đổi lại.
6. Mở Claude Code tại `inject-lab`, chạy `/hooks` để xác nhận hook đã đăng ký.
7. Hỏi "in dòng Report directory bạn nhìn thấy". Nhờ Claude chạy `cd sub` trong Bash, hỏi lại và so hai kết quả.

Xong khi lệnh sau in ra `OK`:

```bash
echo '{"cwd":"/tmp"}' | CLAUDE_PROJECT_DIR="$PWD" node .claude/hooks/inject-paths.cjs | grep -q 'inject-lab/reports' && echo '' | node .claude/hooks/inject-paths.cjs 2>/dev/null && echo OK
```

## Đối chiếu với dự án của bạn

1. **Giá trị nào đang được dặn bằng chữ mà sai thì tốn kém?** Đọc CLAUDE.md và rules. Đường dẫn ghi file, môi trường, nhánh đích là ứng viên để bơm. Giá trị cố định, vô hại thì để nguyên.
2. **Hook bơm nào dùng `cwd` cho thông tin dự án?** Tìm `cwd` trong `.claude/hooks/`. Tốt: đường dẫn dự án neo vào `CLAUDE_PROJECT_DIR`. Nếu dùng `cwd` cố ý cho monorepo nhiều dự án con thì ghi comment và để nguyên.
3. **Khối bơm dài bao nhiêu?** Chạy hook với input giả rồi `wc -m`. Dài thì thay nội dung bằng đường dẫn.
4. **Hook lỗi có để lại dấu vết không?** Đưa input rỗng vào. Tốt: exit 0 kèm log hoặc stderr. Hook mục đích chặn thì khác, đừng áp fail-open máy móc.
5. **Có bài kiểm input giả không?** Thiếu thì thêm vào script test, chạy với `cwd` là `/tmp`.
6. **Subagent và phiên chính có nhận cùng đường dẫn không?** So các hook và prompt giao việc. Lệch thì neo chung một gốc.

## Nguồn

- [Hooks reference](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026
