# Đối chiếu harness: Chuyên đề

[Mọi câu hỏi](../harness-check.md)

## [CD-L1 · Khai thác tối đa Opus 5.6: giao việc lớn, đưa ảnh, đặt giới hạn kiểm tra](../lessons/CD-L1-khai-thac-toi-da-opus-5-6.md)

1. **Prompt, skill giao việc có thước đo kiểm được không?** Tìm chữ "tốt hơn", "sạch hơn" không kèm lệnh kiểm. Thay bằng trạng thái quan sát được.
2. **Có luật nào buộc kiểm lặp không?** Đọc CLAUDE.md, rules, skill. Thêm giới hạn kèm ngoại lệ rủi ro; dự án chưa thấy chậm thì để nguyên.
3. **Vòng review có trần và dùng context mới không?** Xem định nghĩa agent reviewer.
4. **Skill làm việc với UI có nhận ảnh và hỏi chỗ lệch không?** Dự án không có UI thì bỏ qua.
5. **Còn luật văn phong cũ không?** Chạy `/doctor prompt-audit`, đọc rồi mới sửa.
6. **Effort và model có được thử lại sau khi đổi đời chưa?** Chạy cùng một việc ở hai cấu hình, so thời gian và chi phí.
7. **"Không cần hỏi" có giới hạn ở việc quay lại được không?** Push, xóa dữ liệu, môi trường thật phải chặn bằng permission hay hook, không chỉ bằng lời nhắc.

Đọc tiếp: [B2-L2](../lessons/B2-L2-giao-viec-handoff-brief-va-goal.md) về handoff brief, [B2-L3](../lessons/B2-L3-danh-gia-kiem-chung-truoc-khi-noi-xong.md) về kiểm chứng.

## [CD-L2 · MCP gateway: gom skill, tool và API về một cổng có kiểm soát](../lessons/CD-L2-mcp-gateway-gom-skill-tool-api.md)

1. **Dự án có thật sự cần gateway không?** Đếm ứng dụng, server và người dùng trong `.mcp.json` và tài liệu. Ít thì giữ nguyên.
2. **Ai giữ khoá nào?** Tìm khoá rải trong cấu hình và máy cá nhân. Tốt: khoá tách theo môi trường, agent không có khoá production.
3. **Mỗi thao tác đã xếp vào đọc, ghi, phá huỷ chưa?** Chưa rõ thì coi là ghi.
4. **Settings có cho phép sẵn `mcp__<server>__*` cho server nào ghi được không?** Thu hẹp về tool đọc.
5. **Định nghĩa tool của server ngoài đổi thì có ai biết không?** Lưu mã băm danh sách tool và cảnh báo.
6. **Thao tác hàng loạt có người duyệt không, và agent có tự sửa được luật duyệt không?** Tách quyền nếu có.
7. **Đã có test cho lớp kiểm soát chưa?** Đổi đối số, dùng lại phiếu, đổi đích. Không có lớp kiểm soát riêng thì bỏ qua.
