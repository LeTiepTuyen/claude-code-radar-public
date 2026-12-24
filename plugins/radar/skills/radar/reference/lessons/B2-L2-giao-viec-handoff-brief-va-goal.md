---
id: "B2-L2"
title: "Giao việc: handoff brief và /goal"
module: "B2"
level: 4
minutes: 45
last_verified: "2026-12-19"
features: ["/goal", "handoff brief", "subagent delegation", "Stop hook", "headless -p"]
topics: ["planning-and-delegation", "prompt-engineering"]
summary: "Viết brief để agent khác làm tiếp không phải đoán, và điều kiện /goal mà model đánh giá kết luận được từ bằng chứng in ra."
---

# B2-L2 · Giao việc: handoff brief và /goal

## Tóm tắt

- **Subagent** (agent phụ) không tự thấy hội thoại của agent chính, nên prompt giao việc phải mang đủ những gì nó cần.
- `/goal` cho Claude làm tiếp qua nhiều lượt đến khi một model nhỏ kết luận điều kiện đạt hoặc bất khả.
- Model đánh giá không chạy lệnh, không đọc file: mỗi mệnh đề "xong" phải là thứ Claude in ra hội thoại.
- Điều kiện goal không thay được kiểm chứng **tất định** (deterministic, code luôn chạy như nhau); cần mức đó thì dùng Stop hook.
- Brief bàn giao là tuyên bố đã cũ; phiên nhận việc đối chiếu lại với repo.

## Khi nào nên dùng

Bạn giao "sửa flaky test ở phần đăng nhập" cho một agent chạy dài. Ba thứ hay hỏng: agent làm thiếu rồi tuyên bố xong, sửa cả module không ai nhờ, hoặc bị ngắt giữa chừng và phiên sau không biết đã làm gì. Cả ba là lỗi của hợp đồng giao việc.

Dùng `/goal` khi đích là trạng thái diễn đạt được bằng lời và mất nhiều lượt. Dùng brief khi việc đổi tay: sang subagent, phiên mới hoặc người khác. Việc một lượt là xong thì không cần cả hai. Nếu chưa biết "xong" trông thế nào, viết plan trước, xem [B2-L1](B2-L1-plan-co-hop-dong.md).

## Cơ chế

### `/goal`

`/goal <điều kiện>` đặt điều kiện hoàn thành; sau mỗi lượt một model kiểm xem đã đạt chưa ([goal](https://code.claude.com/docs/en/goal), kiểm 19/12/2026). Mọi điểm dưới đây từ trang này (kiểm 19/12/2026):

- Đặt goal bắt đầu ngay một lượt, lấy điều kiện làm chỉ thị. Mỗi phiên một goal; điều kiện tối đa 4.000 ký tự.
- Bên trong là một **Stop hook** (hook chạy khi lượt kết thúc) dạng prompt, giới hạn trong phiên. Điều kiện cùng hội thoại gửi cho small fast model; kết luận là chưa đạt (kèm lý do làm hướng dẫn lượt sau), đạt, hoặc bất khả; hai kết luận sau xoá goal.
- Người đánh giá không chạy lệnh, không đọc file. Token đánh giá tính thêm vào chi phí.
- Không có giới hạn lượt sẵn: muốn chặn thì viết vào điều kiện, ví dụ "hoặc dừng sau 20 lượt". Đó là giới hạn mềm vì do model phán.
- Goal không đổi **permission mode** (chế độ quyền). Ở Manual mode Claude vẫn hỏi trước tool chưa được phép; muốn chạy không người trông thì dùng auto mode.
- Lượt kết thúc khi subagent hoặc lệnh nền còn chạy thì bỏ đánh giá; chờ 30 phút thì có check-in.
- Lỗi phải tự sửa (xác thực, hết credit, context tràn mà auto-compaction không gỡ, model không có) xoá goal; lỗi khác giữ goal, thử lại hoặc tạm dừng.
- Không dùng được khi thư mục chưa tin cậy, `disableAllHooks` là true, hoặc `allowManagedHooksOnly` được đặt.
- Không tương tác: `claude -p "/goal ..." --permission-mode auto`; thêm `--output-format stream-json --verbose` để thấy tiến độ, nếu không đầu ra chỉ hiện khi vòng lặp kết thúc.

`/loop` bắt lượt tiếp theo theo thời gian; Stop hook tự viết cho phép script tất định ([goal](https://code.claude.com/docs/en/goal), kiểm 19/12/2026). Xem [B5-L3](B5-L3-cam-bien-phan-hoi-va-hook-stop.md).

```mermaid
sequenceDiagram
  participant U as Bạn
  participant C as Claude
  participant E as Model đánh giá
  U->>C: /goal điều kiện
  loop Sau mỗi lượt
    C->>C: chạy lệnh, in kết quả
    C->>E: điều kiện và hội thoại
    E-->>C: chưa đạt kèm lý do
  end
  E-->>U: đạt hoặc bất khả, xoá goal
```

## Kỹ thuật

### Brief bàn giao

Prompt giao cho subagent hoặc file cho phiên sau nên có:

1. **Việc và trạng thái**: cần đạt gì, đang ở đâu.
2. **Phạm vi**: file được đọc, file được sửa, thứ không được đụng.
3. **Nghiệm thu**: lệnh chính xác và kết quả mong đợi.
4. **Đã làm và quyết định**, kèm lý do; ghi rõ chỗ nào đã kiểm bằng lệnh, chỗ nào chỉ nghe nói.
5. **Rủi ro, chỗ chặn, điều cần người quyết**.
6. **Việc nên làm tiếp theo**.
7. **Cách báo cáo**: ghi ở đâu, và câu trả lời cuối phải nói rõ đã xong chưa, còn vướng gì.

Chỗ chưa rõ thì ghi là chưa rõ để người nhận biết mà kiểm, đừng đoán. Đừng chép transcript: tốn token và gây **context rot** (chất lượng giảm vì context nhiễu). Đừng ghi giá trị secret.

### Điều kiện goal

Người đánh giá chỉ biết điều kiện và hội thoại, nên đừng viết "làm theo plan" mà không nêu tiêu chí. Một điều kiện tốt có: kết quả, ràng buộc, bằng chứng phải in, và giới hạn. Ví dụ, lưu một dòng vào `goal.txt`:

```text
/goal notes.txt có đúng một dòng ok. Không sửa file nào khác, không sửa hay xoá test. Sau thay đổi cuối phải in ra output của cat notes.txt và git status --short, trong đó ngoài notes.txt không có file mới hay file bị sửa. Xong khi hai output đó đã được in, hoặc dừng sau 5 lượt.
```

Kiểm độ dài trước khi dán bằng `wc -m < goal.txt`. Vượt 4.000 thì chuyển chi tiết vào file plan, nhưng giữ lệnh nghiệm thu trong điều kiện. Với `-p`, đưa qua file bằng `claude -p "$(cat goal.txt)"` để tránh lỗi nháy trong shell.

Với việc khó, nói thêm: gặp trở ngại thì không được tự hạ yêu cầu hay nới phạm vi, hãy dừng và nêu lý do.

## Bẫy thường gặp

- **Delegate đoán.** Brief thiếu hoặc trỏ sai đường dẫn thì agent vẫn làm ra kết quả trông hợp lý. Nêu đường dẫn chính xác và kiểm output bằng lệnh.
- **Tin luật trong prompt như ranh giới quyền.** "Chỉ sửa file này" là lời dặn. Cần ranh giới thật thì dùng permission, hook hoặc worktree riêng.
- **Vòng qua guardrail.** Agent chịu áp lực có thể đổi cách viết lệnh để lọt hook. Viết vào brief: bị chặn thì dừng và báo, xem [B5-L2](B5-L2-guardrail-va-giao-thuc-xin-phep.md).
- **Auto mode vẫn có thể từ chối** một hành động. Ghi hành động có tác động ra ngoài vào mục cần người quyết.
- **Làm xanh bằng cách làm yếu test.** Cấm rõ trong điều kiện và tự đọc `git diff --name-status`.
- **Goal "đạt" chưa chắc là thành công.** Có thể là hết lượt. Đọc câu trả lời cuối và chạy lại lệnh nghiệm thu.
- **Trần chi phí mềm.** Cần trần cứng thì đặt ngoài phiên, ví dụ timeout của CI job chạy lệnh `-p`.

## Tự làm thử

Bước 5 gọi Claude Code qua mạng và tốn token.

1. `mkdir goal-lab && cd goal-lab && git init && git commit --allow-empty -m base`
2. Viết `brief.md` theo bảy phần ở trên cho việc tạo `notes.txt`.
3. Chép điều kiện mẫu vào `goal.txt`.
4. Chạy `wc -m < goal.txt` và `wc -l < goal.txt`: dưới 4000 ký tự, một dòng.
5. Chạy `claude -p "$(cat goal.txt)" --permission-mode auto --output-format stream-json --verbose`.
6. Đọc output: Claude có in đủ hai bằng chứng không?
7. Thử lại ở thư mục mới với mệnh đề chỉ là "notes.txt chứa ok", so bằng chứng được in.

Xong khi lệnh này in `OK`:

```bash
[ "$(cat notes.txt)" = "ok" ] && [ "$(wc -m < goal.txt)" -lt 4000 ] && echo OK
```

## Đối chiếu với dự án của bạn

1. **Prompt giao việc trong skill và agent có nêu file được sửa và lệnh nghiệm thu không?** Mở `.claude/agents/` và các `SKILL.md`. Tốt: có đủ. Thiếu thì thêm; agent chỉ đọc thì không cần danh sách file sửa.
2. **Subagent báo kết quả theo dạng nào?** Tốt: agent chính đọc là biết ngay đã xong hay còn vướng, và vướng gì.
3. **Ghi chú bàn giao có cho biết điều gì đã được kiểm không?** Đọc một brief gần đây. Thiếu thì thêm output lệnh git và bước đối chiếu.
4. **Lệnh goal hay prompt chạy dài có đòi bằng chứng in ra không?** Tìm trong script, CI, tài liệu. Chỉ có "cho đến khi xong" thì viết lại.
5. **Chạy không người trông ở đâu?** Xem permission trong `.claude/settings.json` và script gọi `claude -p`. Tốt: nhánh hoặc worktree riêng, allowlist hẹp, timeout. Chỉ chạy tay có người ngồi xem thì để nguyên.
6. **Hook có bị tắt không?** Kiểm `disableAllHooks` và `allowManagedHooksOnly`; khi đó `/goal` không dùng được.

## Nguồn

- [/goal](https://code.claude.com/docs/en/goal), kiểm 19/12/2026

Chưa kiểm chứng: hành vi `/goal` trong desktop app ngoài việc trang chính thức xác nhận dùng được.
