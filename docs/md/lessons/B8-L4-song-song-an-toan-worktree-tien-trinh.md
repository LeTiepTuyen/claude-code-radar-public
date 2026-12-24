---
id: "B8-L4"
title: "Song song an toàn: worktree và quản lý tiến trình"
module: "B8"
level: 7
minutes: 45
last_verified: "2026-12-22"
features: ["git worktrees", "subagent isolation", "background tasks", "preview servers"]
topics: ["headless-and-ci", "subagents-and-orchestration"]
summary: "Chạy nhiều phiên trên nhiều worktree mà không đụng file hay cổng, dọn worktree không mất dữ liệu và dừng đúng tiến trình mồ côi."
---

# B8-L4 · Song song an toàn: worktree và quản lý tiến trình

## Tóm tắt

- **Worktree** (thư mục làm việc phụ, có nhánh riêng, chung một repo) cô lập file, không cô lập cổng, thiết bị, CPU, quota hay luật cho phép.
- Worktree mới không có file bị Git ignore, ví dụ file biến môi trường; khi dọn, file bị ignore mất theo.
- Base branch mặc định tách từ nhánh mặc định trên remote, không phải `HEAD` local.
- Cấp cổng cố định theo slot; cổng bận thì tìm chủ cũ, đừng nhảy sang số khác.
- Kiểm thư mục của một tiến trình trước khi `kill` nó.

## Khi nào nên dùng

Dùng khi có hai việc độc lập trở lên và bạn không muốn chúng sửa chung một thư mục: một phiên sửa bug trong khi phiên khác viết tính năng, hoặc nhiều subagent cùng sửa file.

Không đáng khi các việc đụng cùng lockfile hay artifact: worktree chỉ hoãn xung đột tới lúc merge, nên xếp tuần tự. Cũng không đáng khi cài lại dependency cho mỗi worktree tốn hơn thời gian tiết kiệm. Việc nhẹ như đọc code chạy song song thoải mái; build và test end-to-end thì nên lần lượt.

## Cơ chế

### Ba đường tạo worktree

| Đường | Cách bật | Vị trí, nhánh |
|---|---|---|
| CLI | `claude --worktree <tên>` (`-w`) | `.claude/worktrees/<tên>/`, nhánh `worktree-<tên>` |
| Desktop | Bật **Worktree** trước khi tạo phiên; mặc định tắt | `<project-root>/.claude/worktrees/`, đổi được trong Settings |
| Subagent | `isolation: worktree` trong frontmatter | Claude tạo và khoá trong lúc chạy |

Nguồn: [worktrees](https://code.claude.com/docs/en/worktrees) và [desktop](https://code.claude.com/docs/en/desktop) (kiểm 22/12/2026).

Theo [worktrees](https://code.claude.com/docs/en/worktrees) (kiểm 22/12/2026):

- **Base branch** mặc định `"fresh"`: tách từ nhánh mặc định **trên remote**. Đặt `worktree.baseRef: "head"` để tách từ `HEAD` local.
- Worktree là checkout mới, nên file bị ignore không có. File `.worktreeinclude` (cú pháp `.gitignore`) sao chép những file vừa khớp mẫu vừa bị Git ignore.
- Khi thoát phiên tương tác, Claude kiểm thay đổi, file untracked và commit mới. **File bị ignore không tính**, nên mất theo worktree.
- Lượt `-p` không tự dọn worktree. Gỡ tay bằng `git worktree remove` (đôi khi phải `git worktree unlock` trước).
- Worktree của subagent và phiên nền bị quét khi quá `cleanupPeriodDays`, trừ khi còn thay đổi hoặc commit chưa push.
- Claude hỏi duyệt khi `EnterWorktree` ra ngoài `.claude/worktrees/`, và đợt quét tự động bỏ qua worktree bạn tạo bằng `git worktree add` ở ngoài.

Desktop có luật lưu trữ riêng: nếu còn thay đổi chưa commit, worktree thường được giữ, rồi phiên local bị xoá cùng nhánh khoảng 30 ngày sau khi archive hoặc lần mở cuối; vài trường hợp xoá sớm hơn, đọc đúng đoạn đó trước khi archive ([desktop](https://code.claude.com/docs/en/desktop), kiểm 22/12/2026).

### Cô lập tới đâu

```mermaid
flowchart TD
  R["Repo của bạn"] --> A["Worktree A"]
  R --> B["Worktree B"]
  A --> I["Riêng: file, nhánh, file bị ignore sinh ra khi chạy"]
  B --> I
  A --> S["Chung: thư mục .git, luật cho phép đã nhớ, cổng, thiết bị, CPU, đĩa, quota"]
  B --> S
```

Theo [worktrees](https://code.claude.com/docs/en/worktrees) (kiểm 22/12/2026):

- Chọn "Yes, and don't ask again" trong worktree thì luật được lưu về checkout chính và áp cho mọi worktree (trên macOS).
- Trong phiên đã cô lập, Claude chặn Edit/Write vào checkout chính và lệnh Bash chạy ở đó. Script hay `cp` vẫn có thể ghi sang. Đây là rào chống nhầm, không phải **sandbox**.
- Phiên worktree từ Desktop đọc settings, hook, skill, agent từ **checkout chính**, còn `CLAUDE.md` và rules từ worktree. Hook muốn biết nơi Claude đang làm phải đọc `cwd` trong input. Hệ quả: sửa hook trong worktree thì phiên đó chưa chạy bản mới.

### Tiến trình nền

Theo [interactive mode](https://code.claude.com/docs/en/interactive-mode#how-backgrounding-works) (kiểm 22/12/2026):

- Lệnh chạy nền có task ID, ghi output ra file, và **bị dọn khi Claude Code thoát**. Đưa cả phiên xuống nền thì chúng chạy tiếp.
- Lệnh nền do subagent chạy foreground khởi động sẽ dừng khi subagent kết thúc. Đừng giao subagent kiểu đó bật server cho bước sau dùng.
- Output quá 5GB thì bị dừng. Trên macOS, khi hệ điều hành báo bộ nhớ nguy cấp và phiên rảnh ít nhất 30 phút, Claude Code dừng lệnh nền.
- Ở lượt không người trông như `-p` ([B8-L1](B8-L1-headless-claude-p-va-json.md)), lệnh nền có giới hạn thời gian. Phiên local thì không.

Desktop có pane **Background tasks** để xem output và bấm dừng. Preview server cấu hình ở `launch.json`: `autoPort: false` nghĩa là cổng bận thì báo lỗi; để trống thì trong phần lớn trường hợp server nhận cổng trống kế tiếp (bản trước v2.37337.0 thì Claude hỏi trước) ([desktop](https://code.claude.com/docs/en/desktop), kiểm 22/12/2026).

## Kỹ thuật

**1. Cấp cổng theo slot.** Slot 1 dùng 4801, slot 2 dùng 4802; nhìn cổng là biết chủ. Thiết bị, database test và thư mục report cũng chia theo slot. Đoạn sau từ chối khi cổng bận:

```bash
#!/bin/sh
# scripts/run-slot.sh <slot>
set -eu
PORT=$((4800 + $1))
if lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >&2; then
  echo "port $PORT busy, stop the owner first" >&2
  exit 1
fi
mkdir -p logs
echo $$ > logs/server.pid
exec node -e "require('http').createServer((q,r)=>r.end('ok')).listen($PORT,'127.0.0.1')"
```

**2. Kiểm chủ trước khi dừng.** `lsof -nP -iTCP:4801 -sTCP:LISTEN` cho PID, `lsof -a -p <PID> -d cwd` cho thư mục của nó (trên Windows dùng `netstat -ano` và Task Manager). Không thuộc worktree của bạn thì để yên, và đừng `pkill` theo mẫu rộng. `kill <PID>` trước, `kill -9` chỉ khi nó lờ đi.

**3. Để server tự ghi PID vào thư mục worktree,** như script trên. Nhờ đó biết phải dừng tiến trình nào **trước** khi gỡ worktree.

**4. Cứu artifact trước khi gỡ.** Chạy `git status --ignored --short` trong worktree, chép report và log cần giữ ra ngoài.

**5. Việc phải sống lâu hơn phiên thì đừng để làm tiến trình nền;** dùng cơ chế theo lịch ([B8-L2](B8-L2-chay-theo-lich-va-muc-tieu.md)).

**6. Đặt tên worktree theo việc** (`fix-login-redirect`), để `git worktree list` tự kể ai đang làm gì, và giao file riêng cho mỗi phiên ([B6-L2](B6-L2-giao-thuc-dieu-phoi.md)).

**7. Để log server ra file** rồi `grep` đúng lỗi, thay vì bắt agent đọc cả log.

## Bẫy thường gặp

- **Kiểm tra đỏ chỉ trong worktree.** Thường vì thiếu file bị ignore mà test cần. Dùng `.worktreeinclude` cho đúng file cần, hoặc một script cài đặt cho worktree mới. Mỗi bản chép file bí mật là thêm một nơi phải giữ.
- **Phiên mới thiếu commit gần nhất.** Repo ít push thì remote cũ hơn local; đặt `worktree.baseRef: "head"`.
- **Report mất im lặng** vì nằm trong thư mục bị ignore.
- **Gõ `--force` theo thói quen.** Đọc danh sách file trước; đây là một dạng **approval fatigue** (duyệt nhiều quá nên gật bừa).
- **Server lệch cổng.** Script ghim cứng cổng mà `launch.json` không đặt `autoPort: false` thì preview có thể được gán cổng khác mà script không đọc. Suy ra từ tài liệu, chưa chạy thử.
- **Tiến trình mất theo phiên.** Lệnh nền bị dọn khi Claude Code thoát, nên đừng giao cho nó việc phải chạy tiếp sau đó.

## Tự làm thử

Server Node giả thay cho server thật. Cần Git, Node.js và `lsof` (có sẵn trên macOS), cổng 4801 và 4802 đang trống.

1. Trong thư mục trống: `git init -q && mkdir scripts && printf '.claude/worktrees/\nlogs/\n' > .gitignore`
2. Lưu đoạn ở mục Kỹ thuật vào `scripts/run-slot.sh`, rồi commit: `git add . && git commit -qm "slot runner"`
3. Tạo hai worktree:

```bash
git worktree add .claude/worktrees/s1 -b s1
git worktree add .claude/worktrees/s2 -b s2
```

4. Chạy mỗi server ở nền (hoặc mở từng worktree trong Claude Code và bảo Claude chạy nền):

```bash
(cd .claude/worktrees/s1 && sh scripts/run-slot.sh 1) &
(cd .claude/worktrees/s2 && sh scripts/run-slot.sh 2) &
sleep 1
```

5. Kiểm chủ, rồi thử chạy trùng slot; lần này phải bị từ chối:

```bash
lsof -a -p "$(cat .claude/worktrees/s1/logs/server.pid)" -d cwd
(cd .claude/worktrees/s1 && sh scripts/run-slot.sh 2)
```

6. Xem file bị ignore sẽ mất: `git -C .claude/worktrees/s1 status --ignored --short`
7. Dừng rồi dọn:

```bash
kill "$(cat .claude/worktrees/s1/logs/server.pid)" "$(cat .claude/worktrees/s2/logs/server.pid)"
git worktree remove .claude/worktrees/s1
git worktree remove .claude/worktrees/s2
git branch -d s1 s2
```

Xong khi lệnh sau in ra `OK`:

```bash
[ "$(git worktree list | wc -l)" -eq 1 ] && ! lsof -nP -iTCP:4801 -iTCP:4802 -sTCP:LISTEN && echo OK
```

## Đối chiếu với dự án của bạn

1. **Việc song song đang được cô lập không?** Xem `git worktree list`, frontmatter `isolation` của agent. Tốt: mỗi job ghi file có worktree riêng. Chỉ có một người làm tuần tự thì để nguyên.
2. **Base có đúng không?** Mở `worktree.baseRef` trong settings và so local với remote. Push thường xuyên thì `"fresh"` là ổn.
3. **Worktree mới chạy được test không?** Tạo thử một cái. Thiếu file thì thêm `.worktreeinclude` hoặc script cài đặt.
4. **Cổng và thiết bị có chia theo slot không?** Tìm số cổng cứng trong config, `launch.json`, script test. Thiếu thì đọc từ biến môi trường. Dự án không chạy server thì bỏ qua.
5. **Tiến trình mồ côi có bị phát hiện không?** Chạy `lsof -nP -iTCP -sTCP:LISTEN`. Tốt: cổng bận thì script báo lỗi kèm PID.
6. **Có quy tắc dọn worktree không?** Đọc `CLAUDE.md`, rules, script. Tốt: dừng tiến trình, cứu artifact, rồi mới gỡ.
7. **Luật cho phép đã nhớ có quá rộng không?** Xem settings ở checkout chính; trên macOS chúng lan sang mọi worktree.

## Nguồn

- [Run parallel sessions with worktrees](https://code.claude.com/docs/en/worktrees), kiểm 22/12/2026
- [Claude Code Desktop](https://code.claude.com/docs/en/desktop), kiểm 22/12/2026
- [Interactive mode, Background Bash commands](https://code.claude.com/docs/en/interactive-mode#how-backgrounding-works), kiểm 22/12/2026
