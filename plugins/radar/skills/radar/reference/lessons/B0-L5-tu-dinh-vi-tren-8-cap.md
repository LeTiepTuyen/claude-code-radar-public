---
id: "B0-L5"
title: "Tự định vị dự án trên 8 cấp"
module: "B0"
level: "foundation"
minutes: 40
last_verified: "2026-12-18"
features: ["features overview", "CLAUDE.md vs skill vs hook vs subagent", "plugins", "agent teams", "dynamic workflows"]
topics: ["ai-engineering-trends", "harness-engineering"]
summary: "Chấm dự án của bạn trên 8 cấp bằng bằng chứng mở được, tìm cấp hổng thấp nhất và chọn việc đầu tư kế tiếp."
---

# B0-L5 · Tự định vị dự án trên 8 cấp

## Tóm tắt

- Khung 8 cấp là của cộng đồng; chúng tôi chưa thấy Anthropic có khung chính thức nào tương đương.
- Một cấp chỉ được tính khi có thứ mở ra hoặc chạy lệnh kiểm được; không có thì ghi 0.
- Sửa cấp hổng thấp nhất trước khi thêm đội agent hay chạy nền.
- Chấm cả cơ chế an toàn đi cùng cấp, không chỉ khả năng.
- Mục tiêu là "đủ cấp cho việc", không phải lên cấp cao nhất.

## Khi nào nên dùng

Khi dự án đã dùng Claude Code một thời gian và câu hỏi chuyển từ "dùng thế nào" sang "nên đầu tư vào đâu tiếp". Không đo thì dễ lao vào cấp hào nhoáng (đội agent, chạy nền) trong khi nền (chỉ dẫn, vòng kiểm chứng) còn lỗ. Repo thử, dùng một lần thì không đáng chấm.

## Cơ chế

**Khung 8 cấp không phải của Anthropic.** Đó là 8 Levels of Agentic Engineering của Bassim Eledath (tháng 3/2026):

1. Tab Complete
2. Agent IDE
3. Context Engineering
4. Compounding Engineering (đúc kết để lần sau tốt hơn)
5. MCP and Skills
6. Harness Engineering and Automated Feedback Loops
7. Background Agents
8. Autonomous Agent Teams

Nguồn cộng đồng: [bản tổng hợp](https://agentic-ai.readthedocs.io/en/latest/MaturityModels/agentic-engineering-levels/) và [Unblocked](https://getunblocked.com/blog/8-levels-of-agentic-engineering/) (kiểm 18/12/2026, chỉ dẫn link). Trục phụ về an toàn là Agentic Autonomy Levels của Addy Osmani ([addyosmani.com](https://addyosmani.com/blog/agentic-autonomy-levels/), nguồn cộng đồng, kiểm 18/12/2026). Dùng chúng như thước tự đo, không như tiêu chuẩn hay chứng nhận.

**Anthropic có một cách nhìn khác, theo từng tính năng.** Trang tổng quan mở rộng đặt mỗi tính năng vào một vị trí trong vòng lặp agent và cho "dấu hiệu nên thêm" ([features-overview](https://code.claude.com/docs/en/features-overview), kiểm 18/12/2026):

| Dấu hiệu | Thêm gì |
|---|---|
| Claude sai cùng một quy ước hai lần | Đưa vào CLAUDE.md |
| Dán cùng một quy trình vào chat lần thứ ba | Đóng thành skill |
| Việc phụ làm ngập hội thoại | Chuyển cho subagent |
| Muốn việc luôn xảy ra mà không phải dặn | Viết hook |
| Repo thứ hai cần cùng bộ cài | Đóng gói plugin |

Cùng trang đó vạch ranh giới quan trọng: chỉ dẫn trong CLAUDE.md hay skill là lời đề nghị, còn hook chặn ở `PreToolUse` mới là thực thi; hook tốn context bằng không trừ khi nó trả output, còn mô tả skill nạp mỗi request. Về cấp 8, trang này liệt kê **dynamic workflows** (script Claude viết, chạy nhiều subagent nền, trả một kết quả) và cross-session messaging là hai cơ chế riêng, cạnh subagent ([features-overview](https://code.claude.com/docs/en/features-overview), kiểm 18/12/2026).

## Kỹ thuật

```mermaid
flowchart LR
  L3["Cấp 3: bơm context"] --> L4["Cấp 4: plan và đúc kết"]
  L4 --> L5["Cấp 5: skill, MCP"]
  L5 --> L6["Cấp 6: hook, phản hồi tự động"]
  L6 --> L7["Cấp 7: chạy nền"]
  L7 --> L8["Cấp 8: đội agent"]
```

**1. Mỗi cấp một câu hỏi đếm được.** Bảng gợi ý của chúng tôi cho cấp 3 đến 8 (cấp 1 và 2 coi như có sẵn khi đã dùng agent):

| Cấp | Bằng chứng cần có | An toàn đi kèm |
|---|---|---|
| 3 | CLAUDE.md, rules, hook bơm context | Biết mode quyền đang dùng |
| 4 | Plan, ghi chú lỗi, luật rút ra từ lỗi lặp | Commit trước việc lớn |
| 5 | Skill hoặc MCP đang được dùng | Skill có tác dụng phụ bị khoá |
| 6 | Hook chặn, test chạy tự động sau mỗi sửa | Hook có test |
| 7 | Job headless hoặc theo lịch | Deny, trần lượt, dọn tiến trình nền |
| 8 | Nhiều agent phối hợp, có người hoặc test kiểm | Ranh giới ghi file, kiểm chứng độc lập |

**2. Chấm 0, 1, 2.** 0: không có. 1: có nhưng chưa ai kiểm (skill chưa từng đo, hook chưa test). 2: có và kiểm được bằng lệnh.

**3. Tìm cấp hổng thấp nhất.** Theo khung này, cấp 3 đến 5 là điều kiện cần cho cấp 6 đến 8. Cấp dưới còn lỗ mà thêm đội agent thì nhân lỗi lên.

**4. Ghi quyết định ngắn:** bối cảnh, việc chọn, phương án đã loại, khi nào xem lại. Sau này đỡ tranh luận lại.

Mẫu một dòng đã điền cho một API web: `| 6 | hook chạy lint sau Edit, chưa có test cho hook | allow hẹp, chưa có deny | 1 | viết test cho hook |`.

Đọc thêm: [B3-L4](B3-L4-do-skill-bang-eval.md) (đo skill), [B5-L3](B5-L3-cam-bien-phan-hoi-va-hook-stop.md) (cảm biến), [B8-L1](B8-L1-headless-claude-p-va-json.md) (headless).

## Bẫy thường gặp

- **Tự chấm cao.** Người dùng skill hằng ngày dễ nhận cấp 5 dù skill chưa từng được đo, hoặc nhận cấp 6 vì có một hook format. Mỗi ô phải có đường dẫn hoặc lệnh.
- **Coi cấp cao là tốt hơn.** Đội agent đắt vì mỗi phiên là một context riêng; nhiều việc chỉ cần subagent hoặc một vòng plan tốt.
- **Bước lên cấp mới mà giữ cơ chế an toàn cũ.** Chạy nền không người trông mà chưa ai chọn mode quyền cho job là chỗ sinh sự cố. Chọn rõ ([B8-L2](B8-L2-chay-theo-lich-va-muc-tieu.md)).
- **Thêm cơ chế khi chưa có dấu hiệu.** Hook và skill thừa vẫn tốn token và công bảo trì.
- **Đọc nhầm khung thành chuẩn.** Đừng viết "dự án đạt cấp 6" như một chứng nhận.

## Tự làm thử

1. Tạo thư mục trống `maturity-lab`, vào đó.
2. Tạo `gap-table.md` với đầu bảng:

```bash
printf '| Cấp | Bằng chứng | An toàn | Điểm 0-2 | Việc kế tiếp |\n|---|---|---|---|---|\n' > gap-table.md
```

3. Chọn một dự án thật. Liệt kê cấu hình của nó, chỉ đọc (thay đường dẫn):

```bash
P="${P:-.}"
ls "$P" "$P/.claude" "$P/.github/workflows" 2>/dev/null
```

4. Thêm sáu dòng cho cấp 3 đến 8, mỗi dòng bắt đầu bằng `| 3 |`, `| 4 |`, và tiếp. Ô không có bằng chứng ghi 0.
5. Mở lại từng đường dẫn đã ghi; chạy từng lệnh. Cái không chạy được thì hạ còn 1.
6. Dưới bảng, viết `## Quyết định`: cấp hổng thấp nhất, một việc kế tiếp, phương án đã loại, điều kiện xem lại.

**Xong khi** lệnh này in `XONG`:

```bash
[ "$(grep -cE '^\| [3-8] \|' gap-table.md)" -eq 6 ] && grep -q '^## Quyết định' gap-table.md && echo XONG
```

## Đối chiếu với dự án của bạn

1. **Cấp 3: chỉ dẫn có thật và còn đúng không?** Mở CLAUDE.md, chạy vài lệnh nó ghi. Tốt: lệnh chạy được. Sai thì sửa trước mọi việc khác.
2. **Cấp 4: lỗi lặp có biến thành luật hay test không?** Xem `git log` của CLAUDE.md, rules, test. Lỗi mới xảy ra một lần thì chưa cần luật.
3. **Cấp 5: skill và MCP nào đang được dùng, cái nào chỉ nằm đó?** Đối chiếu danh sách với việc đội làm hằng tuần. Gỡ cái không dùng; giữ cái hiếm nhưng quan trọng.
4. **Cấp 6: agent nhận phản hồi tự động gì sau khi sửa code?** Tìm hook và script test. Tốt: lỗi quay về agent ngay. Repo không có code chạy được thì bỏ qua.
5. **Cấp 7: job không người trông có mode quyền, trần lượt và cách dọn rõ ràng không?** Đọc cấu hình lịch và CI. Không chạy nền thì để trống, đừng thêm cho đủ.
6. **Cấp 8: đội agent có giải bài toán mà một phiên không giải được không?** Tốt: phần việc độc lập, có kiểm chứng riêng. Không thì dùng subagent.
7. **Điều "phải luôn đúng" là lời dặn hay hook?** Ví dụ không sửa assertion để test xanh. Lời dặn mà hậu quả nặng thì chuyển thành hook hoặc kiểm tra CI.

## Nguồn

Trang chính thức, kiểm ngày 18/12/2026: [Extend Claude Code (features overview)](https://code.claude.com/docs/en/features-overview).

Nguồn cộng đồng (chỉ dẫn link, kiểm ngày 18/12/2026): [tổng hợp 8 Levels of Agentic Engineering](https://agentic-ai.readthedocs.io/en/latest/MaturityModels/agentic-engineering-levels/), [Unblocked](https://getunblocked.com/blog/8-levels-of-agentic-engineering/), [Addy Osmani: Agentic Autonomy Levels](https://addyosmani.com/blog/agentic-autonomy-levels/).
