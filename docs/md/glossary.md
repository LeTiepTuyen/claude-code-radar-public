# Glossary EN–VI

| Term (EN) | Giải thích (VI) | Nhóm |
| --- | --- | --- |
| Agent | Hệ thống nơi model tự quyết bước tiếp theo và tự gọi tool trong vòng lặp cho tới khi xong việc | agent |
| Agent-computer interface (ACI) | Giao diện (tool, mô tả, định dạng) thiết kế để agent dùng hiệu quả, như UX cho agent | agent |
| Agentic loop | Vòng lặp: model trả `tool_use` → ứng dụng chạy tool → gửi `tool_result` → model tiếp tục, tới khi `end_turn` | agent |
| Evaluator-optimizer | Workflow: một bước tạo, một bước chấm và phản hồi, lặp tới khi đạt tiêu chí | agent |
| Multi-agent system | Nhiều agent phối hợp, thường một coordinator (lead) giao việc cho subagent | agent |
| Orchestrator-workers | Workflow: model điều phối chia việc động cho worker rồi tổng hợp kết quả | agent |
| Parallelization (sectioning / voting) | Chạy song song: chia phần việc độc lập (sectioning) hoặc chạy nhiều lần cùng việc để biểu quyết (voting) | agent |
| Prompt chaining | Workflow: chia việc thành các bước cố định, output bước trước là input bước sau, có thể chèn kiểm tra giữa bước | agent |
| Routing | Workflow: phân loại input rồi chuyển tới prompt/model/luồng chuyên biệt phù hợp | agent |
| Subagent | Agent con có context riêng, nhận việc từ agent chính; không tự thấy context của agent chính | agent |
| Adaptive thinking | Model tự quyết mức suy nghĩ; `effort` định hướng | context |
| Cache breakpoint / TTL | Điểm đánh dấu cache / thời gian sống của cache | context |
| Chain-of-thought (CoT) | Cho model suy luận từng bước trước khi trả lời, tăng độ chính xác cho bài cần lập luận, đổi lại tốn token và latency | context |
| Compaction | Tóm tắt phần hội thoại cũ để giải phóng context window khi phiên dài | context |
| Context editing / tool-result clearing | Xoá có chọn lọc nội dung cũ (vd kết quả tool đã dùng xong) khỏi context, hẹp hơn compaction | context |
| Context rot | Chất lượng giảm khi context quá dài và nhiều nội dung nhiễu, dù chưa vượt giới hạn | context |
| Context window | Tổng số token model nhìn thấy trong một request (input + output) | context |
| Effort | Tham số điều chỉnh mức suy nghĩ/công sức của model, đổi chất lượng lấy token và latency | context |
| Few-shot prompting | Đưa vài ví dụ input/output mẫu trong prompt để model bắt chước định dạng và tiêu chí | context |
| Model deprecation | Thông báo ngừng hỗ trợ một model theo lịch; cần kế hoạch migration và chạy lại eval | context |
| Model tier | Bậc model (Haiku/Sonnet/Opus/Fable) theo năng lực-chi phí-tốc độ | context |
| Prompt caching | Lưu phần đầu prompt cố định để request sau đọc lại rẻ và nhanh; nội dung tĩnh phải đặt trước nội dung động | context |
| System prompt | Chỉ dẫn nền (vai trò, quy tắc, định dạng, ngữ cảnh ổn định) gửi qua tham số `system`, tách khỏi `messages`, áp dụng cho mọi lượt; nên giữ ổn định để cache được. Claude Code có system prompt mặc định riêng: `--append-system-prompt` thêm vào cuối, `--system-prompt` thay toàn bộ (mất cả hướng dẫn dùng tool và an toàn). CLAUDE.md được nạp như context mỗi phiên, không phải cấu hình bắt buộc | context |
| Batch processing (Message Batches API) | Gửi lô request xử lý bất đồng bộ, rẻ hơn 50%, trả kết quả trong tối đa 24 giờ; hợp tác vụ không cần realtime | tool |
| Client tool / Server tool | Tool do ứng dụng của bạn chạy / tool do Anthropic chạy | tool |
| defer_loading | Cờ trì hoãn nạp định nghĩa tool cho đến khi tool search cần | tool |
| Embedding | Vector số biểu diễn ý nghĩa đoạn văn, dùng cho tìm kiếm ngữ nghĩa (dense retrieval) | tool |
| MCP (Model Context Protocol) | Giao thức mở nối ứng dụng AI với tool, resource và prompt qua server; dùng lại được cho nhiều client | tool |
| MCP connector | Tính năng API cho phép gọi MCP server từ xa trực tiếp trong request Messages API | tool |
| Programmatic tool calling | Claude viết code gọi tool trong sandbox, chỉ trả kết quả cuối vào context | tool |
| Progressive discovery / disclosure | Chỉ nạp mô tả ngắn trước, nạp chi tiết tool/skill khi cần, thay vì nạp hết vào context | tool |
| RAG (Retrieval-Augmented Generation) | Truy xuất đoạn tài liệu liên quan rồi đưa vào prompt để model trả lời có căn cứ | tool |
| stop_reason | Lý do model dừng (`end_turn`, `tool_use`, `max_tokens`, `pause_turn`, `refusal`); ứng dụng dựa vào đó để lặp hay dừng | tool |
| Strict tool use | `strict: true`: input tool được bảo đảm khớp schema | tool |
| Structured outputs | Ép output theo JSON schema để hệ thống downstream đọc được ổn định | tool |
| tool_choice | Tham số API quy định model có/phải/không được gọi tool nào | tool |
| Capability eval / Regression eval | Đo "làm được gì" / canh "không lùi" sau thay đổi | eval |
| Eval dataset | Bộ ca kiểm thử đại diện (gồm edge case) có kết quả mong đợi, dùng đo chất lượng trước và sau thay đổi | eval |
| Hallucination | Model tạo nội dung nghe hợp lý nhưng sai hoặc không có căn cứ | eval |
| LLM-as-judge | Dùng một model chấm output theo rubric; nhanh và mở rộng được, cần hiệu chỉnh với người chấm | eval |
| Observability | Khả năng hiểu hệ thống đang làm gì qua log, metric, trace (vd trace từng tool call của agent) | eval |
| pass@k / pass^k | Ít nhất một lần đúng trong k lần / cả k lần đều đúng | eval |
| Silent drift | Hành vi đổi mà không có lỗi báo | eval |
| Success criteria | Tiêu chí đo được để quyết định "đạt chưa" | eval |
| Approval fatigue | Duyệt quá nhiều prompt nên chấp nhận gần hết, mất tác dụng kiểm soát | an toàn |
| Capability bloat | Agent được cấp nhiều tool/quyền hơn nhu cầu; tăng rủi ro và giảm độ chính xác chọn tool | an toàn |
| Deterministic control | Kiểm soát bằng code/cấu hình luôn chạy (hook, gate, validation, allowlist), không phụ thuộc model "nghe lời" | an toàn |
| Exfiltration | Dữ liệu bị đưa ra ngoài trái phép, vd qua tool gọi HTTP ra ngoài sau prompt injection | an toàn |
| Guardrail | Lớp kiểm soát an toàn quanh model: lọc input, ràng buộc tool, kiểm output, chính sách | an toàn |
| Human-in-the-loop (HITL) | Có người duyệt ở điểm quyết định, đặc biệt trước hành động rủi ro hoặc không đảo ngược | an toàn |
| Indirect prompt injection | Lệnh độc giấu trong dữ liệu model đọc (tài liệu, email, trang web) chứ không phải từ người dùng | an toàn |
| Least privilege | Chỉ cấp đúng quyền/tool tối thiểu cần cho nhiệm vụ; gỡ thứ thừa thay vì giám sát thêm | an toàn |
| Prompt injection | Input cố tình chứa lệnh để model bỏ qua chỉ dẫn gốc hoặc làm hành động trái phép | an toàn |
| CLAUDE.md | File hướng dẫn Claude Code đọc khi bắt đầu phiên; có phân cấp user / project / thư mục con | claude-code |
| Hook | Lệnh/script chạy tất định tại một sự kiện (vd trước khi gọi tool) để chặn, sửa hoặc ghi lại | claude-code |
| Managed settings | Cấu hình Claude Code do tổ chức áp đặt, ưu tiên cao nhất: server-managed (claude.ai), MDM/registry, file; nhiều nguồn thì first-wins; một vài khóa bảo mật chấp nhận giá trị chặt hơn từ scope thấp hơn | claude-code |
| OpenTelemetry (OTLP) | Chuẩn xuất metrics/events/traces | claude-code |
| Skill (Agent Skill) | Gói hướng dẫn + script + tài nguyên mà Claude nạp khi liên quan (progressive disclosure); dùng lại quy trình | claude-code |
| Workspace trust | Xác nhận tin cậy thư mục trước khi áp allow rule/env từ repo | claude-code |
| ADR (Architecture Decision Record) | Bản ghi ngắn một quyết định kiến trúc: bối cảnh, quyết định, phương án đã loại, hệ quả | quy trình |
