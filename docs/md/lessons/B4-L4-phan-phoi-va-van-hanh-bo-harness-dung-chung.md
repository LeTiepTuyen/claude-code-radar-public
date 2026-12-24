---
id: "B4-L4"
title: "Phân phối và vận hành một bộ harness dùng chung"
module: "B4"
level: 5
minutes: 40
last_verified: "2026-12-19"
features: ["plugin versioning", "marketplace auto-update", "plugin dependencies", "plugin cache"]
topics: ["plugins-and-distribution"]
summary: "Chọn giữa chép file vào repo và plugin, đặt chiến lược phiên bản, kênh phát hành và phát hiện file bị sửa tay."
---

# B4-L4 · Phân phối và vận hành một bộ harness dùng chung

## Tóm tắt

- Chép file vào repo cho phép tuỳ biến sâu nhưng sinh **drift** (bản đang dùng lệch bản gốc); plugin cho bản sao theo phiên bản, sửa tay là mất.
- Ghi `version` rồi đẩy commit mà không đổi chuỗi thì người dùng không nhận gì.
- `plugin.json` thắng entry marketplace khi cả hai có `version`; chỉ ghi ở một chỗ.
- Giữ người dùng ở một bản bằng `ref`, `sha`, `#<ref>` hoặc range trong `dependencies`.
- Tự cập nhật tắt cho phần lớn marketplace ngoài marketplace chính thức của Anthropic.

## Khi nào nên dùng

Bài này dành cho lúc bộ **harness** (CLAUDE.md, skill, hook, agent quanh model) đã được dùng ngoài máy của bạn. Ba tháng sau khi chia sẻ, ba máy chạy ba phiên bản, một người sửa tay một file cho kịp hạn, và không ai biết bản nào đúng. Lúc đó cần trả lời: phiên bản là gì, ai được đổi, lệch thì phát hiện bằng cách nào.

Plugin hợp khi nhiều repo hay nhiều máy dùng chung. Chép file vào `.claude/` hợp khi một repo cần tuỳ biến sâu. Chỉ có một repo thì git đã đủ, chưa cần kênh phát hành.

## Cơ chế

### Hai mô hình

| Trục | Chép file vào repo | Plugin qua marketplace |
|---|---|---|
| Nơi file nằm | `.claude/` của repo | Cache theo từng version |
| Sửa tay | Được, git thấy diff | Mất khi cập nhật; sửa nguồn rồi đổi version |
| Phát hiện lệch so với gốc | Phải tự lưu mã băm | So version đã tính; không dò sửa tay |
| Ghim | Git | `ref`, `sha`, `#<ref>`, `dependencies` |

### Plugin sống ở ba nơi

Plugin từ marketplace được khai báo trong settings, tải xuống `~/.claude/plugins/`, rồi nạp vào phiên. `installed_plugins.json` ghi `scope`, `installPath`, `version`; file thật nằm ở `cache/<marketplace>/<plugin>/<version>/`. Vì vậy `${CLAUDE_PLUGIN_ROOT}` đổi theo version; bản cũ bị đánh dấu `.orphaned_at` và dọn sau ít nhất 14 ngày. Plugin nạp bằng `--plugin-dir`, hoặc từ marketplace thêm bằng đường dẫn cục bộ, được nạp tại chỗ và thấy sửa đổi ở lần khởi động kế, không cần đổi version ([plugin loading](https://code.claude.com/docs/en/plugins/loading), kiểm 19/12/2026).

### Phiên bản được tính thế nào

```mermaid
flowchart TD
  B{"plugin.json có version"} -->|"có"| V1["dùng chuỗi đó"]
  B -->|"không"| C{"entry marketplace có version"}
  C -->|"có"| V2["dùng chuỗi của entry"]
  C -->|"không"| D{"nguồn là git"}
  D -->|"phải"| V3["12 ký tự đầu của commit SHA"]
  D -->|"npm hoặc thư mục không git"| V4["unknown"]
```

Chỉ khi version đã tính khác bản trong cache thì bản mới mới được tải ([plugin loading](https://code.claude.com/docs/en/plugins/loading), kiểm 19/12/2026). Ghi version ở cả hai chỗ là bẫy: `plugin.json` thắng không cảnh báo, chỉ `claude plugin validate` báo lệch ([host marketplace](https://code.claude.com/docs/en/plugins/host-marketplace), kiểm 19/12/2026).

### Cập nhật, kênh và ghim

Cập nhật nền mặc định bật cho marketplace chính thức của Anthropic, tắt cho phần lớn marketplace khác; người dùng bật trong `/plugin`, hoặc admin đặt `autoUpdate` ở managed settings. Phiên tương tác chờ ngẫu nhiên tới 10 phút sau tin nhắn đầu. `DISABLE_AUTOUPDATER=1`, `DISABLE_UPDATES=1` hay `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1` tắt cả lượt trừ khi có `FORCE_AUTOUPDATE_PLUGINS=1`. Hook và MCP server của plugin vừa đổi vẫn dùng đường dẫn cũ tới khi `/reload-plugins` ([plugin loading](https://code.claude.com/docs/en/plugins/loading), kiểm 19/12/2026).

Giữ người dùng ở một bản bằng `ref` hoặc `sha` trên entry git, hậu tố `#<ref>` khi thêm marketplace, hoặc hai marketplace khác tên trỏ hai nhánh làm kênh stable và latest ([host marketplace](https://code.claude.com/docs/en/plugins/host-marketplace), kiểm 19/12/2026).

Phụ thuộc khai trong `dependencies` với range semver như `~2.1.0`, phân giải theo git tag `<tên-plugin>--v<phiên-bản>`; `claude plugin tag --push` tạo tag sau khi kiểm hợp lệ, cây sạch và version khớp. Phụ thuộc chéo marketplace mặc định bị chặn trừ khi liệt kê trong `allowCrossMarketplaceDependenciesOn` ([plugin dependencies](https://code.claude.com/docs/en/plugins/dependencies), kiểm 19/12/2026). Cấu trúc manifest: [B4-L3](B4-L3-plugin-cau-truc-manifest-marketplace.md).

## Kỹ thuật

**1. Chọn một chiến lược version và ghi vào README.** Hoặc bump tay (dễ kiểm soát, dễ quên), hoặc bỏ `version` (mỗi commit là một bản). Đừng trộn.

**2. Chạy `claude plugin validate` trước mỗi lần đẩy.** Nó bắt lệch version, đường dẫn có `..`, tên sai quy tắc ([create marketplace](https://code.claude.com/docs/en/plugins/create-marketplace), kiểm 19/12/2026).

**3. Tag bằng lệnh:** `claude plugin tag --dry-run`, rồi `--push`.

**4. Kênh stable và latest:** mỗi kênh một marketplace, một `ref` và một version riêng. Ref di chuyển mà version đứng yên thì người dùng vẫn ở bản cache ([host marketplace](https://code.claude.com/docs/en/plugins/host-marketplace), kiểm 19/12/2026).

**5. Với file chép vào repo, muốn biết ai đã sửa thì lưu mã băm lúc chép.** Trước khi chép đè bản mới, chạy lệnh kiểm; file nào báo khác thì xem diff rồi mới quyết.

```bash
find .claude/skills -type f | sort | xargs shasum -a 256 > harness.sha256
shasum -a 256 -c harness.sha256 --quiet
```

**6. Mang theo giấy phép.** Skill mượn từ mã mở cần đi cùng `LICENSE` và `NOTICE` của nó, kèm ghi chú file nào đã sửa. Lập một dòng cho mỗi skill: nguồn, giấy phép, sửa hay chép nguyên.

## Bẫy thường gặp

- **Tưởng đã cập nhật.** Quên đổi `version`, người dùng im lặng ở bản cũ. Kiểm bằng `claude plugin list` trước khi tin.
- **Sửa file trong cache.** Sửa nguồn rồi phát hành.
- **Phụ thuộc trần.** Nhận mọi bản mới; một bản đổi tên MCP tool làm gãy tất cả ([plugin dependencies](https://code.claude.com/docs/en/plugins/dependencies), kiểm 19/12/2026).
- **Bật tự cập nhật cho nguồn chưa tin cậy.** Hook và MCP bạn đã rà có thể đổi. Tắt cho tới khi có người duyệt bản mới.
- **Trùng tên skill giữa file trong repo và plugin.** Skill của plugin có tiền tố, như `/my-first-plugin:hello` ([create marketplace](https://code.claude.com/docs/en/plugins/create-marketplace), kiểm 19/12/2026); khi chuyển sang plugin, xoá bản chép cũ.

## Tự làm thử

Không lệnh nào dưới đây cài plugin hay đổi settings.

1. `mkdir -p dist-lab/skills/hello dist-lab/mp/.claude-plugin dist-lab/mp/plugins/demo/.claude-plugin dist-lab/mp/plugins/demo/skills/hello && cd dist-lab`
2. Lập mốc cho bản chép:
   ```bash
   printf '%s\n' '---' 'name: hello' 'description: Say hello.' '---' '' 'Say hello.' > skills/hello/SKILL.md
   find skills -type f | sort | xargs shasum -a 256 > baseline.sha256
   ```
3. Giả lập sửa tay: `echo "local edit" >> skills/hello/SKILL.md`, rồi `shasum -a 256 -c baseline.sha256`. Phải thấy `FAILED`.
4. Dựng plugin và marketplace:
   ```bash
   cp skills/hello/SKILL.md mp/plugins/demo/skills/hello/
   echo '{"name":"demo","version":"0.1.0","description":"Demo","author":{"name":"me"}}' > mp/plugins/demo/.claude-plugin/plugin.json
   echo '{"name":"demo-lab","description":"Lab","owner":{"name":"me"},"plugins":[{"name":"demo","source":"./plugins/demo"}]}' > mp/.claude-plugin/marketplace.json
   claude plugin validate ./mp
   ```
5. Gây bẫy: thêm `"version":"9.9.9"` vào entry `demo`, chạy lại `validate`, đọc cảnh báo, rồi xoá.
6. Xem trước tag:
   ```bash
   git -C mp init -q && git -C mp add . && git -C mp commit -qm init
   (cd mp/plugins/demo && git remote add origin . && claude plugin tag --dry-run)
   ```

Xong khi lệnh sau in ra `OK`:

```bash
claude plugin validate ./mp >/dev/null && ! shasum -a 256 -c baseline.sha256 >/dev/null 2>&1 && (cd mp/plugins/demo && claude plugin tag --dry-run) | grep -q 'demo--v0.1.0' && echo OK
```

## Đối chiếu với dự án của bạn

1. **Harness đến từ đâu?** Xem `.claude/`, `enabledPlugins` và README. Tốt: mỗi thành phần có nguồn rõ. File tự viết cho một repo thì để nguyên.
2. **Có bản chép nào ở nhiều repo đã lệch nhau không?** So bằng `diff`. Có thì gói thành plugin; khác biệt chủ ý thì ghi lại lý do.
3. **File nhận từ nơi khác có mã băm gốc không?** Thiếu mà hay cập nhật từ nguồn thì thêm. Không bao giờ cập nhật thì không cần.
4. **Mỗi plugin mình phát hành dùng chiến lược version nào?** Mở `plugin.json` và entry. Tốt: chỉ một chỗ ghi, có quy tắc trong README.
5. **CI có chạy `claude plugin validate` không?** Chỉ cần ở repo plugin.
6. **Phụ thuộc có range và tag không?** Thiếu thì thêm.
7. **Marketplace nào đang tự cập nhật?** Xem `/plugin`. Nguồn không ai review thì tắt.
8. **Skill mượn mã mở có kèm giấy phép không?** Thiếu thì bổ sung trước khi chia sẻ.

## Nguồn

- [Plugin loading, cache, version, auto-update](https://code.claude.com/docs/en/plugins/loading), kiểm 19/12/2026
- [Host và duy trì marketplace](https://code.claude.com/docs/en/plugins/host-marketplace), kiểm 19/12/2026
- [Plugin dependencies](https://code.claude.com/docs/en/plugins/dependencies), kiểm 19/12/2026
- [Create a marketplace](https://code.claude.com/docs/en/plugins/create-marketplace), kiểm 19/12/2026
