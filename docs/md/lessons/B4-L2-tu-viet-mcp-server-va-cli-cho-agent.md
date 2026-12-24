---
id: "B4-L2"
title: "Tự viết MCP server và CLI cho agent"
module: "B4"
level: 5
minutes: 50
last_verified: "2026-12-19"
features: ["MCP server", "claude mcp add", "tool annotations", "MCP tool permissions"]
topics: ["mcp", "plugins-and-distribution"]
summary: "Biến một script thành CLI và MCP server trên cùng một lõi, để agent gọi đúng ngay lần đầu và chỉ được cấp đúng quyền cần."
---

# B4-L2 · Tự viết MCP server và CLI cho agent

## Tóm tắt

- Script dùng được cho agent khi đầu vào rõ, lỗi nói bước tiếp theo, đầu ra có giới hạn và tác dụng phụ được tách riêng.
- Agent đã có shell và việc chỉ đọc thì một CLI là đủ; MCP server đáng khi cần schema, quyền theo từng tool hoặc client không có shell.
- Viết một lõi, rồi để CLI và MCP server là hai **adapter** (lớp chuyển đổi mỏng) bọc ngoài.
- **Annotation** (nhãn mô tả tool, như "chỉ đọc") không phải rào chắn; quyền phải nằm trong code và trong permission rule.

## Khi nào nên dùng

Project web hay API nào cũng có script kiểu "đọc kết quả test", "xem log deploy", "đồng bộ ticket". Agent gọi chúng bằng `Bash` kèm đoạn hướng dẫn trong skill. Cách đó chạy được nhưng mong manh: agent tự ghép cờ, đọc lẫn log với kết quả, còn quyền thì hoặc mở rộng, hoặc bị hỏi liên tục.

Đáng bỏ công khi script được gọi thường xuyên, đầu ra lớn hoặc khó đọc, hay có thao tác ghi cần kiểm soát riêng. Không đáng với script chạy một lần, hoặc lệnh đã in gọn và có help tốt.

## Cơ chế

**stdio server** (server chạy như tiến trình con, nói chuyện qua stdin và stdout) đăng ký bằng `claude mcp add [options] <tên> -- <lệnh> [đối số]`; dấu `--` tách cờ của Claude khỏi lệnh của server. Scope `local` là mặc định, chỉ bạn, trong project hiện tại; `project` ghi vào `.mcp.json` để cả đội dùng; `user` dùng cho mọi project ([MCP](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026).

Cũng từ trang đó ([MCP](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026):

- Server ở `.mcp.json` phải được duyệt trong phiên tương tác. `claude -p` và Agent SDK nạp server của project mà không hỏi; muốn chặn thì dùng `disabledMcpjsonServers`, `--setting-sources` hoặc `--strict-mcp-config`.
- Tên tool trong permission rule, `allowed-tools` của skill, trường `tools` của subagent và matcher của hook đều có dạng `mcp__<server>__<tool>`. Server đi kèm plugin có dạng `mcp__plugin_<plugin>_<server>__<tool>`, nên matcher chỉ ghi tên server trần sẽ không khớp nó.
- **Tool search** (nạp mô tả tool khi cần) bật mặc định, nên thêm tool tốn ít context hơn; `ENABLE_TOOL_SEARCH=false` tắt nó.
- Khi dừng server stdio trên macOS và Linux, Claude Code gửi `SIGINT`, 100 ms sau `SIGTERM`, rồi 400 ms sau `SIGKILL`. Server phải dọn dẹp trong khoảng đó.

Transport, scope và chi phí token: [B4-L1](B4-L1-mcp-tu-ben-trong-transport-scope.md).

```mermaid
flowchart LR
  L["Lõi: summarize"] --> C["CLI: đối số, JSON, mã thoát"]
  L --> M["MCP server: schema, ToolError"]
  C -->|"Bash và rule Bash"| A["Agent"]
  M -->|"mcp__report__report_summarize"| A
```

## Kỹ thuật

**1. Quyết định ai dùng trước khi viết code.** Liệt kê việc agent thật sự cần làm và việc nào có ghi dữ liệu, rồi mới chọn CLI, MCP hay cả hai. Không dựng thêm adapter mà chưa ai gọi.

**2. Thiết kế cho agent.** Tool nên khớp với một việc trọn vẹn hơn là từng lời gọi API nhỏ. Chỉ trả phần cần để quyết định, chi tiết là tuỳ chọn. Thông báo lỗi nên giúp agent tự sửa lần gọi sau. Thao tác ghi có `dry_run`; thao tác xoá đòi người dùng xác nhận qua permission.

**3. CLI** cần help, đầu ra JSON ổn định, không hỏi tương tác và mã thoát phân biệt: ở ví dụ, 0 là sạch, 1 là có test đỏ, 2 là sai đầu vào. Ví dụ bỏ phần help cho ngắn.

**4. MCP server**: đặt tên tool có tiền tố để không đụng server khác; viết mô tả như cho đồng nghiệp mới (làm gì, trả gì, khi nào dùng), theo cùng nguyên tắc định tuyến ở [B3-L1](B3-L1-giai-phau-skill-md-description.md); log ra stderr, vì stdout là kênh giao thức.

Ví dụ đầy đủ nằm ở mục Tự làm thử, đã chạy với gói Python `mcp` 2.x. Phiên bản khác có thể đổi tên lớp hay thuộc tính.

## Bẫy thường gặp

- **Tin vào annotation.** `read_only_hint=True` giúp chính sách duyệt và giao diện, nhưng không ngăn tool ghi file. Kiểm đường dẫn và quyền ở trong code.
- **Tin cờ `confirm: true` do model truyền.** Đó chỉ là lời khẳng định của model, không phải bằng chứng người dùng đồng ý.
- **Trả cả báo cáo.** Vài nghìn test đổ vào context. Đặt trần trong code và trả `has_more`, đừng cắt ngang JSON.
- **Đăng ký xong tưởng là xong.** Gọi thử tool, cả đường đúng lẫn đường lỗi.
- **In log ra stdout** làm hỏng luồng giao thức của server stdio.
- **Sinh adapter tự động cho script có ghi.** Để agent tự quyết bề mặt công khai là rủi ro; bạn duyệt danh sách tool trước.
- **Xác thực bằng keychain** dễ treo khi agent chạy nền. Cho phép biến môi trường, và đừng đưa bí mật vào mô tả hay kết quả tool.

## Tự làm thử

Cần `uv`. Bước 2 tải gói qua mạng; bước 6 sửa cấu hình Claude Code, bước 8 gỡ ra.

1. Tạo thư mục và dữ liệu mẫu:
   ```bash
   mkdir report-lab && cd report-lab
   printf '%s' '{"suite":"login","tests":[{"name":"ok","status":"passed"},{"name":"bad pw","status":"failed","error":"timeout 5s"}]}' > results.json
   ```
2. `uv init --bare . && uv add "mcp>=2.2,<3"`.
3. Lõi, file `core.py`:
   ```python
   import json
   from pathlib import Path


   def summarize(path: str) -> dict:
       root = Path.cwd().resolve()
       file = (root / path).resolve()
       if not file.is_relative_to(root) or file.suffix != ".json":
           raise ValueError("path must be a .json file inside the project folder")
       if not file.is_file():
           raise ValueError(f"no such file: {path}. Run the tests first")
       data = json.loads(file.read_text(encoding="utf-8"))
       failures = [t for t in data["tests"] if t["status"] == "failed"]
       return {"suite": data["suite"], "total": len(data["tests"]), "failed": len(failures),
               "failures": failures[:20], "has_more": len(failures) > 20}
   ```
4. Adapter CLI, file `cli.py`:
   ```python
   import json
   import sys

   from core import summarize

   try:
       result = summarize(sys.argv[1])
   except (IndexError, ValueError, KeyError) as error:
       print(json.dumps({"ok": False, "error": str(error)}), file=sys.stderr)
       sys.exit(2)
   print(json.dumps({"ok": True, "data": result}))
   sys.exit(1 if result["failed"] else 0)
   ```
5. Adapter MCP là `mcp_server.py`:
   ```python
   from mcp.server import MCPServer
   from mcp.server.mcpserver.exceptions import ToolError
   from mcp.types import ToolAnnotations

   from core import summarize

   mcp = MCPServer("report")


   @mcp.tool(annotations=ToolAnnotations(read_only_hint=True, open_world_hint=False))
   def report_summarize(path: str) -> dict:
       """Summarize a JSON test result file: totals and at most 20 failures.

       Use this to see which tests failed. path is relative to the project folder.
       """
       try:
           return summarize(path)
       except (ValueError, KeyError) as error:
           raise ToolError(str(error)) from error


   if __name__ == "__main__":
       mcp.run()
   ```
   và file kiểm `check.py`:
   ```python
   import asyncio

   from mcp import Client

   from mcp_server import mcp


   async def main() -> None:
       async with Client(mcp) as client:
           print([tool.name for tool in (await client.list_tools()).tools])
           for path in ("results.json", "/etc/hosts"):
               result = await client.call_tool("report_summarize", {"path": path})
               print(result.is_error, result.content[0].text)


   asyncio.run(main())
   ```
   Chạy `uv run check.py`: lần gọi đầu in `False`, lần với `/etc/hosts` in `True`.
6. `claude mcp add --scope local report -- uv run --directory "$PWD" python mcp_server.py`, rồi `claude mcp list` phải thấy `report` đã kết nối.
7. Trong `claude`, dùng `/permissions` cho phép đúng `mcp__report__report_summarize`. Hỏi "tóm tắt results.json", rồi "tóm tắt /etc/hosts", và xác định lời từ chối đến từ code hay từ quyền.
8. `claude mcp remove report`.

Xong khi lệnh sau in ra `OK`:

```bash
uv run cli.py results.json >/dev/null; a=$?; uv run cli.py /etc/hosts 2>/dev/null; b=$?; [ "$a$b" = 12 ] && uv run check.py 2>/dev/null | grep -q report_summarize && echo OK
```

## Đối chiếu với dự án của bạn

1. **Agent đang gọi script nào qua `Bash`?** Đọc CLAUDE.md, skill và thư mục `scripts/`. Tốt: script hay gọi có help, đầu ra gọn, mã thoát có nghĩa. Script hiếm dùng thì để nguyên.
2. **Logic có tách khỏi phần đọc tham số không?** Tốt: một hàm lõi có test. Chưa tách thì tách trước khi thêm adapter; script vài dòng không cần.
3. **Đầu ra có trần không?** Chạy trên dữ liệu lớn nhất. Đổ cả nghìn dòng thì thêm giới hạn và `has_more`.
4. **Thao tác ghi có tách khỏi thao tác đọc không?** Tốt: tool riêng, có `dry_run`, và permission hỏi người. Chỉ đọc thì bỏ qua.
5. **Rule quyền cấp theo tool hay cả server?** Mở settings. Tốt: allow từng `mcp__<server>__<tool>`; rule `Bash(...)` không rộng quá lệnh cần.
6. **CI xử lý `.mcp.json` thế nào?** Job chạy `claude -p` cần `--strict-mcp-config` hoặc `disabledMcpjsonServers`. Không có server project thì không cần.
7. **Có server nào thừa không?** Nếu agent có shell, việc chỉ đọc và CLI đã đủ, gỡ server.

Khi đã ổn định, đóng gói server cùng skill thành **plugin** (gói cài đặt chứa skill, hook, server).

## Nguồn

- [Claude Code: kết nối công cụ qua MCP](https://code.claude.com/docs/en/mcp), kiểm 19/12/2026
- Đặc tả MCP gốc ở `https://modelcontextprotocol.io` chưa được đọc cho bài này: chưa kiểm chứng.
