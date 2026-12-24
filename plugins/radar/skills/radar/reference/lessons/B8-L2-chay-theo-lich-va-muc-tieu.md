---
id: "B8-L2"
title: "Chạy theo lịch và theo mục tiêu"
module: "B8"
level: 7
minutes: 45
last_verified: "2026-12-22"
features: ["desktop scheduled tasks", "/loop", "cloud scheduled tasks", "/goal"]
topics: ["headless-and-ci", "planning-and-delegation", "permissions-and-safety"]
summary: "Chọn đúng kiểu chạy theo lịch hay theo mục tiêu và viết job không người trông chịu được chạy muộn, chạy bù và chạy lặp."
---

# B8-L2 · Chạy theo lịch và theo mục tiêu

## Tóm tắt

- Chọn cơ chế bằng câu hỏi: cái gì khởi động lượt kế tiếp, giờ trên đồng hồ hay việc chưa đạt đích.
- Task hẹn giờ trên Desktop chỉ chạy khi app mở và máy thức; khi lỡ nhiều lần, app chạy bù đúng một lượt.
- Job không người trông phải **idempotent** (chạy lại không gây hại) và tự kiểm khung giờ, vì nó có thể chạy muộn.
- Chốt viết trong prompt là lời dặn; chốt cần chắc chắn thì đặt trong script, deny rule hoặc hook.
- Nhãn "Succeeded" của cloud task chỉ nói phiên kết thúc êm, không nói việc đã xong.

## Khi nào nên dùng

Dùng khi một việc lặp lại theo nhịp và không cần bạn quyết định giữa chừng: phân loại lỗi của lượt test đêm qua, tóm tắt PR mới mỗi sáng, canh một lần deploy. Câu khó nằm ở **scheduler** (bộ hẹn giờ): máy ngủ, chạy bù muộn, chạy hai lần, không ai bấm duyệt.

Không đáng khi việc làm một lần, hoặc script thường là đủ.

## Cơ chế

```mermaid
flowchart TD
  A{"Lượt kế tiếp bắt đầu khi nào"} -->|"Lượt trước xong và chưa đạt đích"| G["/goal"]
  A -->|"Đến giờ"| B{"Cần file và tool trên máy bạn"}
  B -->|"Không, bản clone mới là đủ"| C["Cloud scheduled task"]
  B -->|"Có"| D{"Phải sống ngoài phiên đang mở"}
  D -->|"Có"| E["Desktop scheduled task"]
  D -->|"Không"| L["/loop"]
```

### Ba loại lịch

So sánh từ [scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks) và [desktop scheduled tasks](https://code.claude.com/docs/en/desktop-scheduled-tasks) (kiểm 22/12/2026):

| | Cloud | Desktop | `/loop` |
|---|---|---|---|
| Chạy ở | Hạ tầng Anthropic (mặc định) | Máy bạn | Máy bạn |
| Cần bật máy | Không | Có | Có |
| Cần phiên đang mở | Không | Không | Có |
| File local | Không, clone mới | Có | Có |
| Quyền | Auto mode mặc định | Chọn theo từng task | Theo phiên |
| Khoảng cách tối thiểu | 1 giờ | 1 phút nếu Claude đặt, 1 giờ trong form | 1 phút |

### Desktop scheduled task

Theo [desktop scheduled tasks](https://code.claude.com/docs/en/desktop-scheduled-tasks) (kiểm 22/12/2026):

- App kiểm lịch mỗi phút và mở **phiên mới** khi đến giờ. Mỗi task có độ trễ cố định vài phút để dàn tải.
- Task chỉ chạy khi app đang mở và máy đang thức. Bật **Keep computer awake** trong Settings chặn ngủ do không thao tác; gập máy vẫn ngủ.
- **Chạy bù:** khi app mở hoặc máy thức, app xét bảy ngày gần nhất và chạy đúng **một** lượt cho lần lỡ mới nhất.
- Mặc định chạy trên đúng trạng thái thư mục làm việc, **kể cả thay đổi chưa commit**. Bật **Worktree** trong form Edit để cô lập.
- Permission mode đặt theo task. Luật allow trong `~/.claude/settings.json` cũng áp cho phiên hẹn giờ. Lượt kẹt ở hộp hỏi quyền thì đứng chờ tới khi bạn mở phiên đó trả lời.
- Prompt nằm ở `~/.claude/scheduled-tasks/<tên>/SKILL.md`; lịch, thư mục và trạng thái bật không nằm trong file này.
- History ghi cả lượt bị bỏ qua và lý do (máy ngủ, lượt trước còn chạy).

Trang này không nêu trần thời gian hay chi phí cho một lượt, nên đừng giả định có sẵn.

### `/loop`

Theo [scheduled tasks](https://code.claude.com/docs/en/scheduled-tasks) (kiểm 22/12/2026):

- `/loop 5m <prompt>` chạy theo cron trong phiên. Bỏ khoảng thời gian thì Claude tự chọn độ chờ từ 1 phút đến 1 giờ. `/loop` trống chạy prompt bảo trì có sẵn hoặc `.claude/loop.md`.
- Một phiên giữ tối đa 50 task. Lượt chỉ bắn giữa các turn, không chạy bù từng lần lỡ.
- **Jitter** (độ lệch giờ cố ý): task lặp có thể trễ tới nửa khoảng cách giữa hai lần, tối đa 30 phút.
- Task lặp hết hạn sau 30 ngày (trước v2.1.330 là 7 ngày).
- Skill có `disable-model-invocation: true` không được thực thi khi lịch bắn; nó tới Claude như chữ thường.
- `CLAUDE_CODE_DISABLE_CRON=1` tắt toàn bộ.

Trang chính thức mô tả `/loop` chủ yếu trong bối cảnh CLI; hành vi trong Desktop app: chưa kiểm chứng.

### Cloud scheduled task (trước gọi là routine)

Theo [routines](https://code.claude.com/docs/en/routines) (kiểm 22/12/2026):

- Đang ở **research preview**. Kích bằng lịch, API hoặc sự kiện GitHub; quản lý từ CLI bằng `/schedule`.
- Lượt mới bắt đầu ở auto mode. Vẫn dừng chờ người nếu trúng ask rule hoặc bị chặn lặp lại.
- Đẩy code lên nhánh tiền tố `claude/` trừ khi prompt bảo khác; muốn chặn thật thì dùng branch protection.
- **Mọi connector đang nối được thêm mặc định.** Gỡ cái không cần.
- Mạng mặc định bị giới hạn theo allowlist.
- Tốn quota thuê bao như phiên tương tác; nếu bật usage credits thì hết quota vẫn chạy và tính phí thêm.
- Nhãn "Succeeded" chỉ nói phiên kết thúc êm. Phải đọc transcript.

### `/goal`: chạy theo đích

Cách viết điều kiện đã học ở [B2-L2](B2-L2-giao-viec-handoff-brief-va-goal.md). Phần cần thêm cho việc dài, theo [goal](https://code.claude.com/docs/en/goal) (kiểm 22/12/2026):

- `/goal` dùng được trong Desktop app, chế độ `-p` và Remote Control. Nó không đổi permission mode; muốn chạy không người trông thì dùng auto mode.
- Claude trả lời bộ đánh giá nhiều lượt liền mà không gọi tool nào thì vòng lặp dừng, goal vẫn còn.
- Gặp rate limit hay usage limit thì goal tạm dừng. Resume khôi phục goal nhưng đặt lại bộ đếm lượt và đồng hồ.
- Dừng do mệnh đề "hoặc sau N lượt" được ghi là kết thúc theo stop rule, và việc có thể chưa xong.
- Token đánh giá tính thêm.

Task hẹn giờ có chạy được prompt bắt đầu bằng `/goal` hay không: chưa kiểm chứng.

## Kỹ thuật

**1. Viết job idempotent.** Kiểm "đã làm chưa" trước, làm sau. Chạy bù và bấm "Run now" hai lần trở thành vô hại.

**2. Đặt cửa sổ giờ cho dữ liệu nhạy thời gian,** và tính khoảng dữ liệu "từ lần thành công cuối", không phải "24 giờ qua", vì app chỉ chạy bù một lượt.

**3. Đưa chốt vào script.** **Deterministic control** (kiểm soát bằng code, luôn chạy) không phụ thuộc model có nhớ lời dặn hay không:

```bash
#!/bin/sh
# guard.sh: prints run, skip or outside
today=$(date +%F)
hour=${NOW_HOUR:-$(date +%H)}
if [ "$hour" -lt 8 ] || [ "$hour" -ge 18 ]; then echo outside
elif [ -s "out/$today.md" ]; then echo skip
else echo run
fi
```

Prompt của task chỉ cần: "Run `sh guard.sh`. If the output is not `run`, report it and stop. Otherwise do the work and write the result to `out/<date>.md`. Never push."

**4. Đặt đủ ba điều kiện dừng cho việc lặp:** số vòng tối đa, timeout mỗi bước, và dấu hiệu không tiến triển (ví dụ cùng một lỗi nhiều lần liền thì dừng).

**5. Bấm "Run now" ngay sau khi tạo** và chọn "always allow" đúng những lệnh cần; rà lại ở mục Always allowed trên trang task ([desktop scheduled tasks](https://code.claude.com/docs/en/desktop-scheduled-tasks), kiểm 22/12/2026). Chọn auto mode thay vì Bypass, và thiết kế việc sao cho sai cũng dễ hoàn tác.

## Bẫy thường gặp

- **Máy ngủ giữa chừng.** Chạy bù chỉ nói về giờ bắn bị lỡ. Trang chính thức không mô tả lượt đang chạy dở khi máy ngủ: chưa kiểm chứng, nên đừng giả định nó xong đúng giờ. In giờ bắt đầu và kết thúc vào báo cáo để thấy. Cắm sạc, mở nắp; việc phải đúng giờ thì đưa lên cloud task hoặc CI.
- **Không bắn thì không ai báo.** Cần người hoặc job khác phát hiện khi **không có** báo cáo; xem History của task.
- **Kẹt ở hộp hỏi quyền.** Mode như acceptEdits vẫn dừng ở lệnh Bash ngoài danh sách.
- **Thư mục làm việc bẩn.** Task chạy cả trên code chưa commit; dùng Worktree hoặc để script từ chối.
- **Lịch gọi một skill bị khoá.** Với `/loop`, skill có `disable-model-invocation: true` không chạy.

## Tự làm thử

Bài này không gọi model.

1. `mkdir sched-lab && cd sched-lab && mkdir out && git init -q`
2. Lưu đoạn `guard.sh` ở trên.
3. Chạy `NOW_HOUR=10 sh guard.sh` và đọc kết quả.
4. Chạy `NOW_HOUR=23 sh guard.sh`.
5. Tạo kết quả giả: `echo done > "out/$(date +%F).md"`, rồi chạy lại với giờ 10.

Xong khi lệnh sau in ra `OK`:

```bash
[ "$(NOW_HOUR=10 sh guard.sh)" = skip ] && [ "$(NOW_HOUR=23 sh guard.sh)" = outside ] && rm out/*.md && [ "$(NOW_HOUR=10 sh guard.sh)" = run ] && echo OK
```

Bước thêm, có tốn lượt dùng: tạo một task local trỏ vào thư mục này với prompt ở mục Kỹ thuật, bấm **Run now** hai lần, lần hai phải báo `skip`, rồi tạm dừng task.

## Đối chiếu với dự án của bạn

1. **Việc định kỳ nào đang chạy, bằng cơ chế nào?** Xem danh sách Scheduled, workflow có `schedule:`, crontab. Tốt: cơ chế khớp nhu cầu file local và phiên. Chuyển loại nếu job cần đúng giờ mà đang nằm trên laptop. Đang ổn thì để nguyên.
2. **Chạy hai lần có hại không?** Mở prompt và script. Tốt: có khoá idempotent (ngày, id lượt test) được kiểm trước khi tạo ticket hay gửi tin. Thiếu thì thêm.
3. **Chạy muộn thì kết quả còn đúng không?** Tìm cửa sổ giờ và cách tính khoảng dữ liệu. Việc không nhạy thời gian thì không cần cửa sổ.
4. **Chốt nào chỉ là chữ?** "Không push", "không deploy" cần thêm deny rule, hook hoặc branch protection nếu vi phạm là đắt.
5. **Quyền và connector có hẹp không?** Xem mode, luật allow, connector của cloud task. Gỡ cái thừa.
6. **Ai biết khi job không chạy?** Tốt: có cảnh báo từ bên ngoài. Bỏ qua với việc lỡ cũng không sao.

## Nguồn

- [Desktop scheduled tasks](https://code.claude.com/docs/en/desktop-scheduled-tasks), kiểm 22/12/2026
- [Run prompts on a schedule (`/loop`)](https://code.claude.com/docs/en/scheduled-tasks), kiểm 22/12/2026
- [Cloud scheduled tasks (routines)](https://code.claude.com/docs/en/routines), kiểm 22/12/2026
- [/goal](https://code.claude.com/docs/en/goal), kiểm 22/12/2026
