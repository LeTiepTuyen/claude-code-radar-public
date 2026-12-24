---
id: "B4-L1"
title: "MCP từ bên trong: transport, scope, chi phí token"
module: "B4"
level: 5
minutes: 45
last_verified: "2026-12-19"
features: ["MCP transports", "MCP scopes", ".mcp.json approval", "MCP tool search", "MCP output limits", "MCP permission rules"]
topics: ["mcp", "token-optimization", "permissions-and-safety"]
summary: "Chọn transport và scope cho MCP server, đo chi phí token, giới hạn quyền từng tool và rà server trước khi cài."
---

# B4-L1 · MCP từ bên trong: transport, scope, chi phí token

## Tóm tắt

- Với **tool search** (tìm tool khi cần), đầu phiên chỉ nạp tên tool và hướng dẫn server; chi phí lớn thường nằm ở kết quả tool.
- Cùng tên server thì một mục thắng trọn vẹn theo thứ tự local, project, user; các trường không trộn.
- Ở `claude -p`, Agent SDK và phiên cloud, server trong `.mcp.json` nạp mà không hỏi duyệt.
- Rule `mcp__` có dấu ngoặc bị bỏ qua khi nạp, nên nó trông như chặn mà không chặn.
- Có CLI ổn định, in gọn thì dùng CLI; MCP đáng khi cần phiên có trạng thái, OAuth hoặc quyền theo từng tool.

## Khi nào nên dùng

**MCP** (Model Context Protocol: giao thức mở nối agent với công cụ ngoài qua server) dùng khi agent cần một hệ thống mà nó chưa gọi được gọn: quản lý issue, database, trình duyệt. Mỗi server đổi ba thứ: token, quyền (server cục bộ chạy với quyền của bạn) và cấu hình cả đội phải thống nhất.

Không đáng khi `gh`, `curl` hay script của project đã làm được và in gọn. CLI không đưa định nghĩa tool nào vào context, đổi lại model phải biết lệnh, và quyền chỉ đặt được ở rule `Bash(...)`, thô hơn rule theo tool.

## Cơ chế

```mermaid
sequenceDiagram
  participant H as "Claude Code"
  participant M as "Model"
  participant S as "Server MCP"
  H->>S: "Khởi động, lấy danh sách tool"
  H->>M: "Chỉ tên tool và hướng dẫn server"
  M->>H: "Tìm tool theo từ khoá"
  H->>M: "Định nghĩa đầy đủ của tool khớp"
  M->>S: "Gọi tool"
  S->>M: "Kết quả, có thể rất lớn"
```

### Transport

**Transport** (đường truyền giữa Claude Code và server) có bốn kiểu ([mcp](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026):

| Transport | Khi dùng | Lưu ý |
|---|---|---|
| **stdio** (tiến trình con qua ống chuẩn) | Công cụ cục bộ, script tự viết | Chạy với quyền của bạn |
| **http** (Streamable HTTP) | Server từ xa, khuyến nghị cho remote | `streamable-http` là bí danh trong JSON |
| **sse** | Chỉ để nối server cũ | Đã deprecated; từ v2.1.265 Claude Code thử HTTP trước rồi lùi về SSE |
| **ws** (WebSocket) | Hiếm | Chỉ cấu hình qua `.mcp.json` hoặc `add-json` |

Một mục JSON có `url` nhưng thiếu `type` bị đọc là stdio và thành lỗi cấu hình. Lệnh thêm server từ xa là `claude mcp add --transport http <tên> <url>`; với stdio, dấu `--` tách cờ của Claude khỏi lệnh khởi chạy server (cùng trang, cùng ngày kiểm).

### Scope và độ ưu tiên

| Scope | Nạp ở đâu | Chia sẻ | Lưu ở |
|---|---|---|---|
| local (mặc định) | Chỉ project hiện tại | Không | `~/.claude.json` |
| project | Chỉ project hiện tại | Có, qua git | `.mcp.json` ở gốc repo |
| user | Mọi project | Không | `~/.claude.json` |

Khi trùng tên, thứ tự thắng là local, project, user, rồi server do plugin cung cấp, rồi connector claude.ai; server trong `managedMcpServers` thắng tất cả (từ v2.1.259). Toàn bộ mục của nguồn thắng được dùng, các trường **không** trộn ([mcp](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026).

### Cổng duyệt server project

Ở phiên tương tác, server trong `.mcp.json` phải được duyệt trước khi dùng; trạng thái chờ hiện `Pending approval`. Repo vừa clone không tự duyệt được cho chính nó: `enableAllProjectMcpServers` và `enabledMcpjsonServers` trong `.claude/settings.json` bị bỏ qua ở thư mục chưa tin cậy. Ngược lại, ở `claude -p`, Agent SDK và phiên cloud không có chỗ hỏi nên server project nạp luôn. Muốn chặn hẳn thì dùng `disabledMcpjsonServers`; xoá lựa chọn cũ bằng `claude mcp reset-project-choices` ([mcp](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026).

`.mcp.json` hỗ trợ `${VAR}` và `${VAR:-mặc định}` trong `command`, `args`, `env`, `url`, `headers`. Ở `url` và `headers` của server remote, các biến chứng danh như `ANTHROPIC_API_KEY` hay `NPM_TOKEN` luôn đọc ra rỗng, để một repo không gửi được khoá của bạn sang server nó chọn (cùng trang, cùng ngày kiểm).

### Chi phí token

- Tool search bật mặc định: định nghĩa đầy đủ chỉ nạp khi cần. Claude Code không áp trần số tool cho mỗi server; giới hạn thực là ngân sách context. Model cũ hơn Claude Opus 4, Sonnet 4, Haiku 4.5 nạp hết tool từ đầu. Tắt bằng `ENABLE_TOOL_SEARCH=false` ([mcp](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026).
- Hướng dẫn server và mô tả tool nạp sớm bị cắt ở 4.096 ký tự; mô tả nạp qua tool search cắt ở 16.384. Đổi bằng `CLAUDE_CODE_MAX_MCP_DESCRIPTION_LENGTH` (từ v2.1.280). Tool có `_meta["anthropic/alwaysLoad"]` bị nạp sớm; người cấu hình có thể ghi đè (cùng trang, kiểm 19/12/2026).
- Kết quả tool có trần mặc định 25.000 token (`MAX_MCP_OUTPUT_TOKENS`), cảnh báo ở 10.000; quá trần thì kết quả được lưu ra file và hội thoại chỉ giữ đường dẫn. Với tool không khai báo `anthropic/maxResultSizeChars`, text dài hơn 50.000 ký tự cũng ra file; trần cứng của khai báo là 500.000 ký tự. Lỗi (`isError: true`) dài hơn khoảng 11.000 ký tự chỉ giữ 5.000 đầu và 5.000 cuối ([mcp](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026).

Chia ngân sách context: [B1-L3](B1-L3-ngan-sach-metadata-skill-mcp-plugin.md).

### Quyền

Tool MCP tên `mcp__<server>__<tool>`. Rule `mcp__puppeteer` hoặc `mcp__puppeteer__*` khớp mọi tool của server; ghi tên đầy đủ để khớp một tool. Ký tự `.` hoặc khoảng trắng trong tên server thành `_`. Rule `allow` chỉ nhận glob sau tiền tố `mcp__<server>__` cụ thể; `mcp__*` trần bị bỏ qua. Rule `mcp__` có dấu ngoặc (khớp tham số) bị bỏ qua khi nạp settings ([permissions](https://code.claude.com/docs/en/permissions), kiểm 19/12/2026). Server do plugin cung cấp có tool tên `mcp__plugin_<plugin>_<server>__*`.

## Kỹ thuật

**1. Quyết định theo thứ tự.** CLI không làm được thì mới thêm server: cục bộ dùng stdio, từ xa dùng http; cả đội dùng chung thì scope project, thử thì local.

**2. Đưa cấu hình chung vào `.mcp.json`, khoá để ở biến môi trường.** Ví dụ cho một server từ xa (URL và tên biến là giả định):

```json
{
  "mcpServers": {
    "issues": {
      "type": "http",
      "url": "https://mcp.example.com/mcp",
      "headers": { "Authorization": "Bearer ${ISSUES_TOKEN}" }
    }
  }
}
```

**3. Chỉ allow tool chỉ-đọc, để tool ghi phải hỏi.** Trong `.claude/settings.json`:

```json
{
  "permissions": {
    "allow": ["mcp__issues__search_issues"],
    "deny": ["mcp__issues__delete_issue"]
  }
}
```

**4. Đo hai lần cho mỗi server mới:** `/context` với tool search mặc định, rồi mở lại bằng `ENABLE_TOOL_SEARCH=false claude` và đo lại. Hiệu số là "thuế" nếu model chạy ở nơi không có tool search.

**5. Rà server trước khi cài.** Đọc mã hoặc nguồn phát hành và trả lời: nó có chuyển token của bạn đi tiếp không, có mở cổng mạng cục bộ cho trang web lạ gọi vào không, dữ liệu upstream có thể chứa chỉ dẫn chèn vào không, và tiến trình đọc được file nào? **Annotation** của tool (nhãn như "chỉ đọc") chỉ là gợi ý; quyền phải được kiểm trong code server và trong rule của bạn.

**6. Chấm hợp đồng tool** (tên có tiền tố, phân trang, lỗi kèm bước tiếp theo) theo [B4-L2](B4-L2-tu-viet-mcp-server-va-cli-cho-agent.md).

**7. Ghim phiên bản server** thay vì để `npx -y` lấy bản mới nhất.

## Bẫy thường gặp

- **Rule tưởng chặn mà không chặn.** Rule có ngoặc và `allow` với `mcp__*` trần bị bỏ qua, chỉ hiện ở hộp thoại settings không hợp lệ hoặc `claude doctor` ([permissions](https://code.claude.com/docs/en/permissions), kiểm 19/12/2026). Dùng tên tool đầy đủ rồi thử gọi.
- **CI nạp server không hỏi.** Một thay đổi `.mcp.json` trong pull request có thể chạy lệnh trên runner. Review diff của file này, hoặc chạy với `--strict-mcp-config`.
- **Server stdio khởi động chậm.** Trang chính thức khuyên đổi `npx` thành chương trình đã cài khi server mất quá 3 giây, nếu không dòng Protocol có thể không hiện ([mcp](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026).
- **Hồi quy sau khi nâng Claude Code.** Ở v2.1.229, redirect URI OAuth là `127.0.0.1` thay vì `localhost`, nên server so khớp chính xác từ chối đăng nhập; v2.1.231 trả lại `localhost` (cùng trang, kiểm 19/12/2026). Đọc changelog trước khi nâng phiên bản chung.
- **Mô tả và kết quả tool là bề mặt prompt injection.** Server lạ, hoặc dữ liệu nó kéo về, có thể chèn chỉ dẫn. Coi chúng là dữ liệu không tin cậy.

## Tự làm thử

Cần `uv`; lần đầu nó tải gói `mcp` qua mạng.

1. `mkdir mcp-lab && cd mcp-lab && git init`.
2. Tạo `server.py`:
   ```python
   # /// script
   # requires-python = ">=3.10"
   # dependencies = ["mcp>=2.2,<3"]
   # ///
   from mcp.server import MCPServer

   server = MCPServer("lab")


   @server.tool()
   def lab_echo(text: str) -> str:
       """Return the text unchanged."""
       return text


   server.run()
   ```
3. Tạo `.mcp.json`:
   ```json
   {"mcpServers":{"lab":{"type":"stdio","command":"uv","args":["run","--script","server.py"]}}}
   ```
4. Chạy `claude mcp list`: server phải chờ duyệt. Mở `claude`, duyệt, gõ `/context`, ghi vào `do.md` dòng `bat: <số token MCP>`.
5. Thoát, chạy `ENABLE_TOOL_SEARCH=false claude`, `/context`, ghi dòng `tat: <số>`.
6. Tạo `.claude/settings.local.json` với `{"permissions":{"deny":["mcp__lab__*"]}}`. Mở lại, nhờ Claude gọi `lab_echo`, ghi dòng `deny: <điều bạn thấy>`.

Xong khi lệnh sau in ra `OK`:

```bash
[ "$(grep -cE '^(bat|tat|deny):' do.md)" -eq 3 ] && python3 -m json.tool .mcp.json >/dev/null && echo OK
```

## Đối chiếu với dự án của bạn

1. **Server nào đang nạp, từ scope nào?** Mở `.mcp.json`, chạy `claude mcp list`. Tốt: server chung nằm ở `.mcp.json` qua review. Server thử của một người để ở local là đúng chỗ.
2. **Có khoá ghi thẳng trong cấu hình không?** Tìm token trong `.mcp.json`. Tốt: chỉ có `${VAR}`. Thấy khoá thật thì thu hồi khoá rồi đổi sang biến.
3. **Tool ghi hoặc xoá có bị allow không?** Đọc `permissions` trong settings. Tốt: allow theo tên tool chỉ-đọc. Server chạy trên dữ liệu rác thì có thể để rộng hơn.
4. **Có rule `mcp__` nào vô hiệu không?** Chạy `claude doctor`, tìm rule có ngoặc hoặc `mcp__*`. Thay bằng tên đầy đủ.
5. **CI có chạy `claude -p` trên repo có `.mcp.json` không?** Xem workflow. Tốt: `--strict-mcp-config` hoặc review bắt buộc cho file này. Không có CI thì bỏ qua.
6. **Server nào thay được bằng CLI?** So bằng `/context` cho cùng việc. Giữ server nếu cần trạng thái hoặc OAuth.

## Nguồn

- [MCP](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026
- [Permissions](https://code.claude.com/docs/en/permissions), kiểm 19/12/2026
