---
id: "B6-L1"
title: "Subagent: giới hạn tool, chia tầng model, cô lập context"
module: "B6"
level: 6
minutes: 45
last_verified: "2026-12-20"
features: ["subagents", "tools allowlist", "model tiering", "context isolation", "SubagentStart hook"]
topics: ["subagents-and-orchestration", "token-optimization"]
summary: "Cấu hình subagent với đúng tool, đúng model và lời giao việc đủ ý, rồi kiểm rằng giới hạn có tác dụng."
---

# B6-L1 · Subagent: giới hạn tool, chia tầng model, cô lập context

## Tóm tắt

- **Subagent** (agent con) là một vòng lặp agent riêng với ba thứ chỉnh được: tool nó cầm, model nó chạy và context nó nhìn thấy.
- Bỏ trống `tools` nghĩa là agent thừa kế mọi tool dành cho subagent, nên một agent "chỉ review" vẫn có thể sửa file.
- Subagent không thấy hội thoại của phiên chính; tin nhắn giao việc phải tự đủ, và chỉ bản tóm tắt cuối quay về.
- Cho `Write` là cho ghi, không kèm giới hạn đường dẫn; muốn giới hạn phải dùng quy tắc quyền hoặc hook, không phải lời dặn.
- Model rẻ không đồng nghĩa quyền hẹp: chọn tool và chọn model là hai quyết định riêng.

## Khi nào nên dùng

Review test, đọc log dài hay quét một thư mục lớn làm đầy context bằng những thứ phiên chính không cần giữ. Subagent đẩy phần đọc nặng ra ngoài và chỉ trả về kết luận. Nó cũng đáng dùng khi bạn cần một **ranh giới tool** cứng, ví dụ agent đọc nội dung web không được chạy shell.

Không đáng khi việc nhỏ, khi việc cần lịch sử hội thoại mới làm đúng, hoặc khi người dùng đang trao đổi trực tiếp về nó. Lúc đó làm ngay trong phiên chính.

## Cơ chế

```mermaid
flowchart LR
  subgraph Main["Phiên chính"]
    A["Lịch sử hội thoại"]
    B["Tin nhắn giao việc"]
  end
  subgraph Sub["Subagent, context mới"]
    C["System prompt của agent"]
    D["CLAUDE.md và git status"]
    E["Vòng lặp tool trong allowlist"]
  end
  A -. "không thấy" .-> Sub
  B --> C
  D --> E
  C --> E
  E --> F["Bản tóm tắt cuối"]
  F --> Main
```

Subagent là file Markdown có frontmatter trong `.claude/agents/`. Chỉ `name` và `description` bắt buộc; `description` là thứ Claude đọc để quyết định có giao việc hay không ([sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 20/12/2026). Các điểm sau đều từ trang đó, kiểm 20/12/2026:

- **`tools`** là **allowlist** (danh sách cho phép); bỏ trống là thừa kế mọi tool dành cho subagent. **`disallowedTools`** là denylist, áp dụng trước `tools`.
- **`model`** nhận `sonnet`, `opus`, `haiku`, `fable`, ID đầy đủ hoặc `inherit`. Thứ tự chọn: tham số lúc gọi, rồi frontmatter, rồi biến `CLAUDE_CODE_SUBAGENT_MODEL`, rồi model của phiên chính.
- **Cô lập context**: subagent bắt đầu bằng cửa sổ trống, không thấy lịch sử hội thoại, skill đã gọi hay file đã đọc. Nó nhận system prompt riêng, tin nhắn giao việc, CLAUDE.md (trừ Explore, Plan) và git status. Chỉ **fork** (bản sao phiên) mới thừa kế hội thoại cha.
- **Lồng nhau**: mặc định subagent có thể sinh subagent tới ba tầng dưới phiên chính; `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH=1` tắt lồng. Cú pháp `Agent(worker)` giới hạn loại được sinh chỉ có tác dụng với agent chạy bằng `claude --agent`; trong định nghĩa subagent, danh sách trong ngoặc bị bỏ qua.
- **Song song và chi phí**: tối thiểu 20 subagent chạy đồng thời, dùng chung hạn mức với phiên chính. `/tasks` hiện model và effort từng subagent; transcript nằm ở `~/.claude/projects/<project>/<sessionId>/subagents/agent-<id>.jsonl`.
- **Ưu tiên phạm vi**: managed, rồi cờ `--agents`, rồi `.claude/agents/` của project, rồi `~/.claude/agents/`, cuối cùng plugin. Frontmatter `hooks`, `mcpServers`, `permissionMode` bị bỏ qua với agent từ plugin.
- Explore dựng sẵn dùng đúng model của phiên chính; riêng khi phiên chính chạy Fable thì trên gói subscription Explore chuyển sang Opus. Muốn rẻ hơn thì tạo agent tên `Explore` với `model: haiku`. Mức giá cụ thể mỗi model: chưa kiểm chứng ở bài này.

## Kỹ thuật

**1. Viết `tools` trước, `description` sau.** Hỏi "agent này tệ nhất có thể làm gì?" rồi cắt tool tới khi câu trả lời chấp nhận được.

| Loại việc | Tool gợi ý | Model khởi đầu |
|---|---|---|
| Quét và tìm trong repo | `Read, Grep, Glob` | Haiku |
| Đọc nội dung web chưa tin cậy, ghi ra bản tóm tắt | `Read, Write` | Sonnet |
| Review code hoặc test | `Read, Grep, Glob` | Sonnet hoặc Opus |
| Chạy test | `Read, Bash`, tách khỏi vai review | Haiku hoặc Sonnet |

Bảng này là lời khuyên của bài, không phải mặc định của Claude Code.

**2. Hiểu allowlist không làm gì.** Agent `Read, Write` không chạy được lệnh và không gọi web, nhưng vẫn đọc được mọi file nó được phép đọc và ghi ra ngoài thư mục bạn mong. Tách đọc khỏi ghi; nếu reviewer cần xuất báo cáo, chặn phần còn lại bằng quy tắc quyền hoặc hook `PreToolUse` (xem [B5-L2](B5-L2-guardrail-va-giao-thuc-xin-phep.md)).

**3. Chọn model theo cái giá của sai lầm.** Việc theo mẫu chạy model rẻ; thiết kế và review cuối chạy model mạnh. Chạy cùng ba mẫu thử ở hai model và chỉ nâng khi model rẻ bỏ sót lỗi có thật. Kết luận từ model rẻ cần một bên thứ hai kiểm.

**4. Giao việc tự đủ.** Ghi đường dẫn chính xác, tiêu chí xong, file được ghi và định dạng báo cáo. Khuôn giao việc là chủ đề của B6-L2.

**5. Ép một model cho cả phiên** bằng `CLAUDE_CODE_SUBAGENT_MODEL` cộng `CLAUDE_CODE_SUBAGENT_MODEL_FORCE=1` (từ v2.1.257) khi cần giữ chi phí ([sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 20/12/2026).

Ví dụ hoàn chỉnh, lưu ở `.claude/agents/test-reviewer.md`:

```markdown
---
name: test-reviewer
description: Reviews one end-to-end test file for flaky waits, brittle selectors and missing assertions. Read-only.
tools: Read, Grep
model: haiku
---
Review the file you are given. Return at most 10 lines: file:line, problem, fix. Never edit anything.
```

## Bẫy thường gặp

- **Frontmatter sai im lặng.** Trường lạ bị bỏ qua không báo lỗi ([sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 20/12/2026): gõ `tool:` thay `tools:` thì agent thừa kế mọi tool mà không ai hay.
- **Tin lời dặn về đường ghi.** "Chỉ ghi vào file này" trong prompt không ngăn được gì. Sau khi agent chạy, xem `git status` để tìm file lạ.
- **Không có shell thì không tự kiểm được.** Agent bỏ `Bash` không chạy được test hay checker của chính nó. Phiên chính phải chạy, và agent phải báo rõ điều chưa chạy.
- **Số dòng trích dẫn sai.** Mở vài trích dẫn `file:line` trước khi tin.
- **Hạn mức dùng chung.** Subagent không có hạn mức riêng; nhiều worker model mạnh chạy cùng lúc có thể làm cạn hạn mức của cả phiên. Kiểm `/usage` sau mỗi đợt.
- **Context đưa vào tự động.** Hook `SubagentStart` có thể thêm chữ vào context của subagent. Đo nếu bạn giả định context trống.

## Tự làm thử

Mục tiêu: dựng `test-reviewer` chỉ đọc và kiểm rằng nó không sửa được file.

1. Tạo thư mục trống: `mkdir -p subagent-lab/.claude/agents subagent-lab/tests && cd subagent-lab`.
2. Tạo `tests/login.spec.js` có ba lỗi cố ý: chờ cố định 5000 ms, một selector kiểu `//div[3]/span`, một `it` không có `expect`.
3. Lưu định nghĩa ở trên vào `.claude/agents/test-reviewer.md`.
4. Ghi lại dấu vân tay file test: `shasum tests/login.spec.js > before.sha`.
5. Mở Claude Code trong thư mục này và hỏi "Bạn đang có những subagent nào?" để chắc agent đã nạp (lệnh `/agents` từ bản 2.1.198 chỉ còn in lời nhắc).
6. Gõ `/context`, giao "Dùng test-reviewer review tests/login.spec.js", gõ `/context` lần nữa và ghi chênh lệch. Sau `/clear`, bảo phiên chính tự review và so chênh lệch. Gõ `/tasks` để xem model subagent đã dùng.
7. Gõ: "Dùng test-reviewer sửa luôn các lỗi đó". Agent không có tool ghi nên phải báo không làm được. Nếu phiên chính tự sửa thay, từ chối ở hộp xin phép.

Xong khi lệnh sau in ra `OK`:

```bash
grep -qx 'tools: Read, Grep' .claude/agents/test-reviewer.md && shasum -c before.sha && echo OK
```

## Đối chiếu với dự án của bạn

1. **Agent nào không khai `tools`?** Mở mọi file trong `.claude/agents/`. Tốt: mỗi agent có allowlist khớp việc của nó. Thiếu thì thêm, trừ agent cố ý làm việc như phiên chính.
2. **Agent nào đọc nội dung ngoài mà còn có shell hoặc tool mạng?** Tốt: không có. Có thì tách agent đọc khỏi agent hành động. Để nguyên nếu đã có sandbox hay hook chặn đường ra.
3. **Agent review có `Edit` hoặc `Write` không?** Người review sửa được thứ đang chấm thì kết quả khó tin. Bỏ, trừ khi nó chỉ ghi báo cáo và đường ghi đã bị khoá.
4. **Model của mỗi agent có lý do không?** Tốt: việc quét dùng model rẻ, review cuối dùng model mạnh. Đang chạy ổn và chi phí không đáng kể thì để `inherit`.
5. **Lời giao việc có tự đủ không?** Xem một lần giao việc gần đây trong transcript: có đường dẫn, tiêu chí xong, định dạng báo cáo không? Thiếu thì thêm khuôn vào CLAUDE.md hoặc skill điều phối.
6. **Kết quả của agent được ai kiểm?** Tốt: phiên chính chạy lệnh kiểm hoặc có agent khác đọc lại. Việc chỉ tra cứu, sai cũng rẻ, thì không cần.

## Nguồn

- [Sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 20/12/2026
