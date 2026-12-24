---
id: "B4-L3"
title: "Plugin: cấu trúc, manifest, marketplace, bảo mật"
module: "B4"
level: 5
minutes: 45
last_verified: "2026-12-19"
features: ["plugin manifest", "plugin dependencies", "marketplace.json", "claude plugin validate", "plugin install scopes", "plugin security review"]
topics: ["plugins-and-distribution", "permissions-and-safety"]
summary: "Đóng gói skill, hook, MCP thành plugin, dựng marketplace có phụ thuộc phiên bản và rà một plugin lạ trước khi cài."
---

# B4-L3 · Plugin: cấu trúc, manifest, marketplace, bảo mật

## Tóm tắt

- Mọi thành phần nằm ở gốc **plugin** (gói cài đặt), không nằm trong `.claude-plugin/`.
- Plugin có hai tên: tên entry trong marketplace là mã cài, `name` trong manifest là tiền tố; hãy để chúng trùng nhau.
- Đặt `version` là ghim: người dùng không nhận bản sửa cho tới khi chuỗi đó đổi.
- Hook, monitor, MCP và LSP của plugin chạy ngoài sandbox, nên rà mã là việc bắt buộc.
- Commit mục plugin vào settings của project chỉ bật nó, không tải về máy đồng đội.

## Khi nào nên dùng

Plugin đáng làm khi nhiều người hoặc nhiều repo cần cùng một bộ skill, agent, hook, MCP server và cập nhật cùng lúc. Một repo và một người thì thư mục `.claude/` là đủ. Cái giá của plugin: phải quản phiên bản, và ai cài nó là cho một gói mã chạy với quyền của mình.

## Cơ chế

```mermaid
flowchart LR
  MP["marketplace.json: danh mục"] -->|"entry: tên là mã cài"| P["plugin.json: tên là tiền tố"]
  P --> C["skills/, hooks/, .mcp.json, bin/"]
  P -->|"dependencies"| MP
```

### Manifest và bố cục

Manifest là `.claude-plugin/plugin.json` và là tuỳ chọn: thiếu nó thì thành phần vẫn nạp theo bố cục chuẩn, tên lấy từ marketplace hoặc tên thư mục. Chỉ `name` là bắt buộc, nên dùng kebab-case; mọi thành phần được đặt tiền tố bằng tên đó (agent `reviewer` trong plugin `deploy-tools` thành `deploy-tools:reviewer`). Vị trí mặc định: `skills/<tên>/SKILL.md`, `commands/`, `agents/`, `hooks/hooks.json`, `.mcp.json`, `.lsp.json`, `output-styles/`, và `bin/` (vào `PATH` của Bash tool khi plugin bật). `CLAUDE.md` ở gốc plugin không được nạp làm context ([manifest](https://code.claude.com/docs/en/plugins-reference), kiểm 19/12/2026).

Khai trường trong manifest có lúc là thay, có lúc là thêm (cùng trang, kiểm 19/12/2026):

| Kiểu | Trường | Hệ quả |
|---|---|---|
| Thay mặc định | `commands`, `agents`, `outputStyles` | Thư mục mặc định ngừng được quét |
| Cộng thêm | `skills` | `skills/` vẫn quét, thư mục khai thêm nạp cùng |
| Gộp | `hooks`, `mcpServers`, `lspServers` | File mặc định nạp trước, phần trong manifest gộp vào |

Đường dẫn thành phần phải bắt đầu bằng `./`, nằm trong gốc plugin và tồn tại; `..` bị từ chối. `${CLAUDE_PLUGIN_ROOT}` trỏ tới bản đã cài và **đổi khi cập nhật**; `${CLAUDE_PLUGIN_DATA}` (`~/.claude/plugins/data/<id>/`) giữ qua các lần cập nhật, nên `node_modules` hay cache đặt ở đó. Hai biến này không có trong môi trường của lệnh Claude chạy qua Bash tool (cùng trang, kiểm 19/12/2026).

`version` không bị kiểm theo semver, nhưng đặt nó nghĩa là ghim; bỏ nó thì commit mới nào cũng thành bản mới. `claude plugin validate ./thư-mục` là phép kiểm chính thức; `--strict` biến cảnh báo (khoá lạ ở cấp trên, tên không kebab-case, thiếu `version` hay `description`) thành lỗi. Tên bắt đầu bằng `claude-`, `anthropic-`, `cc-plugin-` hoặc đúng `claude`, `claude-code` bị báo lỗi (cùng trang, kiểm 19/12/2026).

### Marketplace

**Marketplace** (danh mục plugin) là thư mục có `.claude-plugin/marketplace.json` với `name`, `owner`, `plugins`; mỗi entry cần `name` và `source`. `source` là đường dẫn tương đối từ gốc marketplace, hoặc đối tượng `github`, `git-subdir`, `url`, `archive`, `npm`, `command`. Cài bằng `<entry>@<marketplace>`; cài theo tên manifest khi hai tên lệch thì báo "not found". `validate` bắt `..` nhưng không bắt thư mục không tồn tại, lỗi đó chỉ lộ lúc cài ([marketplaces](https://code.claude.com/docs/en/plugin-marketplaces), kiểm 19/12/2026).

`claude plugin marketplace add ./my-marketplace` thêm từ máy; đường dẫn tương đối phải bắt đầu bằng `./`, nếu không bị đọc thành `owner/repo` của GitHub. Nguồn git ghim được bằng `#ref`. Với marketplace cục bộ có entry đường dẫn tương đối, sửa file có hiệu lực ở phiên sau hoặc `/reload-plugins`; người cài từ bản host nhận bản sao trong cache ([marketplaces](https://code.claude.com/docs/en/plugin-marketplaces), [install](https://code.claude.com/docs/en/discover-plugins), kiểm 19/12/2026).

### Phụ thuộc

`dependencies` nhận `"tên"`, `"tên@marketplace"` hoặc `{ "name", "version", "marketplace" }`, với `version` là semver range; range không khớp bản tiền phát hành trừ khi có hậu tố như `^2.0.0-0`. Cài plugin thì phụ thuộc được cài và bật cùng phạm vi; gỡ thì phụ thuộc ở lại tới khi `claude plugin prune`. Với nguồn git, range phân giải theo tag `<tên-plugin>--v<phiên-bản>` (`claude plugin tag --push` tạo tag này); với đường dẫn tương đối trong thư mục không phải git, nội dung hiện tại được cài và kiểm lại lúc nạp, nên plugin phụ thuộc bị tắt thay vì không cài được. Phụ thuộc chéo marketplace không tự cài, trừ khi marketplace gốc liệt kê đích trong `allowCrossMarketplaceDependenciesOn` ([dependencies](https://code.claude.com/docs/en/plugins/dependencies), [install](https://code.claude.com/docs/en/discover-plugins), kiểm 19/12/2026).

### Phạm vi cài và cập nhật

Ba phạm vi: user (`~/.claude/settings.json`), project (`.claude/settings.json`) và local (`.claude/settings.local.json`); local thắng project, project thắng user. Mỗi người vẫn phải chạy `claude plugin install <tên>@<marketplace> --scope project` một lần. Tự cập nhật mặc định bật cho marketplace chính thức, tắt cho hầu hết marketplace khác ([install](https://code.claude.com/docs/en/discover-plugins), kiểm 19/12/2026).

### Bảo mật

Plugin có thể chạy mã tuỳ ý với quyền người dùng: hook là lệnh shell, monitor chạy nền, MCP stdio là tiến trình, `bin/` vào `PATH`; skill và agent đi vào context như chỉ dẫn. Permission rule và sandbox phủ tool call của Claude, **không** phủ mã plugin tự chạy ([security](https://code.claude.com/docs/en/plugins/security), kiểm 19/12/2026).

## Kỹ thuật

**1. Rà trước khi cài**, theo bốn bước trang chính thức khuyên (cùng trang, kiểm 19/12/2026): `claude plugin marketplace list` xem nguồn; xem ngăn "Will install" trong `/plugin`; đọc `hooks/hooks.json`, `.mcp.json`, `bin/`; và `claude --plugin-dir <thư mục> plugin details <tên>` để in "Component inventory" mà không mở phiên.

**2. Phát triển bằng `--plugin-dir`, chưa cài.** `claude --plugin-dir ./a --plugin-dir ./b` nạp cả hai cho một phiên, và bản cục bộ thoả phụ thuộc mà không cần `version` ([dependencies](https://code.claude.com/docs/en/plugins/dependencies), kiểm 19/12/2026).

**3. Gói theo vai trò bằng bundle.** Plugin chỉ có `name` và `dependencies` vẫn hợp lệ: một lệnh cài đủ bộ cho một vai trò, còn từng phần vẫn bật tắt riêng (cùng trang, kiểm 19/12/2026). Mỗi phần tốn context thế nào: [B1-L3](B1-L3-ngan-sach-metadata-skill-mcp-plugin.md).

**4. Đặt `claude plugin validate --strict` vào CI** của repo plugin, và giữ tên entry trùng tên manifest.

**5. Với marketplace nội bộ,** để tự cập nhật tắt cho tới khi có quy trình review. File bạn đã rà có thể đổi sau khi cập nhật.

## Bẫy thường gặp

- **Đặt thành phần trong `.claude-plugin/`.** Nó im lặng không nạp. Xem "Component inventory".
- **Lệch tên.** `validate` xanh mà cài theo tên quen thì "not found".
- **Phụ thuộc không ràng buộc.** Phụ thuộc đổi tên một tool MCP là plugin của bạn hỏng với mọi người cập nhật ([dependencies](https://code.claude.com/docs/en/plugins/dependencies), kiểm 19/12/2026).
- **Skill "biến mất" ở máy đồng đội.** Settings đã bật nhưng plugin chưa được cài. Ghi lệnh cài vào README.
- **Coi permission rule là rào cho hook.** Rule không chặn mã hook. Phải đọc hook.
- **Chi tiết cache và auto-update** ở trang `plugins/loading` chưa được đọc cho bài này: chưa kiểm chứng.

## Tự làm thử

Các bước 1 đến 5 không cài gì; bước 6 cài vào user scope, bước 8 gỡ.

1. `mkdir -p plugin-lab/.claude-plugin plugin-lab/plugins/api-core/.claude-plugin plugin-lab/plugins/api-core/skills/triage plugin-lab/plugins/api-report/.claude-plugin plugin-lab/plugins/api-report/hooks && cd plugin-lab`
2. Hai manifest và một skill:
   ```bash
   echo '{"name":"api-core","version":"1.0.0","description":"Triage failed tests","author":{"name":"me"}}' > plugins/api-core/.claude-plugin/plugin.json
   echo '{"name":"api-report","version":"0.1.0","description":"Export reports","author":{"name":"me"},"dependencies":[{"name":"api-core","version":"^1.0"}]}' > plugins/api-report/.claude-plugin/plugin.json
   printf '%s\n' '---' 'name: triage' 'description: Triage a failed API test from its log.' '---' '' 'Quote the error line first.' > plugins/api-core/skills/triage/SKILL.md
   ```
3. Một hook để có thứ cho bước rà, và marketplace:
   ```bash
   echo '{"hooks":{"PostToolUse":[{"matcher":"Write","hooks":[{"type":"command","command":"echo written"}]}]}}' > plugins/api-report/hooks/hooks.json
   echo '{"name":"api-lab","description":"Lab","owner":{"name":"me"},"plugins":[{"name":"api-core","source":"./plugins/api-core"},{"name":"api-report","source":"./plugins/api-report"}]}' > .claude-plugin/marketplace.json
   ```
4. Kiểm: `claude plugin validate .` rồi `claude plugin validate ./plugins/api-report --strict`, đến khi cả hai in `Validation passed`. Dòng ✘ về README và LICENSE chỉ dành cho việc nộp lên plugin directory.
5. Rà như người ngoài: `claude --plugin-dir ./plugins/api-core --plugin-dir ./plugins/api-report plugin details api-report`, rồi `cat plugins/api-report/hooks/hooks.json`.
6. **Cài:** `claude plugin marketplace add ./` rồi `claude plugin install api-report@api-lab`.
7. Chạy `claude plugin list`: cả `api-report` và `api-core` phải có mặt.
8. Dọn: `claude plugin uninstall api-report@api-lab --prune`, rồi `claude plugin marketplace remove api-lab`.

Xong khi, trước bước 8, lệnh sau in ra `OK`:

```bash
claude plugin validate . && [ "$(claude plugin list | grep -c '@api-lab')" -eq 2 ] && echo OK
```

## Đối chiếu với dự án của bạn

1. **Project đang bật plugin nào, từ nguồn nào?** Mở `.claude/settings.json`, chạy `claude plugin list` và `claude plugin marketplace list`. Tốt: biết chủ của từng nguồn. Plugin chính thức không cần soi từng file.
2. **Ai đã đọc hook, `.mcp.json`, `bin/` của chúng?** Tốt: có ghi chép rà. Chưa có thì chạy `plugin details` rồi đọc.
3. **Người mới có cài đủ plugin không?** Tìm lệnh cài trong README. Thiếu thì thêm. Repo một người thì bỏ qua.
4. **Skill trong `.claude/` có bị chép sang repo khác không?** Bản chép đã lệch nhau thì gói thành plugin; chỉ một nơi dùng thì để nguyên.
5. **Manifest có `name`, `version`, `description` và qua `--strict` trong CI không?** Chỉ áp dụng khi bạn phát hành plugin.
6. **Phụ thuộc có range và tag phát hành không?** Đọc `dependencies`. Thiếu thì thêm `^` hoặc `~` và tag.
7. **Marketplace ngoài có tự cập nhật không?** Nếu có mà không ai review bản mới, tắt đi.

## Nguồn

- [Plugin manifest reference](https://code.claude.com/docs/en/plugins-reference), kiểm 19/12/2026
- [Create a marketplace](https://code.claude.com/docs/en/plugin-marketplaces), kiểm 19/12/2026
- [Install and manage plugins](https://code.claude.com/docs/en/discover-plugins), kiểm 19/12/2026
- [Plugin dependencies](https://code.claude.com/docs/en/plugins/dependencies), kiểm 19/12/2026
- [Plugin security and trust](https://code.claude.com/docs/en/plugins/security), kiểm 19/12/2026
