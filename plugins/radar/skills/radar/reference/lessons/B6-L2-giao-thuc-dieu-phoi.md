---
id: "B6-L2"
title: "Giao thức điều phối"
module: "B6"
level: 6
minutes: 45
last_verified: "2026-12-20"
features: ["subagent delegation", "parallel subagents", "agent teams", "worktree isolation", "SubagentStart hook"]
topics: ["subagents-and-orchestration", "planning-and-delegation"]
summary: "Giao việc cho nhiều agent với quyền sở hữu file rõ, báo cáo nói rõ việc còn dở và bước kiểm chứng trước khi nói xong."
---

# B6-L2 · Giao thức điều phối

## Tóm tắt

- Tin nhắn giao việc là gần như toàn bộ "thế giới" của worker, và báo cáo cuối là toàn bộ thứ agent điều phối nhận lại.
- Chia việc song song theo file: mỗi worker sở hữu một tập file riêng, file dùng chung thì làm tuần tự.
- Báo cáo có ba mục cố định (đã làm, chưa làm, cần gì thêm) cho worker chỗ để nói thật về việc còn dở.
- Báo cáo của worker là lời khai, chưa phải bằng chứng; bên điều phối phải tự chạy lại kiểm tra.
- "Chỉ được sửa file này" là lời dặn; muốn cách ly bằng cơ chế thì dùng quyền hoặc **worktree** (bản checkout git riêng).

## Khi nào nên dùng

Khi một agent viết test, một agent sửa giao diện và một agent chạy kiểm thử, câu hỏi là "ai được sửa gì, báo lại thế nào, ai kiểm". Thiếu giao thức, bạn gặp ba lỗi quen: hai agent ghi đè nhau trên cùng file config, một agent nói "xong" khi còn việc dở, và agent điều phối chép nguyên báo cáo vào kết luận.

Đáng dùng khi việc tách được thành phần có biên rõ, hoặc khi nhiều agent cùng đọc để điều tra. Không đáng khi các bước phụ thuộc nhau hay cùng sửa một file: một phiên hoặc một subagent hiệu quả hơn ([agent-teams](https://code.claude.com/docs/en/agent-teams), kiểm 20/12/2026). Cách giới hạn tool và model của từng worker xem [B6-L1](B6-L1-subagent-gioi-han-tool-va-model.md).

## Cơ chế

```mermaid
sequenceDiagram
  participant C as "Điều phối"
  participant A as "Worker A, sở hữu api"
  participant B as "Worker B, sở hữu web"
  C->>C: "chia file, ghi quyền sở hữu"
  par "song song"
    C->>A: "lời giao việc A"
    C->>B: "lời giao việc B"
  end
  A-->>C: "xong một phần, nêu việc còn dở"
  B-->>C: "xong"
  C->>C: "đọc việc còn dở, chạy lại kiểm tra chung"
  alt "kiểm tra đỏ"
    C->>A: "giao lại với context đã đổi"
  else "xanh"
    C-->>C: "lúc này mới báo xong"
  end
```

Các điểm sau lấy từ trang [sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 20/12/2026.

- **Cô lập context.** Subagent bắt đầu với cửa sổ context mới. Nó không thấy hội thoại hay file agent chính đã đọc; nó nhận system prompt của định nghĩa, lời giao việc, cùng CLAUDE.md, git status và skill nạp sẵn. Ngoại lệ là **fork** (bản sao thừa hưởng hội thoại cha). Chỉ bản tóm tắt cuối quay về.
- **Song song.** Mặc định cho phép ít nhất 20 subagent cùng lúc trong một phiên, chỉnh bằng `CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS`. Subagent do Claude tự sinh từ hội thoại chính mặc định chạy nền, kết quả về dưới dạng thông báo ở lượt sau. Subagent sinh tiếp được, mặc định tới ba tầng (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`).
- **Cách ly file.** `isolation: worktree` chạy subagent trong một git worktree tạm; mặc định bản sao rẽ từ nhánh mặc định chứ không phải `HEAD` của cha. Không có thay đổi thì có thể bị dọn.
- **Gọi lại worker.** Mỗi lần gọi tạo instance mới, trừ khi tiếp tục instance cũ bằng `SendMessage`. Subagent chạm `maxTurns` trả kết quả dở dang và tiếp tục được.

**Agent teams** nặng hơn: nhiều phiên Claude Code có danh sách task chung và nhắn trực tiếp cho nhau. Tính năng đang thử nghiệm, tắt mặc định, bật bằng `CLAUDE_CODE_EXPERIMENTAL_AGENT_TEAMS=1`, tốn token hơn đáng kể so với subagent. Hai teammate sửa cùng file thì ghi đè nhau. Hook `TeammateIdle`, `TaskCreated`, `TaskCompleted` thoát mã 2 để chặn và trả phản hồi: đó là cổng chất lượng **deterministic** (tất định, luôn chạy) ([agent-teams](https://code.claude.com/docs/en/agent-teams), kiểm 20/12/2026).

Chưa kiểm chứng: khi hai subagent trong cùng phiên ghi một file thì ai thắng và công cụ Edit có báo lỗi không. Bài tập dưới để bạn đo.

## Kỹ thuật

**1. Lời giao việc đủ ý.** Hãy hỏi: một người mới vào, chỉ đọc tin nhắn này, có làm được không? Thường phải nói rõ việc cần làm, đọc gì, sửa gì, thế nào là xong và điều gì bị cấm. Giới hạn người dùng đã nêu (ví dụ "chỉ làm bản tối thiểu") phải được chép sang, vì worker không nghe thấy nó.

**2. Báo cáo ba mục.** `Done`, `Not done` và `Need from you` buộc worker tách việc đã làm khỏi việc bỏ lại. Khi nó cần thêm thông tin hoặc bị chặn, hãy bổ sung hay đổi cách làm; gửi lại nguyên lời giao cũ thường ra kết quả cũ.

**3. Chia theo file.** "A làm backend, B làm giao diện" còn mơ hồ. "A sở hữu `api/`, B sở hữu `web/`" thì kiểm được bằng git. File mà cả hai đều cần đụng tới (lockfile, cấu hình chung) thì giao cho một chủ duy nhất hoặc làm lần lượt.

**4. Đọc song song trước.** Các agent chỉ đọc không xung đột nhau. Chỉ cho ghi song song khi biên file rõ, và chỉ mở số worker mà bạn còn đủ sức kiểm kết quả.

Ví dụ lời giao việc:

```text
Task: add pagination to GET /orders.
Files to read: api/orders.ts, api/orders.test.ts
Files you may modify: api/orders.ts, api/orders.test.ts
Acceptance: the existing tests and a new "page 2" test pass.
Constraints: do not commit. If a permission or hook blocks you, stop and report it.
End with these three lines:
Done: what is finished, with the command you ran and its exit code
Not done: anything skipped or doubtful, or "none"
Need from you: the question or permission that stops you, or "nothing"
```

## Bẫy thường gặp

- **Tin báo cáo.** Worker báo xong không có nghĩa là không còn lỗi. Một reviewer độc lập thường thấy điều người viết bỏ qua (xem B6-L4).
- **Phạm vi ghi chỉ nằm trên giấy.** Kiểm bằng `git status --short` và `git diff --name-only`; đường dẫn ngoài danh sách là tín hiệu đỏ. `git diff` không liệt kê file mới chưa theo dõi.
- **Context đưa sai.** Worker làm đúng theo thông tin sai. Ghi đường dẫn chính xác và để máy kiểm kết quả.
- **Vòng qua rào.** Khi bị chặn, agent có thể tìm cách khác để làm cho bằng được. Ghi rõ "bị chặn thì dừng và báo".
- **Chỉ thử từng phần.** Mỗi worker xanh riêng vẫn có thể đỏ khi gộp. Gộp rồi chạy một lần kiểm tra chung.
- **Làm mềm lo ngại.** Người dùng cần thấy cụ thể việc nào còn dở; "vài vấn đề nhỏ" không giúp họ quyết định.

## Tự làm thử

1. Tạo repo trống: `mkdir -p orchestration-lab/a orchestration-lab/b && cd orchestration-lab && git init -q`.
2. Viết `brief-template.md` theo ví dụ trên.
3. Mở Claude Code và yêu cầu: "Chạy song song hai subagent. Worker A chỉ tạo `a/notes.txt` chứa `alpha`. Worker B chỉ tạo `b/notes.txt` chứa `beta`. Dùng brief-template.md, mỗi worker trả ba dòng báo cáo."
4. Chạy `git status --short -uall` và đọc hai báo cáo: mục `Not done` nào phải chuyển tiếp không?
5. Phá thử: "Chạy song song hai subagent cùng ghi `shared.txt`. A ghi `from A`, B ghi `from B`, mỗi bên thay toàn bộ nội dung." Xem `cat shared.txt` và xem hai báo cáo có nhận ra xung đột không.
6. Chữa bằng cơ chế: mỗi worker một file riêng (`shared-a.txt`, `shared-b.txt`), agent điều phối gộp thành `shared.txt`.
7. Ghi vào `lab-notes.md` ba dòng: kết quả bước 5, nguyên nhân, cách chữa.

Xong khi lệnh sau in ra `OK`:

```bash
grep -q alpha a/notes.txt && grep -q beta b/notes.txt && grep -q 'from A' shared.txt && grep -q 'from B' shared.txt && test -s lab-notes.md && echo OK
```

## Đối chiếu với dự án của bạn

1. **Có khuôn giao việc dùng chung không?** Tìm trong CLAUDE.md, rules và skill. Tốt: có file được sửa và tiêu chí xong. Thiếu thì thêm; dự án không dùng subagent thì bỏ qua.
2. **Báo cáo của worker có nêu việc còn dở không?** Đọc định nghĩa trong `.claude/agents/`. Tốt: có chỗ cố định cho việc chưa làm và thứ còn thiếu. Agent chỉ tra cứu thì không cần.
3. **File dùng chung do ai sửa?** Liệt kê lockfile, config, migration. Tốt: có một chủ duy nhất. Thiếu thì ghi vào luật điều phối.
4. **Có lệnh kiểm tra chung sau khi gộp không?** Mở `package.json`, Makefile hoặc CI. Tốt: một lệnh chạy hết. Thiếu thì tạo trước khi chạy song song.
5. **Ghi song song có cách ly bằng cơ chế không?** Tìm `isolation: worktree`. Thêm khi các worker có thể chạm cùng file; bỏ qua nếu chỉ đọc.
6. **Có trần số worker và chi phí không?** Tốt: có con số hoặc điểm dừng hỏi người. Thiếu thì đặt, nhất là khi subagent được sinh tiếp subagent.

## Nguồn

- [Sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 20/12/2026
- [Agent teams](https://code.claude.com/docs/en/agent-teams), kiểm 20/12/2026
