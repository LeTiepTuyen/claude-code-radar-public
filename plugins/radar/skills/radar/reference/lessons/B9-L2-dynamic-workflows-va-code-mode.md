---
id: "B9-L2"
title: "Dynamic workflows và Code Mode"
module: "B9"
level: 8
minutes: 45
last_verified: "2026-12-24"
features: ["dynamic workflows", "ultracode", "saved workflow commands", "Code Mode"]
topics: ["agent-teams-and-workflows", "subagents-and-orchestration", "token-optimization", "permissions-and-safety"]
summary: "Biến quy trình nhiều agent thành script chạy lại được, và hiểu Code Mode đổi gì về quyền và hook trước khi bật."
---

# B9-L2 · Dynamic workflows và Code Mode

## Tóm tắt

- **Dynamic workflow** (workflow động) là script do Claude viết để điều phối nhiều subagent: kế hoạch nằm trong code, không nằm trong trí nhớ của model.
- "Chạy lại được" nghĩa là cùng quy trình, không phải cùng kết quả.
- Workflow không nhận input giữa chừng; cần người ký duyệt thì tách thành hai workflow.
- Cảnh báo workflow lớn chỉ báo, không chặn gì.
- **Code Mode** (gọi tool bằng code) là tầng khác, còn thử nghiệm, và sandbox không bọc phần JavaScript.

## Khi nào nên dùng

Một quy trình fan-out viết bằng văn xuôi ("review từng file test rồi tổng hợp") phụ thuộc vào việc model làm đúng từng lượt. Lần này có thể bỏ bước kiểm chéo, lần kia bỏ sót file, nên hai kết quả không so được. Workflow chuyển vòng lặp, rẽ nhánh và kết quả trung gian vào script: context của phiên chính chỉ nhận câu trả lời cuối, còn quy trình thì đọc, diff và chạy lại được ([workflows](https://code.claude.com/docs/en/workflows), kiểm 24/12/2026).

Đáng dùng cho việc lặp trên nhiều phần tử; không đáng khi một phiên làm gọn được hoặc bạn cần chen ngang.

| | Subagent | Agent team | Workflow |
|---|---|---|---|
| Quyết định bước kế | Claude, từng lượt | Lead, từng lượt | Script |
| Kết quả trung gian | Context của Claude | Task list chung | Biến trong script |
| Lặp lại được | Định nghĩa worker | Định nghĩa đội | Cả quy trình điều phối |
| Quy mô | Vài việc mỗi lượt | Vài phiên dài hơi | Hàng chục đến hàng trăm agent |

Bảng rút từ [workflows](https://code.claude.com/docs/en/workflows) (kiểm 24/12/2026). Đội agent xem [B9-L1](B9-L1-agent-teams-va-nhan-tin-giua.md).

## Cơ chế

### Gọi và duyệt

Theo [workflows](https://code.claude.com/docs/en/workflows) (kiểm 24/12/2026):

- Có trên mọi gói trả phí; với Pro phải bật ở dòng Dynamic workflows trong `/config`.
- Gọi bằng "use a workflow", từ khoá `ultracode`, hoặc `/effort ultracode` để Claude tự lập workflow cho mọi việc đáng kể. Từ khoá chỉ có tác dụng khi chính bạn gõ: prompt qua `-p`, scheduled task hay comment PR không kích hoạt.
- Ở Manual và accept edits, mỗi lần chạy đều hỏi (trừ khi đã chọn không hỏi lại cho workflow đó trong project). Auto mode chỉ hỏi lần đầu. Bypass, `claude -p` và Agent SDK không hỏi. Trong Desktop bạn duyệt trên card, tiến độ ở khung Background tasks.
- Subagent do workflow sinh ra dùng permission rules của bạn. Ở auto mode, classifier không coi prompt script truyền vào `agent()` là yêu cầu của bạn.

### Giới hạn định hình thiết kế

Theo [workflows](https://code.claude.com/docs/en/workflows) (kiểm 24/12/2026):

- Script không chạm được file hay shell, không `import()`; mọi I/O do agent làm, nên quyền và hook vẫn đứng ở đúng chỗ.
- `Date.now()`, `Math.random()`, `new Date()` không tham số sẽ throw, để resume phát lại đúng chuỗi `agent()`. Timestamp truyền qua `args`.
- Tối đa 16 agent đồng thời (ít hơn khi máy ít CPU), 1.000 lời gọi `agent()` mỗi lần chạy, 4.096 phần tử mỗi `pipeline()`/`parallel()`.
- **Size guideline** là lời khuyên, không phải trần. Pro mặc định `small` (dưới 5 agent, từ v2.1.271). Cảnh báo `Large workflow` hiện khi quá 25 agent hoặc dự kiến quá 1,5 triệu token.
- **Resume** chỉ trong cùng phiên: agent đã xong trả kết quả lưu, cho tới agent đầu tiên có prompt khác; từ đó chạy lại hết.
- Đụng hạn mức sử dụng thì phiên đăng ký claude.ai tương tác (gồm phiên local trong Code tab, v2.1.319 trở lên) tạm dừng chờ reset; `-p`, background và scheduled task thì agent lỗi.
- Các agent cùng model, effort, loại agent, tool, schema và thư mục đọc được prompt cache của nhau; runtime giữ các agent sau tối đa 5 giây mặc định để chờ agent đầu ghi cache. TTL mặc định 5 phút; đặt `subagentPromptCacheTtl` là `1h` thì giá ghi cao hơn.

### Code Mode

Bình thường Claude gọi một tool, đọc kết quả rồi quyết tiếp. Ở Code Mode, Claude viết JavaScript gọi nhiều tool (song song, nối, lọc output) và chỉ phần cần đọc quay về context. Theo [code-mode](https://code.claude.com/docs/en/code-mode) (kiểm 24/12/2026):

- Thử nghiệm, tắt mặc định, có thể đổi hoặc bị gỡ ở bất kỳ bản nào.
- Bật bằng `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE=1`. Đặt trong settings của project thì bị bỏ qua, nên repo clone về không bật hộ bạn được.
- Cần v2.1.323+, Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2 hoặc mới hơn, và phiên `claude` tương tác trong terminal. Không chạy trong Desktop hay panel VS Code.
- Code tiền cảnh dừng sau mười phút; chạy nền (cần auto hoặc bypass) tối đa hai giờ.

## Kỹ thuật

**1. Đọc được hình dạng script.** File mở đầu bằng `export const meta` (object thuần, có `name` và `description`), thân là JavaScript có top-level `await`. `agent()` sinh một subagent, `pipeline()` chạy một agent cho mỗi phần tử, `parallel()` chạy một nhóm rồi chờ hết. Kèm `schema` thì agent trả JSON đúng hình, thử lại tối đa năm lần ([workflows](https://code.claude.com/docs/en/workflows), kiểm 24/12/2026). Ví dụ (mới chạy thử với `agent` và `pipeline` giả, chưa chạy trong Claude Code):

```javascript
export const meta = { name: 'review-tests', description: 'Review test files for flakiness' }

const files = args ?? ['tests/login.spec.ts']
const found = await pipeline(files, f =>
  agent(`Read ${f}. List flakiness risks with line numbers. Do not edit.`, { label: f }))

return await agent(`Challenge and rank these findings: ${JSON.stringify(found.filter(Boolean))}`)
```

`.filter(Boolean)` cần thiết vì agent bị dừng hoặc lỗi API trả `null`.

**2. Lưu và chạy lại.** Bấm `s` trong `/workflows` để lưu vào `.claude/workflows/` (chia sẻ qua repo) hoặc `~/.claude/workflows/`, rồi chạy bằng `/<name>`. Plugin đặt script trong `workflows/` và chạy dạng `/<plugin>:<name>`. Sửa file xong thì `/reload-skills`; skill `/workflow-authoring` nạp tài liệu viết script ([workflows](https://code.claude.com/docs/en/workflows), kiểm 24/12/2026). Review script như một PR: đó là code cả đội sẽ chạy.

**3. Nói đủ trong yêu cầu:** số agent, model cho từng pha (không chỉ định thì dùng model của phiên), file nào được sửa, khi nào dừng. Truyền danh sách file qua `args` để khỏi tốn agent đi liệt kê và để hai lần chạy cùng đầu vào.

**4. Đừng tin lời báo cáo.** Cho đầu ra có `schema` (file, dòng, bằng chứng), thêm pha phản biện, và kiểm artifact thật.

**5. Chạy lát nhỏ trước**, và pre-approve lệnh đọc, test để hộp xin quyền không làm run đứng.

## Bẫy thường gặp

- **`ultracode` bật thường trực** tắt cảnh báo cỡ lớn và giới hạn subagent đồng thời của tool Agent; ở auto mode còn bỏ cả lần duyệt đầu ([workflows](https://code.claude.com/docs/en/workflows), kiểm 24/12/2026).
- **Agent treo để lại dấu vết.** Agent im quá lâu bị khởi động lại, tối đa năm lần, và file lần trước đã sửa vẫn giữ nguyên ([workflows](https://code.claude.com/docs/en/workflows), kiểm 24/12/2026). Bước ghi phải idempotent, hoặc mỗi agent một bản sao.
- **Schema quá lớn.** Từ 16/02/2027, ở auto mode, schema quá 4.096 ký tự (không kể description) khiến `agent()` trả `null` ([workflows](https://code.claude.com/docs/en/workflows), kiểm 24/12/2026).
- **Classifier xem code, không xem từng lời gọi.** Ở Code Mode, auto mode duyệt đoạn code trước khi chạy và không thấy giá trị tính lúc chạy, ví dụ đường dẫn lấy từ kết quả tìm kiếm ([code-mode](https://code.claude.com/docs/en/code-mode), kiểm 24/12/2026).
- **Sandbox không bọc JavaScript.** Sandbox áp cho lệnh shell mà code chạy; code cùng các lời gọi file, web, MCP chạy ngoài sandbox ([code-mode](https://code.claude.com/docs/en/code-mode), kiểm 24/12/2026). Cần cách ly thì dùng container hoặc VM.
- **Hook hở.** Deny, ask và PreToolUse hook vẫn áp theo tên tool, nhưng code có thể tìm file bằng `Grep`, `Glob` mà không qua Bash; tài liệu khuyên phủ cả hai. Không đặt `onFailure`, hook PreToolUse hỏng khiến lời gọi từ code đi tiếp sang bước kiểm quyền (timeout thì bị từ chối); đặt `"onFailure": "block"` cho hook bảo vệ ([code-mode](https://code.claude.com/docs/en/code-mode), kiểm 24/12/2026).

## Tự làm thử

Bước 3 đến 6 tốn token.

1. `mkdir -p wf-lab/{tests,reports} && cd wf-lab && git init`.
2. Viết ba file test ngắn vào `tests/`, commit.
3. Mở Claude Code tại đây (CLI hoặc Desktop). Gói Pro cần bật Dynamic workflows trong `/config`; cách bật riêng trong Desktop chưa kiểm chứng.
4. Gửi: "Use a workflow with at most 4 agents. One agent per file in tests/ lists flakiness risks with line numbers, read-only. A final agent challenges and ranks them. Return markdown."
5. Duyệt card. Xong thì bảo: "Write the report to reports/run1.md, then save the script as .claude/workflows/review-tests.js with meta.name review-tests. Keep the file list in args."
6. Đọc script, rồi `/reload-skills`, `/review-tests`, ghi kết quả vào `reports/run2.md`.
7. Ghi vào `reports/diff.md` phát hiện nào ổn định, phát hiện nào chỉ xuất hiện một lần.
8. Xong khi lệnh sau in `ok`:

```bash
test -f .claude/workflows/review-tests.js && test -s reports/run1.md && test -s reports/run2.md && test -s reports/diff.md && [ -z "$(git status --porcelain tests/)" ] && echo ok
```

## Đối chiếu với dự án của bạn

1. **Quy trình fan-out nào đang viết bằng văn xuôi mà lẽ ra phải giống nhau mỗi lần?** Đọc skill và command. Việc lặp trên nhiều phần tử là ứng viên; việc một lần thì để nguyên.
2. **Workflow đã lưu có được review không?** Mở `.claude/workflows/`. Tốt: đầu ra có `schema`, có pha phản biện, `.filter(Boolean)`.
3. **Workflow nào vừa phân tích vừa sửa mà không có điểm người duyệt?** Tách làm hai.
4. **Tiêu chí dừng và trần chi phí nằm ở đâu?** Số agent, số vòng, mức `/usage`. Thiếu thì ghi vào lời gọi.
5. **Thao tác không đảo ngược có bị chặn bằng deny rule hay hook không?** Đừng trông vào prompt trong script.
6. **Hook bảo vệ có phủ cả `Grep`, `Glob` và đặt `onFailure` không?** Xem matcher trong settings.
7. **Có muốn cấm hai tính năng này cho cả đội không?** `disableWorkflows` trong managed settings ([workflows](https://code.claude.com/docs/en/workflows), kiểm 24/12/2026); đặt `CLAUDE_CODE_EXPERIMENTAL_CODE_MODE` bằng `0` ở đó ([code-mode](https://code.claude.com/docs/en/code-mode), kiểm 24/12/2026).

## Nguồn

Kiểm 24/12/2026:

- [Dynamic workflows](https://code.claude.com/docs/en/workflows)
- [Code Mode](https://code.claude.com/docs/en/code-mode)
