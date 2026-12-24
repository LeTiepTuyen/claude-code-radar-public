---
id: "B7-L3"
title: "Bộ nhớ dài hạn và phiên"
module: "B7"
level: 6
minutes: 40
last_verified: "2026-12-22"
features: ["auto memory", "session resume", "session branch", "checkpointing", "SessionStart hook"]
topics: [memory-and-state, hooks, context-and-tokens]
summary: "Chọn đúng nơi cất từng mẩu thông tin và dùng resume, branch, rewind mà biết rõ mỗi lệnh giữ gì, bỏ gì."
---

# B7-L3 · Bộ nhớ dài hạn và phiên

## Tóm tắt

- **Auto memory** (bộ nhớ Claude tự ghi) nằm trên máy, ngoài git, và là context chứ không phải cấu hình được cưỡng chế.
- **Resume** (mở lại phiên) khôi phục hội thoại nhưng không khôi phục tiến trình Bash nền.
- **Branch** (rẽ nhánh hội thoại) chỉ tách hội thoại, không tách file.
- Resume sau khi cache hết **TTL** (thời gian sống) phải xử lý lại toàn bộ lịch sử.
- Điều không được phép sai thuộc về hook hoặc permission, không thuộc về bộ nhớ.

## Khi nào nên dùng

Một đợt ổn định test hay refactor thường kéo nhiều ngày. Code đã có git, thứ dễ mất là phần ngoài code: cách nào đã thử và hỏng, môi trường nào hay lỗi, team quy ước gì. Chọn sai kho thì hoặc agent lặp lại lỗi cũ, hoặc nó tin một "sự thật" đã hết hạn.

Đáng nghĩ kỹ khi việc qua nhiều phiên, nhiều người hoặc nhiều worktree. Với việc một lần, không cần nhớ gì ngoài commit.

## Cơ chế

### Auto memory

Claude tự ghi bốn loại ghi chú: `user`, `feedback`, `project`, `reference`. Theo tài liệu, nó bỏ qua thứ suy ra được từ codebase (kiến trúc, đường dẫn, cách sửa bug) và thứ CLAUDE.md đã nói; nó không ghi ở mọi phiên ([memory](https://code.claude.com/docs/en/memory), kiểm 22/12/2026).

| Đặc tính | Giá trị ([memory](https://code.claude.com/docs/en/memory), kiểm 22/12/2026) |
|---|---|
| Vị trí | `~/.claude/projects/<project>/memory/`, `<project>` suy từ git repo nên mọi worktree dùng chung |
| Cấu trúc | `MEMORY.md` là chỉ mục, mỗi ký ức một file chủ đề |
| Nạp đầu phiên | 200 dòng hoặc 25KB đầu của `MEMORY.md`, cái nào chạm trước; file chủ đề chỉ đọc khi cần |
| Mặc định | Bật ở phiên local; tắt bằng `/memory`, `autoMemoryEnabled: false` hoặc `CLAUDE_CODE_DISABLE_AUTO_MEMORY=1` |
| Vòng đời | Không bị dọn cùng transcript; còn đến khi bạn hoặc Claude sửa, xoá |

App desktop và CLI mặc định dùng chung các ghi chú này khi làm cùng một repo ([desktop](https://code.claude.com/docs/en/desktop), kiểm 22/12/2026). **Subagent** (agent phụ) có kho riêng nếu khai `memory:` trong frontmatter: `project` ghi vào `.claude/agent-memory/` của repo (commit được), `user` ghi vào `~/.claude/agent-memory/` và đi theo mọi project ([claude-directory](https://code.claude.com/docs/en/claude-directory), kiểm 22/12/2026).

### Phiên: resume, branch, rewind

**Transcript** (nhật ký đầy đủ của phiên) nằm ở `~/.claude/projects/<project>/<session-id>.jsonl`, định dạng nội bộ, đổi giữa các phiên bản ([sessions](https://code.claude.com/docs/en/sessions), kiểm 22/12/2026). Mặc định giữ 30 ngày (`cleanupPeriodDays`); riêng phiên bạn mở hoặc tiếp tục gần nhất trong Desktop được giữ không giới hạn tuổi trừ khi đặt `desktopSessionCleanupPeriodDays`. File không mã hoá: mọi thứ tool in ra, kể cả bí mật, nằm ở đó ([claude-directory](https://code.claude.com/docs/en/claude-directory), kiểm 22/12/2026).

| Thao tác | Lệnh | Điều cần nhớ |
|---|---|---|
| Mở lại | `claude --continue`, `claude --resume`, `/resume` | Khôi phục hội thoại (kể cả bản tóm tắt compact) và goal đang chạy; tiến trình Bash nền không quay lại; `--mcp-config`, `--add-dir`, `--settings` phải truyền lại |
| Rẽ nhánh | `/branch ten`, hoặc `claude --continue --fork-session` | Bản gốc giữ nguyên. `/branch` giữ quyền "Allow for this session", `--fork-session` thì không |
| Lùi lại | `/rewind`, hoặc Esc hai lần | Khôi phục code, hội thoại, hoặc cả hai; thay đổi do Bash trên file Claude chưa từng sửa không được theo dõi |

Nguồn: [sessions](https://code.claude.com/docs/en/sessions) và [checkpointing](https://code.claude.com/docs/en/checkpointing), kiểm 22/12/2026. Permission mode được khôi phục khi resume bằng `--continue` hoặc theo ID, tên từ terminal (không khôi phục `bypassPermissions`); qua `/resume` trong phiên thì thường giữ mode hiện tại.

Trong Desktop: bấm phiên ở sidebar để mở lại; `/resume` liệt kê phiên bắt đầu từ CLI và tiếp tục đúng phiên đó; `Cmd+;` hoặc `/btw` mở **side chat**, đọc được mạch chính nhưng câu trả lời không tự vào mạch chính ([desktop](https://code.claude.com/docs/en/desktop), kiểm 22/12/2026). Hành vi của `/branch` và `/rewind` trong Desktop: chưa kiểm chứng.

### Giá của việc mở lại

Resume chỉ đọc được cache cho phần prefix không đổi và còn trong TTL. Với gói subscription trong hạn mức, hội thoại chính có TTL một giờ; vượt sang usage credits hoặc dùng API key thì năm phút ([prompt-caching](https://code.claude.com/docs/en/prompt-caching), kiểm 22/12/2026). Claude Code có thể hiện hộp thoại "Resume this conversation?" kèm ước lượng phần hạn mức 5 giờ mà riêng hội thoại cũ sẽ tốn ([sessions](https://code.claude.com/docs/en/sessions), kiểm 22/12/2026).

## Kỹ thuật

**1. Chọn kho bằng ba câu hỏi:** sai thì hậu quả gì, suy ra được từ code không, ai cần đọc.

```mermaid
flowchart TD
    Q{"Sai một lần có gây hại không"}
    Q -->|"Có"| E["Hook hoặc permission rule"]
    Q -->|"Không"| R{"Suy ra được từ code hay git không"}
    R -->|"Được"| N["Không cần nhớ"]
    R -->|"Không"| T{"Cả team cần không"}
    T -->|"Luôn luôn"| C["CLAUDE.md hoặc rules"]
    T -->|"Theo từng việc"| P["Plan, ghi chép trong repo"]
    T -->|"Chỉ mình tôi"| M["Auto memory"]
```

Nếu một điều nằm ở cả repo và memory, bản trong repo là bản có thẩm quyền. Thiết kế file trạng thái xem [B7-L2](B7-L2-kho-trang-thai-ben-cho-viec-dai.md).

**2. Đặt tên phiên ngay** (`/rename flaky-login`, hoặc bấm tiêu đề trong Desktop).

**3. Đổi việc thì mở phiên mới.** Resume khi cần chính lịch sử đó; chỉ cần kết luận thì ghi kết luận ra file rồi bắt đầu sạch.

**4. Trước khi nghỉ dài, ghi handoff khi cache còn ấm.** Để hôm sau mới nhờ tóm tắt thì phải trả giá đọc lại toàn bộ.

**5. Thử hướng rủi ro bằng branch, bỏ hướng sai bằng `/rewind`.** Rewind cắt về prefix đã cache ([prompt-caching](https://code.claude.com/docs/en/prompt-caching), kiểm 22/12/2026). Hai nhánh vẫn sửa cùng working tree.

**6. Dọn `/memory` định kỳ.** Giữ `MEMORY.md` mỗi mục một dòng; điều đã thành luật của team thì chuyển vào repo rồi xoá khỏi memory. Ghi kèm ngày cho sự thật dễ đổi.

**7. Ghi lại phiên bắt đầu kiểu gì** để biết hook `SessionStart` của bạn thực sự thấy `source` nào. Đặt trong `.claude/settings.json`:

```json
{
  "hooks": {
    "SessionStart": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "f=\"$CLAUDE_PROJECT_DIR/source.log\"; cat >> \"$f\"; echo >> \"$f\""
          }
        ]
      }
    ]
  }
}
```

Bỏ trống matcher để hook chạy với mọi `source`. Hook không in gì ra stdout nên không thêm token vào context.

## Bẫy thường gặp

- **Hook liệt kê cứng các `source`.** Tài liệu có cả `fork` cho `--fork-session`, `/fork`, `/branch` và khi đưa phiên xuống nền ([hooks](https://code.claude.com/docs/en/hooks), kiểm 22/12/2026). Luôn có nhánh mặc định.
- **Tự đoán tên thư mục project.** Claude Code thay mọi ký tự không phải chữ hay số khi đặt tên ([sessions](https://code.claude.com/docs/en/sessions), kiểm 22/12/2026); script chỉ thay dấu `/` sẽ lệch với tên có `_`, `.` hay dấu cách.
- **Resume cùng một phiên ở hai terminal.** Cả hai ghi vào một transcript và lần mở sau có thể thiếu tin nhắn; thêm `--fork-session` ([sessions](https://code.claude.com/docs/en/sessions), kiểm 22/12/2026).
- **Coi memory là luật.** Nó không được cưỡng chế ([memory](https://code.claude.com/docs/en/memory), kiểm 22/12/2026) và không ai review.
- **Memory `user` của subagent mang chi tiết sang project khác.** Chọn `project` hoặc `user` có chủ đích.
- **Phiên lớn resume qua đêm.** Quá TTL nên dựng cache lại; một file vài dòng ghi bước tiếp theo thường đủ để mở phiên mới.

## Tự làm thử

1. Tạo thư mục trống tên `memory-lab`, chạy `git init`, tạo `.claude/settings.json` như trên.
2. Mở Claude Code tại đây, tin cậy workspace, gửi: "Nhớ cho project này: test chạy trên database giả, không dùng database thật".
3. Gõ `/memory`, mở thư mục auto memory, xác nhận có `MEMORY.md` và một file chủ đề. Nếu không thấy, yêu cầu "save that to auto memory".
4. Trò chuyện thêm vài lượt, chạy `/compact`.
5. Nếu dùng CLI, chạy `claude --continue --fork-session` trong thư mục đó.
6. Mở một phiên mới và hỏi: "Test của project này chạy trên database nào?".
7. Xem `grep -oE '"source": *"[a-z]+"' source.log | sort | uniq -c`, rồi xoá ký ức thử qua `/memory`.

Xong khi lệnh sau in ra `OK` (chạy trước khi xoá ký ức):

```bash
grep -qE '"source": *"startup"' source.log && grep -qE '"source": *"compact"' source.log && grep -rqi database ~/.claude/projects/*memory-lab*/memory/ && echo OK
```

## Đối chiếu với dự án của bạn

1. **Quy ước của team nằm ở đâu?** Mở CLAUDE.md, rules, rồi `/memory`. Tốt: quy ước chung ở repo. Chỉ có trong memory thì chuyển. Sở thích cá nhân thì để nguyên.
2. **Có điều "không được phép sai" nào chỉ dựa vào lời dặn không?** Ví dụ không chạm database production. Thiếu hook hoặc permission thì thêm.
3. **Việc nhiều ngày có điểm làm tiếp trong file không?** Tốt: đã thử gì, kết quả, bước kế. Thiếu thì thêm; việc ngắn thì bỏ qua.
4. **`MEMORY.md` có vượt 200 dòng hoặc 25KB không?** Đếm bằng `wc -lc`; vượt thì tách sang file chủ đề.
5. **Ký ức nào đã hết hạn?** Đọc các sự thật về phiên bản, môi trường; đối chiếu với repo.
6. **Subagent khai `memory:` gì?** Mở `.claude/agents/`. `user` cho agent đọc dữ liệu khách hàng nên đổi.
7. **Transcript có chứa bí mật không?** Nếu tool in token hay dữ liệu thật, sửa ở nguồn và cân nhắc rút ngắn thời hạn dọn.

## Nguồn

Kiểm 22/12/2026:

- [Memory](https://code.claude.com/docs/en/memory)
- [Sessions](https://code.claude.com/docs/en/sessions)
- [Checkpointing](https://code.claude.com/docs/en/checkpointing)
- [Claude directory](https://code.claude.com/docs/en/claude-directory)
- [Prompt caching](https://code.claude.com/docs/en/prompt-caching)
- [Desktop](https://code.claude.com/docs/en/desktop)
- [Hooks](https://code.claude.com/docs/en/hooks)
