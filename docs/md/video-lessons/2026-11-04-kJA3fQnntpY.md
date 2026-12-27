---
video: "kJA3fQnntpY"
video_title: "Collaborate on artifacts in Claude"
published: "2026-11-04"
collected: "2026-12-26"
title: "Làm việc chung trên artifact trong Claude: chia quyền, tracker và hỏi tiến độ"
topics: ["ai-assistants"]
review: "Đã đối chiếu với ghi chép từ video."
---

Video: https://www.youtube.com/watch?v=kJA3fQnntpY
## Bạn sẽ học được gì

- Hiểu **artifact** (sản phẩm Claude tạo ra từ cuộc chat, mở và chia sẻ được) dùng chung trong team.
- Phân biệt các quyền khi chia sẻ, nhất là **commenter** và **contributor**.
- Tự làm được một tài liệu việc tuần và một tracker có ô đánh dấu.

Bạn không cần biết gì trước ngoài việc đã từng chat với Claude.

## Vấn đề được giải

[0:00](https://www.youtube.com/watch?v=kJA3fQnntpY&t=0s) Cách cũ: tải tài liệu về, gửi đi, người khác sửa, gửi lại. Với artifact, ai được chia sẻ đều sửa được ngay trong Claude. Mọi người thấy comment và thay đổi của nhau theo thời gian thực.

Các loại artifact được nêu: **Docs** (tài liệu), **Slides**, **Design** (thiết kế), **Motion** (hoạt hình) và **Dashboard** (bảng số liệu).

Ví dụ xuyên suốt video là tài liệu "Team priorities" (việc ưu tiên của team trong tuần), chia theo thứ Hai tới thứ Năm.

## Tạo tài liệu rồi chia sẻ

[0:25](https://www.youtube.com/watch?v=kJA3fQnntpY&t=25s) Bạn dán ghi chú vào chat và nhờ Claude tạo tài liệu. Nếu bật **connector** (kết nối tới công cụ ngoài) như Slack và Google Drive, Claude tự điền chỗ còn thiếu. Trong demo, tài liệu được dựng từ ba nguồn: ghi chú của người dùng, kênh `#product-team` trên Slack và danh sách ưu tiên tuần trước trong Google Drive.

Khi xong, bạn bấm **Share**, thêm người **trong tổ chức của bạn** và chọn quyền cho từng người.

## Tracker và các quyền

[1:16](https://www.youtube.com/watch?v=kJA3fQnntpY&t=76s) Ngay trong cùng cuộc chat, bạn có thể nhờ Claude làm thêm artifact khác. Demo dựng **tracker** (bảng theo dõi) có ô đánh dấu từ tài liệu vừa tạo, rồi thêm nhãn màu cho việc bị trễ hoặc quá hạn.

Một điểm dễ bỏ qua: prompt yêu cầu rõ rằng dấu tích phải **được lưu lại**, để cả team thấy cùng một danh sách kể cả sau khi đóng.

Các quyền xuất hiện trong menu Share:

| Quyền | Video nói gì |
|---|---|
| **Owner** | Người tạo ("Sylvia (you)") |
| **Editor** | Có trong menu; video không mô tả chi tiết. Theo lời dẫn, người được chia sẻ tài liệu có thể sửa |
| **Commenter** | **Mặc định** khi bạn thêm người mới |
| **Contributor** | Nhập thông tin hoặc đánh dấu việc xong, nhưng **không sửa được bản thân tracker** |
| **Viewer** | Có trong menu; video không mô tả chi tiết |

Màn hình chia sẻ còn có tuỳ chọn "Only people invited" (chỉ người được mời) và "Copy private link" (sao chép link riêng).

Cần nhớ: vì mặc định là commenter, muốn đồng đội tích được ô mà không sửa được bảng thì bạn phải **đổi sang contributor**.

## Sau khi chia sẻ

[2:01](https://www.youtube.com/watch?v=kJA3fQnntpY&t=121s) Artifact được chia sẻ mở được như một trang web.

- Khi ai đó để lại comment, bạn nhờ Claude sửa theo comment đó.
- Tab **Artifacts** chứa mẫu để bắt đầu, mọi artifact bạn đã làm và được chia sẻ.
- Quay lại artifact lúc nào cũng được và hỏi Claude về tiến độ, ví dụ *"What did the team get done this week?"* (Tuần này team làm xong những gì?). Demo cho thấy tracker đang ở mức "1 of 13 done" (xong 1 trong 13 việc). Đây là dữ liệu mẫu.

Video không nói rõ gói nào dùng được tính năng này, có giới hạn gì về số người, hay xử lý ra sao khi hai người sửa cùng một chỗ.

## Làm theo

1. Mở chat mới. Bật connector Slack và Google Drive nếu cần (mục **Connectors**, rồi **Add connector**).
2. Dán ghi chú tuần tới kèm prompt:

```text
Here are my notes for next week. Add them to a doc my team can edit. Include what's due, who owns what, and flag anything that carried over from last week.
```

(Đưa ghi chú vào tài liệu cho team sửa được: việc đến hạn, ai phụ trách, và đánh dấu việc tồn từ tuần trước.)

3. Kiểm lại nội dung Claude lấy từ Slack và Drive (bước khuyên thêm, không có trong video).
4. Trong cùng cuộc chat, dựng tracker:

```text
Build a tracker from this doc with checkboxes for each priority. Make sure the checkmarks update and save so the whole team sees the same list, even after closing.
```

5. Thêm nhãn trạng thái:

```text
Add color-coded status labels to any task that's slipping or overdue.
```

6. Bấm **Share**, chọn **Add people**, đổi người cần tích ô sang **Contributor**.
7. Cuối tuần hỏi: `What did the team get done this week?`

## Tự kiểm tra

1. Đồng nghiệp được bạn thêm vào nhưng không tích được ô. Vì sao, và sửa thế nào?
2. Khi nào nên chọn contributor thay vì editor?
3. Vì sao prompt dựng tracker phải nói rõ "lưu dấu tích, cả team thấy giống nhau"?
4. Tracker có 13 việc, đã xong 1. Còn bao nhiêu việc?

**Đáp án**

1. Người mới thêm mặc định là commenter. Đổi sang contributor.
2. Khi họ chỉ cần nhập dữ liệu hoặc tích việc, còn cấu trúc bảng không được đổi.
3. Ô tích trên màn hình chưa chắc được lưu và dùng chung. Nói rõ để Claude làm đúng hành vi đó, rồi bạn kiểm lại bằng cách đóng và mở lại.
4. 13 − 1 = 12 việc.

## Nhớ ba điều

1. **Người mới được thêm là commenter** nếu bạn không đổi.
2. **Contributor nhập và tích được, không sửa được tracker.**
3. **Một artifact dùng chung** thay cho vòng tải về, gửi đi, gửi lại.
