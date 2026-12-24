---
id: "B1-L4"
title: "Output style: đổi hành vi ở tầng hệ thống"
module: "B1"
level: 3
minutes: 40
last_verified: "2026-12-19"
features: ["output styles", "keep-coding-instructions", "outputStyle setting", "prompt caching", "SessionStart context injection"]
topics: ["instructions-and-rules"]
summary: "Viết một output style đổi vai trò và khung câu trả lời cho cả phiên, và biết khi nào phải dùng công cụ khác."
---

# B1-L4 · Output style: đổi hành vi ở tầng hệ thống

## Tóm tắt

- **Output style** là bộ chỉ dẫn đặt vai trò, giọng điệu và khung trả lời cho mọi phản hồi trong một phiên.
- Style tự viết có thể bỏ phần chỉ dẫn kỹ thuật phần mềm có sẵn, trừ khi đặt `keep-coding-instructions: true`.
- Đổi style giữa phiên không phá **prompt cache** (lưu phần đầu prompt để đọc lại rẻ hơn).
- Subagent thường chạy system prompt riêng, nên style không đổi cách chúng trả lời.
- Style là lời dặn; việc bắt buộc phải đi bằng hook hoặc permission.

## Khi nào nên dùng

Bạn lặp một yêu cầu: "review file này, nói rõ rủi ro ở đâu, đừng viết lại". Gõ vào mỗi prompt thì mỗi lần một khác. Nhét vào CLAUDE.md thì nó chi phối cả lúc bạn đang viết code. Style là lớp ở giữa: bật cho cả phiên, tắt bằng một lệnh.

Đáng dùng khi mọi lượt trong phiên cần cùng giọng hoặc cùng khung, hay Claude phải đóng một vai khác. Không đáng khi chỉ dẫn chỉ cần cho một thao tác: hãy làm **skill** (gói hướng dẫn nạp khi gọi), nó không chiếm chỗ ở các lượt khác.

| Bạn muốn | Dùng | Lý do |
|---|---|---|
| Mọi phản hồi cùng giọng, độ dài, khung | Output style | Áp cả phiên, đổi bằng một lệnh |
| Claude biết quy ước, lệnh chạy, cấu trúc dự án | CLAUDE.md | Luôn nạp, không phụ thuộc style |
| Quy trình cho một loại việc | Skill | Nạp khi gọi hoặc khớp mô tả |
| Việc phải xảy ra mọi lần | Hook | Code chạy, không nhờ model nhớ |
| Người giúp việc có prompt, model, tool riêng | Subagent | Context riêng, trả về bản tóm tắt |

Bảng tóm lại từ trang [output styles](https://code.claude.com/docs/en/output-styles) (kiểm 19/12/2026).

## Cơ chế

Các điểm dưới đây đều theo [output styles](https://code.claude.com/docs/en/output-styles), kiểm 19/12/2026, trừ chỗ ghi khác.

- **Built-in** (có sẵn): Default, Proactive, Concise, Explanatory, Learning. Mỗi kiểu ngoài Default giữ nguyên chỉ dẫn kỹ thuật phần mềm của Claude Code rồi thêm phần riêng.
- **Custom** (tự viết): file Markdown có frontmatter ở `~/.claude/output-styles` (user), `.claude/output-styles` (project) hoặc thư mục managed policy. Style dự án được nạp từ mọi `.claude/output-styles/` giữa thư mục làm việc và gốc repo; trùng tên thì file gần thư mục làm việc thắng. Plugin cũng đóng gói được style.
- **Frontmatter**: `name`, `description`, `keep-coding-instructions` (mặc định `false`) và `force-for-plugin` (chỉ plugin). Trường sai chính tả bị bỏ qua không báo lỗi; YAML hỏng thì style vẫn nạp theo tên file nhưng không có trường nào.
- **`keep-coding-instructions`**: trên system prompt đầy đủ, style tự viết bỏ phần chỉ dẫn có sẵn (giới hạn phạm vi sửa, cách comment, cách kiểm chứng) trừ khi đặt `true`. Với system prompt rút gọn thì trường này không tác dụng; muốn có tác dụng phải đặt `CLAUDE_CODE_SIMPLE_SYSTEM_PROMPT` bằng `0`. Prompt nào đang chạy trong Desktop app: chưa kiểm chứng.
- **Chọn style**: `/output-style <tên>`, `/config`, hoặc trường `outputStyle` trong settings; lệnh và menu ghi vào `.claude/settings.local.json`. Trong Desktop app, đặt `outputStyle` thẳng vào file settings vì `/config` ở đó mở trang Settings. `/output-style` cần Claude Code từ v2.1.269.
- **Thời điểm đọc file**: ở terminal, style được đọc lúc khởi động, nên tạo hoặc sửa file giữa phiên thì phải khởi động lại.
- **Phạm vi**: áp cho hội thoại chính và fork. Subagent thường chạy system prompt riêng.
- **Giá**: style thêm token đầu vào, prompt caching giảm phần này sau request đầu. Đổi style giữa phiên không phá cache vì chỉ dẫn mới đến dưới dạng message; đổi model hay bật tắt MCP server nạp sẵn thì làm hỏng cache ([prompt caching](https://code.claude.com/docs/en/prompt-caching), kiểm 19/12/2026). Sửa CLAUDE.md giữa phiên chỉ có tác dụng sau `/clear` hoặc `/compact` (cùng trang).

Trang output styles cũng nói rõ: style là chỉ dẫn Claude tuân theo, không phải bảo đảm.

## Kỹ thuật

Một style review cho dự án web, `.claude/output-styles/code-review.md`:

```markdown
---
name: Code review
description: Review code for risk, without rewriting it.
keep-coding-instructions: true
---

You review code for this team. Read and judge; do not rewrite unless asked.
Name risks before style points, because a style note hides a real bug when it comes first.

Answer with exactly these headings, and write "None" under an empty one:

## Correctness risks
## Missing tests
## Suggested fixes (at most three, one line each)
```

Bố cục đó gồm một đoạn vai trò, lý do cho quy tắc, rồi khung bắt buộc.

1. **Viết lý do, đừng chỉ viết cấm.** Theo kinh nghiệm của chúng tôi, lý do giúp model xử đúng cả tình huống bạn không liệt kê.
2. **Chỉ ép khung khi người đọc cần.** Khung cố định giúp so các câu trả lời, nhưng thừa với câu hỏi ngắn.
3. **Nếu đưa ví dụ vào style,** nói rõ đó chỉ là minh hoạ, kẻo model lặp lại gần nguyên văn.
4. **Giữ `keep-coding-instructions: true`** khi Claude còn viết hoặc sửa code.
5. **Chọn style theo dự án**, lưu ở `.claude/settings.local.json`, để style review không rò sang việc khác.
6. **Đừng nói một điều ở hai nơi.** Nếu CLAUDE.md hoặc một hook đã đưa chỉ dẫn đó vào context, style không cần lặp lại.

## Bẫy thường gặp

- **Không có gì chặn model bỏ một mục** trong khung. Cần chắc chắn thì kiểm output bằng code.
- **Gõ `keep-coding-instruction`** (thiếu s): mặc định `false` âm thầm lấy đi kỷ luật coding. Kiểm tên trường bằng `grep`.
- **Style mới không hiện trong phiên đang mở** là bình thường: khởi động lại.
- **Tưởng subagent review cũng theo style.** Muốn chỉnh, sửa prompt của chính subagent.
- **Đổi style liên tục** tuy không phá cache nhưng mỗi lần thêm một message vào hội thoại; đổi ở ranh giới việc.

## Tự làm thử

1. `mkdir -p style-lab/.claude/output-styles && cd style-lab && git init`.
2. Tạo file mẫu: `echo 'function total(items) { return items.reduce((s, i) => s + i.price); }' > cart.js`.
3. Tạo `.claude/output-styles/code-review.md` như trên.
4. Mở Claude Code ở thư mục này, gõ `/output-style` và chọn `Code review`. Nếu không có lệnh, ghi `{"outputStyle": "Code review"}` vào `.claude/settings.local.json` rồi mở phiên mới.
5. Nhập "Review cart.js", lưu câu trả lời vào `review.md`.
6. Chạy `/context` khi style đang bật, đổi `/output-style default`, chạy lại; ghi hai số.
7. Thí nghiệm: đổi tên trường thành `keep-coding-instruction`, khởi động lại, nhờ sửa `cart.js` và so cách sửa. Mức khác biệt: chưa kiểm chứng. Trả lại tên đúng.

Xong khi lệnh sau in ra `OK`:

```bash
grep -q '^keep-coding-instructions: true' .claude/output-styles/code-review.md && [ "$(grep -cE 'Correctness risks|Missing tests|Suggested fixes' review.md)" -ge 3 ] && echo OK
```

## Đối chiếu với dự án của bạn

1. **Yêu cầu về giọng hay khung nào đang bị gõ lặp?** Hỏi người dùng hoặc xem CLAUDE.md. Lặp ở mọi lượt thì làm style; lặp theo thao tác thì làm skill.
2. **CLAUDE.md có đoạn chỉ đúng khi review hay giải thích?** Chuyển sang style hoặc skill. Để nguyên nếu đúng ở mọi việc.
3. **Style tự viết có `keep-coding-instructions: true` đúng chính tả không?** `grep` trong `.claude/output-styles/`. Thiếu thì thêm, trừ style cố ý dùng cho việc không phải code.
4. **Có quy tắc an toàn nào chỉ nằm trong style?** Ví dụ không đọc file bí mật. Chuyển sang permission hoặc hook.
5. **Style có lặp lại điều đã nói ở chỗ khác không?** So file style với CLAUDE.md và các hook chèn context. Giữ một nơi.
6. **Subagent nào được kỳ vọng theo style?** Đưa yêu cầu vào prompt của nó.

## Nguồn

- [Output styles](https://code.claude.com/docs/en/output-styles), kiểm 19/12/2026
- [How Claude Code uses prompt caching](https://code.claude.com/docs/en/prompt-caching), kiểm 19/12/2026
