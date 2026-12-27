---
video: "S_lzYIvtEaQ"
title: "Patrick Collison on Claude Code at Stripe"
channel: "YouTube @claude"
published: "2026-09-24"
collected: "2026-12-26"
watched: true
topics: ["ai-engineering-trends", "subagents-and-orchestration"]
review: "Đã đối chiếu với ghi chép từ video."
---

Video: https://www.youtube.com/watch?v=S_lzYIvtEaQ
Tóm tắt: Patrick Collison, CEO của Stripe, trò chuyện với Boris về cách Stripe xây sản phẩm bằng Claude Code. Khoảng 36% pull request (PR, đề xuất gộp code) của Stripe giờ bắt đầu từ một prompt, và Claude Code làm việc trong một dev box (máy phát triển) cô lập. Video cũng nói cách Stripe giữ độ tin cậy.
Nên xem: xem vài đoạn · Nghe các đoạn về PR viết bằng AI, Minions và guardrail cho dữ liệu nếu đội bạn cũng cần đưa AI vào quy trình code.

## Điểm chính
- [0:31] Stripe vận hành các API cốt lõi với độ tin cậy "five and a half nines" (năm số 9 rưỡi), tức là yêu cầu cực kỳ cao.
- [2:47] Một ví dụ: một người có hơn 600 PR đã được merge, tất cả đều viết bằng AI, và đúng 1 PR phải revert (hoàn tác).
- [3:09] Minions là một lớp xây thêm bên trên, dùng để điều phối (orchestrate) các VM (máy ảo) bằng prompt gửi từ Slack hoặc giao diện web.
- [5:37] Từ năm 2017, Stripe đã đầu tư mạnh vào hệ thống gắn nhãn và guardrail (lớp rào chắn) hiểu được ý nghĩa dữ liệu, để bảo vệ dữ liệu.
- [6:42] Mọi dev box đều cài sẵn Claude Code, và đó là nơi người dùng bình thường tìm đến đầu tiên khi cần làm một việc.

## Chưa rõ
- Minions được xây bên trên hệ thống nào và hoạt động chi tiết ra sao?
