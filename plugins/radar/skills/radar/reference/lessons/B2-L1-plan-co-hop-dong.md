---
id: "B2-L1"
title: "Plan kiểm được: tiêu chí xong, phần loại trừ và điều kiện dừng"
module: "B2"
level: 4
minutes: 45
last_verified: "2026-12-19"
features: ["Plan mode", "permission modes", "plan files", "verification command", "approval boundary"]
topics: ["planning-and-delegation"]
summary: "Viết plan có tiêu chí xong chạy được bằng lệnh, phạm vi loại trừ và điều kiện dừng, rồi duyệt nó trước khi agent sửa code."
---

# B2-L1 · Plan kiểm được: tiêu chí xong, phần loại trừ và điều kiện dừng

## Tóm tắt

- Plan chỉ liệt kê việc thì không nói thế nào là xong; thêm **tiêu chí xong** mà mỗi dòng là một lệnh và kết quả mong đợi.
- Phần loại trừ, ràng buộc và điều kiện dừng chặn phần agent hay tự quyết thay bạn.
- **Plan mode** (chế độ lập kế hoạch) thường chặn sửa file qua công cụ file, nhưng không phải **sandbox** (hộp cát cách ly): lệnh shell vẫn có thể đổi file.
- "Plan xong" khác "plan đã duyệt"; một lời nhắc trong output không phải sự cho phép.
- Việc mô tả được bằng một câu thì không cần plan.

## Khi nào nên dùng

Một test case thiếu expected result thì không ai biết nó pass hay fail. Plan giao cho agent cũng vậy. Ví dụ: bạn giao "chuyển các API handler sang lớp validation mới", agent sửa hàng chục file, tự tuyên bố xong, và sáng hôm sau bạn mới thấy vài test đỏ.

Đáng dùng khi việc chạm nhiều file, kéo qua nhiều phiên, giao cho người hoặc agent khác, hoặc sai thì sửa tốn công. Không đáng khi diff mô tả được trong một câu (sửa typo, đổi một config): giao thẳng, kèm lệnh kiểm trong prompt. Plan tốn token và một lượt duyệt.

```mermaid
flowchart TD
  S["Việc cần giao"] --> Q1{"Diff mô tả được trong một câu?"}
  Q1 -- "Có" --> N["Giao thẳng, kèm lệnh kiểm"]
  Q1 -- "Không" --> Q2{"Xong trong một phiên?"}
  Q2 -- "Có" --> P["Plan mode, soát tiêu chí xong khi duyệt"]
  Q2 -- "Không" --> F["File plan trong repo, duyệt rồi mới làm"]
```

## Cơ chế

Plan mode là một **permission mode** (chế độ quyền): Claude đọc, chạy lệnh để khám phá rồi viết kế hoạch, và việc sửa file qua công cụ file thường bị chặn đến khi bạn duyệt ([permission modes](https://code.claude.com/docs/en/permission-modes), kiểm 19/12/2026):

- Vào bằng `Shift+Tab`, `claude --permission-mode plan`, tiền tố `/plan` trên một prompt, hoặc đặt `permissions.defaultMode` thành `plan`. Trong extension VS Code dùng `claudeCode.initialPermissionMode`; extension không đọc cài đặt cấp project cho chế độ khởi đầu.
- Plan mode không phải sandbox: lệnh shell chạy trong lúc lập kế hoạch vẫn có thể đổi file. Khi auto mode khả dụng và `useAutoModeDuringPlan` bật (mặc định), một classifier xét lệnh shell thay vì hỏi bạn; khi tắt thì lệnh ngoài tập chỉ đọc dựng sẵn sẽ hỏi.
- Khi plan sẵn sàng, Claude hỏi cách tiếp tục: auto mode, tự duyệt từng sửa, hoặc quay lại sửa plan; nếu `showClearContextOnPlanAccept` bật thì có thêm tùy chọn xoá context khi duyệt. `Ctrl+G` mở plan trong editor để bạn sửa. Ở khung duyệt, bấm `Esc` trước khi `Shift+Tab`, vì `Shift+Tab` ở đó nghĩa là duyệt.
- Plan của phiên nằm trong thư mục `plans` dưới `~/.claude`, hoặc thư mục `plansDirectory`.
- Ở terminal rộng, từ v2.1.346 `/plan` có thể mở sidebar và giữ nguyên permission mode hiện tại, nên trong đó Claude vẫn có thể sửa file.

Nguyên lý đứng sau: Claude dừng khi việc "trông như xong", và nếu không có thứ gì chạy được trả về pass hoặc fail thì "trông như xong" là tất cả những gì nó có ([best practices](https://code.claude.com/docs/en/best-practices), kiểm 19/12/2026). Trang này nêu các mức cưỡng chế tăng dần: viết trong prompt, `/goal`, **Stop hook** (lệnh chạy khi Claude sắp kết thúc lượt, xem [B5-L3](B5-L3-cam-bien-phan-hoi-va-hook-stop.md)), và review bởi **subagent** (agent phụ) chưa thấy cuộc trò chuyện.

## Kỹ thuật

**1. Viết tiêu chí xong trước danh sách việc.** Mỗi dòng gồm lệnh, kết quả mong đợi và nơi chạy. Việc nào không dẫn tới một lệnh kiểm thì bạn chưa hiểu nó đủ. "Chạy ổn", "gọn hơn" không phải trạng thái cuối.

**2. Ghi thứ không được đụng.** Phần loại trừ nên gồm những việc agent hay làm thêm: đổi tên biến cho đẹp, nâng phiên bản dependency, sửa test không liên quan.

**3. Giữ điều kiện dừng hẹp.** Chọn vài điều kiện gắn với rủi ro thật của repo, ví dụ phải đổi schema database, cần một secret, hay test đỏ mà không rõ vì sao. "Hỏi trước mỗi bước" làm việc chạy dài bị nghẽn; quên một điều kiện thì agent quyết thay bạn.

Ví dụ hoàn chỉnh cho một project Node:

```markdown
# Plan: thêm hàm slugify

## Tiêu chí xong
- [ ] `node --test` thoát 0 và có ít nhất một test cho slugify
- [ ] `node -e "console.log(require('./slug').slugify('Xin Chao'))"` in ra `xin-chao`
- [ ] `git status --porcelain` chỉ liệt kê `slug.js` và `slug.test.js`

## Không làm
- Không thêm dependency, không tạo package.json.

## Ràng buộc
- CommonJS, không đổi file đã có.

## Hỏi lại khi
- Test đỏ mà không giải thích được nguyên nhân.
- Cần sửa file ngoài hai file trên.
```

**4. Bước lớn nên có lệnh kiểm riêng,** kèm kết quả mong đợi. Nói trước khi kiểm không đạt thì làm gì, thường là dừng và báo lại, để lỗi không chồng sang bước sau.

**5. Duyệt bằng ba phần:** tiêu chí xong, phần loại trừ, điều kiện dừng. Sai ở đây khó sửa sau khi chạy. Người hoặc subagent chưa viết plan soi thêm sẽ có ích; nhờ họ chỉ ra chỗ trong code làm căn cứ cho mỗi nhận xét.

**6. Việc nhiều phiên thì để plan thành file trong repo,** có trạng thái, rồi mở phiên mới để làm và đưa đường dẫn tuyệt đối của plan. Context lập kế hoạch đầy thăm dò, bước làm không cần. Đổi lại bạn phải giữ file đúng với thực tế.

## Bẫy thường gặp

- **Kiểm hình mà không kiểm nội dung.** Plan đủ tiêu đề nhưng checkbox kiểu "đã viết và kiểm xong" không chứng minh gì. Dấu hiệu: dòng tiêu chí không có lệnh.
- **Lệnh yếu cho cảm giác an toàn giả.** `npm test` thoát 0 trong khi không test nào chạm tính năng mới. Đọc output, không chỉ exit code.
- **Con số đóng cứng.** "Đủ 12 endpoint" đúng lúc viết và sai khi phạm vi đổi. Dùng lệnh đếm rồi so với nguồn danh sách.
- **Trạng thái lệch nhau.** Checkbox, bảng tiến độ và trường status cùng tồn tại thì sẽ trôi. Chọn một nơi làm chuẩn.
- **Tin lời nhắc như cơ chế.** "Dừng lại chờ duyệt" trong prompt hay output của hook là thứ model có thể không theo. Thứ bắt buộc phải chặn thì đặt ở permission hoặc hook chặn, xem [B5-L2](B5-L2-guardrail-va-giao-thuc-xin-phep.md).

## Tự làm thử

1. `mkdir plan-lab && cd plan-lab && git init` (cần Node).
2. Chép plan mẫu ở trên vào `plan.md`.
3. Tạo `check-plan.sh`:

```bash
for h in "Tiêu chí xong" "Không làm" "Ràng buộc" "Hỏi lại khi"; do
  grep -q "^## $h" plan.md || { echo "THIEU: $h"; exit 1; }
done
awk '/^## Tiêu chí xong/{f=1;next} /^## /{f=0}
  f && /^- \[[ x]\]/ {n++; if ($0 !~ /`/) bad++}
  END {printf "%d muc, %d muc khong co lenh\n", n, bad; exit (n==0 || bad>0)}' plan.md
```

4. Chạy `sh check-plan.sh; echo "exit=$?"` và xác nhận `exit=0`.
5. Xoá lệnh khỏi một dòng tiêu chí xong, chạy lại, xác nhận `exit=1`, rồi khôi phục.
6. Commit hai file: `git add plan.md check-plan.sh && git commit -m "plan"`.
7. Mở Claude Code, vào Plan mode và hỏi: "đọc plan.md, dòng tiêu chí xong nào bạn không kiểm được bằng lệnh? Đừng sửa gì". Sau đó bảo nó lập kế hoạch theo plan.md, duyệt và cho làm.
8. Tự chạy ba lệnh trong tiêu chí xong, đừng dựa vào báo cáo của agent.

Xong khi `sh check-plan.sh && node --test && git status --porcelain` thoát 0 và chỉ liệt kê `slug.js` cùng `slug.test.js`.

## Đối chiếu với dự án của bạn

1. **Tiêu chí xong có lệnh không?** Mở plan, issue hoặc template đang dùng. Tốt: mỗi mục có lệnh và kết quả. Thiếu thì bổ sung; việc một câu thì bỏ qua.
2. **Lệnh kiểm có được ghi sẵn không?** Đọc CLAUDE.md, `package.json`, Makefile, CI. Tốt: agent biết lệnh test, lint, build. Thiếu thì thêm vào CLAUDE.md.
3. **Có mục loại trừ và điều kiện dừng không?** Nếu chỉ có danh sách việc, thêm hai mục vào template.
4. **Ai duyệt plan, ở đâu?** Tìm bước duyệt trong quy trình. Tốt: người duyệt trước khi sửa code. Việc ít rủi ro, dễ hoàn tác có thể bỏ.
5. **Hành động không đảo ngược có bị chặn thật không?** Xem permission và hook trong `.claude/settings.json`. Chỉ có lời dặn thì thêm rule hoặc hook.
6. **Plan cũ có còn đúng trạng thái không?** So status với git log. Lệch thì gộp về một nơi ghi trạng thái, hoặc bỏ file plan nếu không ai đọc.

## Nguồn

- [Permission modes](https://code.claude.com/docs/en/permission-modes), kiểm 19/12/2026
- [Best practices](https://code.claude.com/docs/en/best-practices), kiểm 19/12/2026
