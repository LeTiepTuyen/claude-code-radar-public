---
id: "B6-L4"
title: "Kiểm chứng chéo: red-team và best-of-N"
module: "B6"
level: 6
minutes: 45
last_verified: "2026-12-20"
features: ["red-team review", "best-of-N verifier", "code review", "ultrareview", "subagents"]
topics: ["verification-and-review", "subagents-and-orchestration"]
summary: "Dựng nhiều reviewer độc lập và một bước thẩm định đòi bằng chứng, chỉ ở chỗ đáng với chi phí."
---

# B6-L4 · Kiểm chứng chéo: red-team và best-of-N

## Tóm tắt

- **Red-team** (đóng vai đối thủ để tìm lỗi) đổi góc nhìn giữa các reviewer; **best-of-N** (nhiều lần thử cùng đề) giữ nguyên đề bài và chỉ đổi lần lấy mẫu.
- Cả hai cần một bên thẩm định chỉ giữ **finding** (phát hiện) có bằng chứng mở ra kiểm được.
- Khi audit, lấy hợp (union) các finding đúng; khi chọn thiết kế, lấy nguyên một bản thắng.
- Trích dẫn `file:line` chỉ chứng minh có chỗ để xem, chưa chứng minh reviewer nói đúng về nó.
- Fan-out tốn gấp nhiều lần; chỉ trả khi kiểm dễ hơn tạo và bỏ sót lỗi thì đắt.

## Khi nào nên dùng

Một agent tự kiểm bài của mình thường đồng ý với mình. Test do cùng một người viết và duyệt cũng chung điểm mù. Thêm reviewer độc lập đáng khi thay đổi khó đảo ngược, chạm bảo mật hay dữ liệu, hoặc là một kế hoạch mà sai từ đầu sẽ kéo theo nhiều việc.

Không đáng với việc theo gu, việc thường ngày, hay chỗ không có cách kiểm finding. Một reviewer đơn hoặc một lệnh test là đủ.

## Cơ chế

```mermaid
flowchart LR
  P["Cùng một bộ file"] --> R["Red-team: mỗi persona một góc nhìn"]
  P --> B["Best-of-N: nhiều ứng viên cùng đề"]
  R --> V["Thẩm định, chỉ giữ finding có bằng chứng"]
  B --> V
  V --> C["Phiên chính quyết định áp dụng"]
```

Claude Code có sẵn ba tầng review:

- **`/code-review` cục bộ**: chạy trong phiên của bạn, vài giây đến vài phút, tính vào usage thường ([ultrareview](https://code.claude.com/docs/en/ultrareview), kiểm 20/12/2026).
- **Ultrareview** (`/code-review ultra`, bí danh `/ultrareview` khi tài khoản có): một đội reviewer chạy song song trong cloud sandbox, mỗi finding được tái hiện và kiểm độc lập; khoảng 5 đến 15 phút; sau 3 lần miễn phí một lần của Pro/Max/Ultra thì khoảng 5 đến 25 USD mỗi lần; là research preview nên có thể đổi. Không dùng được trên Bedrock, Vertex, Foundry hay khi bật Zero Data Retention. Diff quá 500 file hoặc 8.000 dòng bị từ chối theo mặc định. Trong CI dùng `claude ultrareview`, không dùng `claude -p`, vì `-p` thoát trước khi findings về ([ultrareview](https://code.claude.com/docs/en/ultrareview), kiểm 20/12/2026).
- **Code Review trên PR** (Team và Enterprise): nhiều agent tìm song song, một bước verify lọc false positive, rồi gộp trùng và xếp hạng; mặc định tập trung vào đúng đắn và không build hay chạy code ([code-review](https://code.claude.com/docs/en/code-review), kiểm 20/12/2026).

Hình chung là tìm song song, rồi verify, rồi gộp. Tài liệu cũng nêu "reviewer của riêng bạn, dưới dạng subagent hoặc skill" là một lựa chọn ([code-review](https://code.claude.com/docs/en/code-review), kiểm 20/12/2026). Dùng nó khi cần đổi góc nhìn hay tiêu chí chấm. Giới hạn tool xem [B6-L1](B6-L1-subagent-gioi-han-tool-va-model.md), khuôn giao việc xem [B6-L2](B6-L2-giao-thuc-dieu-phoi.md).

## Kỹ thuật

Phần này là lời khuyên của bài, không phải tính năng có sẵn.

**1. Cho reviewer độc lập thật.** Đưa đường dẫn file để họ tự đọc bản gốc, không đưa hội thoại đã viết ra nó, không cho đọc output của nhau. Nếu mọi reviewer cùng một model, lỗi vẫn có thể tương quan.

**2. Chia persona theo rủi ro.** Mỗi persona một câu hỏi khác nhau, ví dụ "giả định nào ở đây chưa ai kiểm?" và "hỏng lúc nửa đêm thì ai biết, quay lui thế nào?". Thêm góc nhìn đúng với thay đổi, như dữ liệu hay quyền truy cập. Persona trùng câu hỏi chỉ tốn thêm token.

**3. Ép khuôn finding.** Nói rõ đây là review, không build, không chạy test (với review kế hoạch). Mỗi finding có vị trí, kịch bản hỏng cụ thể, mức độ và dòng `Evidence: đường/dẫn:số`. Đừng ép số lượng tối thiểu, và cho phép trả "không có gì đạt chuẩn".

**4. Lọc cơ học trước, model sau.** Lệnh này in các finding thiếu `file:line`:

```bash
awk '/^## Finding/{if(t!="" && !ok) print "Reject: " t; t=$0; ok=0}
     /^Evidence: [^ ]+:[0-9]+/{ok=1}
     END{if(t!="" && !ok) print "Reject: " t}' out/rt-*.md
```

**5. Thẩm định bằng cách mở file.** Verifier trích lại nguyên văn dòng được dẫn, được phép kết luận không finding nào đứng được. Với best-of-N, ẩn tên và xáo thứ tự ứng viên trước khi chấm.

**6. Chọn union hay winner.** Audit code và test: giữ hợp các finding đã xác nhận, vì một lỗi thật có thể chỉ một ứng viên thấy. Thiết kế hay kế hoạch: chọn một bản nguyên vẹn, vì bản trộn chưa được ai kiểm.

**7. Đo xem có đáng.** Ghi số finding được giữ mà một reviewer đơn đã bỏ sót. N ứng viên cộng một verifier tốn cỡ N+1 lần một lần chạy (ước lượng, không phải số đo).

Lời giao persona ngắn gọn:

```text
You review plan.md. Do not edit, build or test. Role: break its assumptions.
For each problem write:
## Finding: <title>
Severity: high | medium | low
Failure: <what goes wrong, concretely>
Evidence: <path>:<line>
If nothing meets this bar, say so.
```

## Bẫy thường gặp

- **Finding thuyết phục nhưng sai.** Dòng được dẫn tồn tại mà không nói điều reviewer tuyên bố. Tự mở hai, ba finding quan trọng trước khi áp dụng.
- **Review lạc việc.** Reviewer quen lint và build sẽ làm thế với một bản kế hoạch nếu bạn không nói rõ.
- **Persona thổi phồng mức độ.** Để verifier xếp lại.
- **Chỉ đọc code thì không thấy lỗi hiển thị.** Reviewer chỉ bắt được thứ nó có công cụ để thấy; lỗi giao diện cần ảnh chụp hoặc trình duyệt.
- **Gói bằng chứng phình.** Dán nguyên file vào mọi prompt là nhân chi phí theo số reviewer.

## Tự làm thử

1. Tạo thư mục trống: `mkdir -p redteam-lab/out && cd redteam-lab`.
2. Viết `plan.md` khoảng 25 dòng, ba phase thêm test cho đăng nhập, cài hai lỗi: phase 2 cần kết quả của phase 3, và giả định "tài khoản test luôn tồn tại".
3. Mở Claude Code. Yêu cầu chạy song song ba subagent chỉ đọc (tìm giả định chưa kiểm, tìm thứ tự sai giữa các phase, tìm cách hỏng khi chạy) theo lời giao trên; phiên chính lưu kết quả vào `out/rt-<tên>.md`.
4. Chạy lệnh `awk` ở mục Kỹ thuật để xem finding nào thiếu bằng chứng.
5. Cho một subagent verifier chỉ đọc mở từng dòng được dẫn; phiên chính lưu phần giữ lại vào `out/verified.md`.
6. Sau `/clear`, nhờ một reviewer đơn đọc `plan.md`, lưu vào `out/single.md`.
7. So hai file và xem `/usage` cho mỗi nhánh. Cả hai lỗi cài có được thấy không?

Xong khi lệnh sau in ra `OK` (ít nhất hai finding được giữ):

```bash
[ "$(grep -cE '^Evidence: [^ ]+:[0-9]+' out/verified.md)" -ge 2 ] && test -s out/single.md && echo OK
```

## Đối chiếu với dự án của bạn

1. **Thay đổi rủi ro cao được ai review?** Xem CI, hook và CLAUDE.md. Tốt: một bên không viết ra nó. Thiếu thì thêm; thay đổi nhỏ dễ đảo thì không cần.
2. **Reviewer có chỉ đọc không?** Mở định nghĩa agent. Có `Edit` hay `Write` thì bỏ.
3. **Finding có bắt buộc kèm bằng chứng không?** Đọc prompt review. Thiếu thì thêm khuôn và bước lọc.
4. **Tiêu chí chấm có viết ra không?** Tốt: rubric cụ thể và cho phép từ chối tất cả.
5. **Đã dùng review có sẵn chưa?** Thử `/code-review` trước khi tự dựng đội; đủ thì dừng ở đó.
6. **Fan-out có số đo không?** Tốt: có ghi finding giữ lại và chi phí. Chạy nhiều lần mà không thêm gì so với một reviewer thì cắt.

## Nguồn

- [Ultrareview](https://code.claude.com/docs/en/ultrareview), kiểm 20/12/2026
- [Code Review](https://code.claude.com/docs/en/code-review), kiểm 20/12/2026
