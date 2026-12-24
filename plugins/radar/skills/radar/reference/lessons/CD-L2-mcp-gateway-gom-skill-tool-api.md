---
id: "CD-L2"
title: "MCP gateway: gom skill, tool và API về một cổng có kiểm soát"
module: "CD"
minutes: 45
last_verified: "2026-12-22"
features: ["MCP", "tool search", "permission rules", "skills"]
topics: ["mcp", "permissions-and-safety", "skills", "context-and-tokens"]
summary: "Quyết định có cần MCP gateway không, và dựng lõi kiểm soát gồm cách ly khi định nghĩa đổi và phiếu duyệt một lần."
---

# CD-L2 · MCP gateway

## Tóm tắt

- **MCP gateway** (một MCP server đứng giữa agent và nhiều dịch vụ phía sau) cho một chỗ để cấp quyền, thu hồi và xem log; đổi lại, nó giữ mọi chìa khoá.
- Claude Code đã hoãn nạp định nghĩa tool, nên "đỡ tốn context" không còn là lý do mạnh để dựng gateway.
- Qua meta-tool, Claude Code chỉ thấy một tên tool, nên luật quyền theo tool phải chuyển vào gateway.
- Nhãn "chỉ đọc" do tool tự khai không đáng tin.
- Phiếu duyệt nên dùng một lần, gắn với đúng tool và đúng đối số.

## Khi nào nên dùng

Mỗi ứng dụng AI phải nối lại từng MCP server, đổi máy thì làm lại. Với 4 ứng dụng và 20 server, bạn giữ tới 80 kết nối; đặt một cổng ở giữa thì còn 4 kết nối vào và 20 ra. Trong một đội còn có mặt bảo mật: token của CI, issue tracker và API nội bộ nằm rải trên máy từng người, không ai biết agent nào đã gọi gì.

Một ứng dụng và vài server thì `.mcp.json` là đủ. Gateway bắt đầu đáng khi có nhiều ứng dụng, nhiều người, hoặc cần log chung. Đừng gửi khoá và dữ liệu của tổ chức qua một gateway do người khác vận hành khi chưa được người phụ trách bảo mật đồng ý.

## Cơ chế

Claude Code đã tự làm được:

- **Tool search** (hoãn nạp định nghĩa tool đến khi cần) bật mặc định; lúc mở phiên chỉ có tên tool và hướng dẫn của server được nạp ([MCP](https://code.claude.com/docs/en/mcp), kiểm 22/12/2026).
- Mô tả tool bị cắt: 4.096 ký tự với tool nạp sẵn và hướng dẫn server, 16.384 ký tự với tool nạp qua tool search (cùng trang, cùng ngày).
- Kết quả tool mặc định tối đa 25.000 token, chỉnh bằng `MAX_MCP_OUTPUT_TOKENS` (cùng trang, cùng ngày).
- Luật quyền theo tên tool: `mcp__<server>__<tool>` cho một tool, `mcp__<server>__*` cho cả server ([permissions](https://code.claude.com/docs/en/permissions), kiểm 22/12/2026).

Đặc tả MCP bản 2026-07-28 yêu cầu client coi **annotation** (nhãn tool tự khai, như "chỉ đọc") là không đáng tin, trừ khi server đáng tin, và nên luôn có con người đủ quyền từ chối một lời gọi tool ([đặc tả tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools), kiểm 22/12/2026). Transport, scope và cách duyệt server của project xem [B4-L1](B4-L1-mcp-tu-ben-trong-transport-scope.md).

Ba loại nguồn có thể đi qua một cổng: file skill, lời gọi tới MCP server khác, và REST API. Điểm hay là đừng dựng hệ thống thứ hai cho API: coi mỗi thao tác API là một tool trong danh mục, chỉ bước cuối nói HTTP thay vì MCP, để quyền, duyệt, giới hạn tần suất và log dùng lại nguyên vẹn.

```mermaid
flowchart TD
  A["Agent xin gọi một thao tác"] --> B{"Định nghĩa còn đúng bản đã duyệt?"}
  B -->|"không"| X["Chặn, chờ người xem lại"]
  B -->|"đúng"| C{"Chỉ đọc?"}
  C -->|"phải"| R["Gắn khoá, gọi, ghi log"]
  C -->|"không"| H{"Người duyệt đúng lời gọi này?"}
  H -->|"có"| R
  H -->|"chưa"| X
```

## Kỹ thuật

1. **Chọn cách lộ tool.** Liệt kê hết thì model chọn dễ hơn nhưng tốn context. **Meta-tool** (tool để tìm và gọi tool khác) gọn hơn, đổi lại thêm một vòng tìm.
2. **Ghim định nghĩa:** lưu mã băm (**fingerprint**) của định nghĩa đã duyệt, đổi thì chặn đến khi người xem lại. Không có gateway vẫn làm được với server bên ngoài.
3. **Người duyệt quyết mức rủi ro.** Đừng hạ mức chỉ vì tool tự nhận "chỉ đọc"; chưa xếp loại thì coi là ghi.
4. **Duyệt đúng một lời gọi:** đổi tool hoặc đối số thì xin lại, dùng xong là hết hiệu lực.
5. **Cẩn thận khi gọi lại.** Mất kết nối giữa chừng thì chưa biết lệnh ghi đã chạy chưa; gọi lại mù có thể tạo hai đơn hàng.
6. **Agent không được sửa luật duyệt** đang áp lên chính nó.
7. **Để tool gọi của gateway ở mức `ask`**, cho phép sẵn tool tìm kiếm. Bắt đầu bằng khoá chỉ đọc.
8. **Rút gọn kết quả ở server:** trả đúng trường cần dùng rẻ hơn trả cả JSON rồi nhờ model lọc.

Lõi kiểm soát, chưa cần mạng hay MCP (`mini_gateway.py`):

```python
import hashlib, json

CATALOG = {
    "list_runs": {"risk": "read", "method": "GET", "url": "https://ci.test/runs"},
    "rerun_job": {"risk": "write", "method": "POST", "url": "https://ci.test/rerun"},
}


def fingerprint(name):
    return hashlib.sha256(json.dumps(CATALOG[name], sort_keys=True).encode()).hexdigest()


approved = {name: fingerprint(name) for name in CATALOG}  # a person reviewed these definitions
tickets = {}  # single use, bound to one exact call


def call_key(name, args):
    return (name, fingerprint(name), json.dumps(args, sort_keys=True))


def approve(ticket, name, args):  # for the person only, never exposed to the agent
    tickets[ticket] = call_key(name, args)


def call(name, args, ticket=None):
    if name not in CATALOG:
        return "not_found"
    if fingerprint(name) != approved.get(name):
        return "definition_changed"
    if CATALOG[name]["risk"] != "read" and tickets.pop(ticket, None) != call_key(name, args):
        return "needs_approval"
    return f"sent {CATALOG[name]['method']} {CATALOG[name]['url']}"  # attach the API key only here
```

## Bẫy thường gặp

- **Luật quyền bị thô đi.** Đây là suy luận từ quy tắc đặt tên, chưa thử: qua meta-tool, Claude Code chỉ thấy một tên như `mcp__gateway__call_tool`, dù bên trong là đọc hay xoá. Cho phép sẵn tên đó là giao toàn bộ quyết định cho gateway.
- **Prompt injection vẫn mở.** Nội dung dịch vụ phía sau trả về có thể mang lệnh độc; một chuỗi lệnh đọc không cần duyệt vẫn làm lộ được dữ liệu. Agent không thấy khoá, nhưng vẫn dùng được quyền của khoá.
- **Một điểm hỏng cho tất cả.** Gateway sập thì mọi công cụ mất cùng lúc; bị chiếm thì mọi khoá gặp nguy.
- **Tin lời giới thiệu.** Trước khi chọn sản phẩm, đối chiếu "tương thích với X" với bảng đã kiểm thật, và xem tính năng nào tắt mặc định.

## Tự làm thử

1. Tạo thư mục `mini-gateway` trống và lưu `mini_gateway.py` ở trên.
2. Lưu `test_mini_gateway.py`:

```python
import mini_gateway as g


def test_gate():
    assert g.call("list_runs", {}).startswith("sent")
    assert g.call("rerun_job", {"id": 7}) == "needs_approval"
    g.approve("t1", "rerun_job", {"id": 7})
    assert g.call("rerun_job", {"id": 8}, "t1") == "needs_approval"
    g.approve("t2", "rerun_job", {"id": 7})
    assert g.call("rerun_job", {"id": 7}, "t2").startswith("sent")
    assert g.call("rerun_job", {"id": 7}, "t2") == "needs_approval"
    g.CATALOG["list_runs"]["url"] = "https://other.test"
    assert g.call("list_runs", {}) == "definition_changed"
```

3. Xong khi lệnh sau báo `1 passed`:

```bash
uv run --no-project --with pytest pytest -q
```

4. Xoá hai dòng kiểm fingerprint trong `call` rồi chạy lại: test phải hỏng ở dòng cuối. Không hỏng thì test chưa kiểm đúng thứ.

## Đối chiếu với dự án của bạn

1. **Dự án có thật sự cần gateway không?** Đếm ứng dụng, server và người dùng trong `.mcp.json` và tài liệu. Ít thì giữ nguyên.
2. **Ai giữ khoá nào?** Tìm khoá rải trong cấu hình và máy cá nhân. Tốt: khoá tách theo môi trường, agent không có khoá production.
3. **Mỗi thao tác đã xếp vào đọc, ghi, phá huỷ chưa?** Chưa rõ thì coi là ghi.
4. **Settings có cho phép sẵn `mcp__<server>__*` cho server nào ghi được không?** Thu hẹp về tool đọc.
5. **Định nghĩa tool của server ngoài đổi thì có ai biết không?** Lưu mã băm danh sách tool và cảnh báo.
6. **Thao tác hàng loạt có người duyệt không, và agent có tự sửa được luật duyệt không?** Tách quyền nếu có.
7. **Đã có test cho lớp kiểm soát chưa?** Đổi đối số, dùng lại phiếu, đổi đích. Không có lớp kiểm soát riêng thì bỏ qua.

## Nguồn

- [Claude Code: MCP](https://code.claude.com/docs/en/mcp), kiểm 22/12/2026
- [Claude Code: permissions](https://code.claude.com/docs/en/permissions), kiểm 22/12/2026
- [Đặc tả MCP 2026-07-28, tools](https://modelcontextprotocol.io/specification/2026-07-28/server/tools), kiểm 22/12/2026
