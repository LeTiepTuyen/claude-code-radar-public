# Radar

Ghi chú tiếng Việt về Claude Code và agentic AI, có link nguồn cho từng mục: bài học về skill, hook, subagent, MCP, CI và đội agent, tin tức, xu hướng, bài hay của chuyên gia, bài học từ video của Claude và thuật ngữ.

- **Đọc trên web:** https://letieptuyen.github.io/claude-code-radar-public/
- **Cho AI đọc:** https://letieptuyen.github.io/claude-code-radar-public/llms.txt
- **Đối chiếu một dự án đã có harness:** https://letieptuyen.github.io/claude-code-radar-public/md/harness-check.md
- **Toàn bộ trong một file:** https://letieptuyen.github.io/claude-code-radar-public/llms-full.txt
- **Dữ liệu để lọc theo loại, ngày, chủ đề:** https://letieptuyen.github.io/claude-code-radar-public/index.json

## Trông như thế nào

Ảnh chụp trang web ngày 28/12/2026. Bấm vào ảnh lớn để mở trang.

[![Trang Học tập: danh sách bài học về Claude Code, có bộ lọc theo chủ đề và module](images/hoc-tap.jpg)](https://letieptuyen.github.io/claude-code-radar-public/)

| Một bài học | Tin tức |
|---|---|
| ![Bài học Vòng lặp agent từ bên trong, mở đầu bằng phần tóm tắt và có mục lục](images/bai-hoc.jpg) | ![Trang Tin tức: tin về Claude, ChatGPT và Gemini, mỗi tin có link bài gốc](images/tin-tuc.jpg) |

| Trends | Repos |
|---|---|
| ![Trang Trends: xu hướng agentic AI xếp theo bốn giai đoạn](images/trends.jpg) | ![Trang Repos: thẻ repo đang được chú ý trên GitHub, kèm kết luận](images/repos.jpg) |

## Cài vào Claude Code

Mở Terminal và chạy lần lượt:

```bash
claude plugin marketplace add LeTiepTuyen/claude-code-radar-public
```

```bash
claude plugin install radar@claude-code-radar
```

Mở phiên mới rồi hỏi, ví dụ:

- "Dùng Radar, đối chiếu harness của dự án này và đề xuất tối đa năm việc nên làm. Chưa sửa gì."
- "Dùng Radar, tuần này Claude Code có gì mới đáng áp dụng cho dự án này?"

Lấy bản mới nhất:

```bash
claude plugin marketplace update claude-code-radar
```

```bash
claude plugin update radar@claude-code-radar
```

Muốn tự cập nhật: gõ `/plugin`, mở tab Marketplaces, chọn `claude-code-radar` và bật auto-update.

Plugin chỉ có một skill và các file Markdown. Nó không có hook, script hay MCP server.

## Không cài được plugin?

Dán câu này vào Claude Code:

> Đọc https://letieptuyen.github.io/claude-code-radar-public/md/harness-check.md, đối chiếu với CLAUDE.md, skill, agent, hook và settings của dự án này, mở những bài học liên quan, rồi báo ba nhóm: đã có, nên thêm (tối đa năm việc, kèm link nguồn), không cần. Chưa sửa gì.

Mục lục đầy đủ, gồm cả tin mới: https://letieptuyen.github.io/claude-code-radar-public/llms.txt

## Lưu ý

- Đây là ghi chú cá nhân, do AI viết và kiểm, có thể sai hoặc cũ. Hãy mở link nguồn trước khi áp dụng.
- Radar không thuộc Anthropic, OpenAI hay Google. Bài gốc thuộc về tác giả của chúng; ở đây là bản tóm tắt hoặc kể lại bằng lời khác, kèm link.
