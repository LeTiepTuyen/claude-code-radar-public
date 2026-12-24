---
video: "Aq1eIkQQNfk"
video_title: "Boris Acket: Instruments in Everything"
published: "2026-12-15"
collected: "2026-12-23"
title: "Mô phỏng trước, chỉnh bằng tham số: nghệ sĩ dùng Claude Code cho tác phẩm vải và quạt"
topics: ["ai-engineering-trends"]
review: "Đã đối chiếu với ghi chép từ video."
---

Video: https://www.youtube.com/watch?v=Aq1eIkQQNfk
## Bạn sẽ học được gì

- Một nghệ sĩ dùng Claude Code để làm gì khi thứ cần điều khiển là vải, gió và ánh sáng thật.
- Ý tưởng dùng mô phỏng và các núm chỉnh tham số để làm chủ một hệ thống không thể đoán chính xác.
- Câu hỏi nên giữ bao nhiêu quyền kiểm soát, và buông bao nhiêu.

Không cần biết gì trước. Đây chủ yếu là phim giới thiệu một tác phẩm nghệ thuật, phần kỹ thuật ngắn và không có hướng dẫn từng bước.

## Tác phẩm EINDER

[0:00](https://www.youtube.com/watch?v=Aq1eIkQQNfk&t=0s) Boris Acket nói tác phẩm của mình "trung thực đến trần trụi": nó không giấu mình làm từ gì. Đó là vải và quạt. Theo mô tả video, EINDER là một loạt tác phẩm còn đang tiếp diễn, nói về sự giằng co giữa kiểm soát và buông xuôi.

[0:29](https://www.youtube.com/watch?v=Aq1eIkQQNfk&t=29s) Tháng 10/2026, ông trưng bày phiên bản lớn nhất của EINDER trong hai tuần, dịp Amsterdam Dance Event, có vũ công, nhạc công và dàn nhạc Royal Concertgebouw cùng diễn. Ông gọi những cỗ máy mình làm là **nhạc cụ**.

[1:05](https://www.youtube.com/watch?v=Aq1eIkQQNfk&t=65s) Địa điểm là Centrale Markthal. Tòa nhà rất rộng và cao, tạo cảm giác quy mô lạ lẫm cho người xem. Nhiều cửa trời nên tác giả buộc phải chấp nhận và làm việc cùng ánh sáng tự nhiên.

## Máy chính xác, vải thì không

[1:23](https://www.youtube.com/watch?v=Aq1eIkQQNfk&t=83s) Hệ thống gồm hai tấm vải siêu nhẹ treo trên đầu như một bầu trời nhân tạo, 120 đèn và 284 quạt, điều khiển bằng **pulse width modulation** (điều chế độ rộng xung: chỉnh mức hoạt động bằng độ dài của xung điện, giải thích thêm).

Vấn đề nằm ở chỗ:

- Máy thì chính xác: ra lệnh gì làm nấy.
- Vải là một "bộ lọc" không bao giờ điều khiển trọn được, lần nào cũng hơi khác.
- Dòng khí va vào nhau, trọng lực kéo xuống, nhiễu loạn chen ngang, nên chuyển động không bao giờ lặp lại y hệt.
- Tấm vải dài 20 mét, gió đi từ đỉnh xuống đáy bị trễ thấy rõ. Ông gọi là có "thời gian thực" và "thời gian của vải".

## Claude Code giúp gì

[2:02](https://www.youtube.com/watch?v=Aq1eIkQQNfk&t=122s) Ông gọi quá trình này là một cuộc **thương lượng** với tác phẩm để điều khiển sự hỗn loạn. Có hai thứ đáng chú ý:

1. **Môi trường mô phỏng 3D**, làm bằng Claude Code, để phác xem vải có thể chuyển động ra sao trước cả khi treo lên. Mô phỏng nhận dữ liệu **OSC** (Open Sound Control, một chuẩn gửi tín hiệu điều khiển, giải thích thêm). Giao diện có các thanh trượt để chỉnh cho vải ảo cư xử giống vải thật.
2. **GLSL shader** (chương trình nhỏ chạy trên GPU, giải thích thêm) do ông làm, tự "bịa ra thời tiết", tức sinh những cơn bão nhân tạo. Nguồn không nói rõ shader này có làm bằng Claude Code hay không.

Trên màn hình thấy các tham số như *Wind Speed* (tốc độ gió), *Wind Noise* (độ nhiễu), *Gustiness* (độ giật), *Turbulence* (nhiễu loạn) và *Time Scale* (tỉ lệ thời gian).

Theo mô tả của kênh, shader là một lớp trong nhiều lớp của hệ điều khiển TouchDesigner của xưởng, rồi tín hiệu mới ra quạt.

Bài học rút ra: giao diện rõ và tham số rõ biến một hệ phức tạp thành thứ "chơi" được như nhạc cụ. Video không nói ông viết prompt thế nào, hay mô phỏng giống thật tới đâu.

## Trải nghiệm

[3:15](https://www.youtube.com/watch?v=Aq1eIkQQNfk&t=195s) Ông xem cách con người dùng khoa học gần như một dạng nghệ thuật. Tác phẩm là phần nhìn và không gian đi cùng dàn nhạc giao hưởng diễn trực tiếp.

[3:54](https://www.youtube.com/watch?v=Aq1eIkQQNfk&t=234s) Trải nghiệm rất thể chất: khán giả cảm được gió, thấy hoa văn ánh sáng trên vải, đèn Arri mạnh tới mức phải nheo mắt. Câu hỏi còn lại là: bạn có thể buông bao nhiêu quyền kiểm soát, và muốn giữ bao nhiêu?

## Tự kiểm tra

1. Máy điều khiển chính xác mà vì sao kết quả vẫn khác nhau giữa các lần?
2. Bạn gửi lệnh cho quạt ở đỉnh và thấy phía dưới chưa phản ứng. Vì sao chưa nên kết luận là lệnh hỏng?
3. Mô phỏng 3D giúp được gì, và không thay được gì?

**Đáp án**

1. Vải, không khí và trọng lực nằm giữa lệnh và kết quả, và chúng không điều khiển trọn được.
2. Gió cần thời gian đi hết tấm vải 20 mét, nên có độ trễ. Tương tự, test phải chờ theo trạng thái chứ không kiểm ngay lập tức (ví dụ thêm).
3. Nó giúp phác và chỉnh ý tưởng trước khi treo vải. Nó không thay được việc kiểm trên vật thật, vì vải luôn làm hơi khác.

## Nhớ ba điều

1. **Claude Code viết được công cụ phụ trợ** (ở đây là mô phỏng 3D để phác chuyển động) cho công việc ngoài phần mềm thông thường.
2. **Tham số và giao diện rõ** giúp làm chủ một hệ phức tạp.
3. **Mô phỏng chỉ là gần đúng:** hệ thật có độ trễ và hỗn loạn riêng.
