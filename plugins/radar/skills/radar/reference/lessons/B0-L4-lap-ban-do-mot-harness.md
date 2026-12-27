---
id: "B0-L4"
title: "Giải phẫu một harness: lập bản đồ các lớp"
module: "B0"
level: "foundation"
minutes: 50
last_verified: "2026-12-18"
features: ["settings.json", "hooks", "subagents", "skills", "rules", "output styles", "statusline", "settings precedence"]
topics: ["harness-engineering"]
summary: "Vẽ bản đồ harness của dự án: mỗi lớp bảo đảm được gì, ai sở hữu từng file và bản cập nhật có thể đè gì."
---

# B0-L4 · Giải phẫu một harness: lập bản đồ các lớp

## Tóm tắt

- **Harness** (lớp bọc quanh model) gồm các lớp: chỉ dẫn, năng lực nạp theo yêu cầu, cưỡng chế, kết nối bên ngoài, phân phối và CI.
- CLAUDE.md và rules là lời dặn model đọc; `permissions` và hook trong settings là thứ Claude Code cưỡng chế.
- Hook chỉ chặn khi thoát mã 2; script hỏng theo cách khác thì hành động vẫn chạy.
- Mỗi file cần một chủ: file do gói dùng chung phát hành mà bị sửa tay sẽ lệch, và bản cập nhật có thể đè hoặc bị kẹt.
- Bản đồ nên sinh bằng lệnh đọc file thật, không chép con số từ tài liệu.

## Khi nào nên dùng

Lập bản đồ khi bạn nhận một dự án đã có `.claude/`, trước khi thêm plugin hay hook, trước khi cập nhật một bộ cấu hình dùng chung, hoặc khi agent làm điều không ai giải thích được. Câu hỏi cần trả lời: phần nào của hành vi được bảo đảm bằng code, phần nào nhờ model "nghe lời", và ai sở hữu file khi bản cập nhật tới. Dự án chỉ có một CLAUDE.md ngắn thì đọc thẳng file đó là đủ.

## Cơ chế

Thư mục `.claude/` là nơi Claude Code đọc cấu hình ([claude-directory](https://code.claude.com/docs/en/claude-directory), kiểm 18/12/2026):

- **Guidance** (chỉ dẫn, model đọc rồi tự quyết): `CLAUDE.md` và `rules/*.md`. Rule không có `paths:` nạp lúc bắt đầu phiên; rule có `paths:` nạp khi Claude đọc hoặc sửa file khớp. Trang nói thẳng rules "không được Claude Code cưỡng chế".
- **Enforced** (cưỡng chế): `settings.json` gồm `permissions` và `hooks`, "áp dụng dù Claude có làm theo hay không".
- **Năng lực nạp theo yêu cầu**: `skills/` (gọi bằng `/tên` hoặc khi Claude thấy khớp), `agents/` (mỗi subagent chạy trong context riêng), `output-styles/` (đọc lúc khởi động, sửa xong phải khởi động lại).

Thứ tự ưu tiên settings: `.claude/settings.local.json` cao hơn `.claude/settings.json`, và file này cao hơn `~/.claude/settings.json`; flag `--settings` và managed settings đứng trên cùng; các danh sách như `permissions.allow` được gộp chứ không ghi đè ([claude-directory](https://code.claude.com/docs/en/claude-directory), kiểm 18/12/2026). Hook cũng gộp từ nhiều nguồn (user, project, local, managed, plugin, frontmatter của skill và agent); cùng một handler khai ở nhiều file thì chỉ chạy một lần. Trang hooks liệt kê 35 sự kiện. Với sự kiện chặn được, exit code 2 là chặn và stderr thành lý do; mã khác là lỗi không chặn, hành động vẫn chạy ([hooks](https://code.claude.com/docs/en/hooks), kiểm 18/12/2026).

## Kỹ thuật

**1. Bảng lớp: bảo đảm được gì.** Đây là khung của chúng tôi để đọc một harness.

| Lớp | Ở đâu | Bảo đảm được | Không bảo đảm được |
|---|---|---|---|
| Chỉ dẫn | `CLAUDE.md`, `rules/` | Model được thấy lời dặn | Model làm theo |
| Skill | `skills/` | Quy trình có sẵn khi cần | Được chọn đúng lúc |
| Agent | `agents/` | Context riêng | Kết quả đúng |
| Hook | `settings.json`, script | Code chạy khi sự kiện và matcher khớp | Phủ đường đi khác; chặn khi script hỏng |
| Permissions | settings | Luật khớp thì được cưỡng chế | Lệnh viết cách khác |
| MCP | cấu hình server | Cách nối tool ngoài | Độ an toàn của dữ liệu trả về |
| Plugin | marketplace | Phân phối cả bộ | Hợp với dự án của bạn |
| CI | workflow | Kiểm tra nằm ngoài phiên agent | Điều nó không kiểm |

Quyền và đường vòng của luật: [B0-L3](B0-L3-he-thong-quyen-che-do-luat.md). MCP: [B4-L1](B4-L1-mcp-tu-ben-trong-transport-scope.md).

**2. Đọc settings như bảng định tuyến.** Tìm theo sự kiện và matcher trước, rồi mới mở script. Script không có dòng nào trỏ tới (settings, plugin, frontmatter) là hook chết. Đếm handler, không chỉ đếm file: một script dùng cho nhiều sự kiện thì sửa nó ảnh hưởng nhiều chỗ.

**3. Sinh bản đồ bằng script.** Lưu thành `map.cjs`, chạy `node map.cjs <thư-mục-dự-án>`. Nó chỉ đọc file cấu hình của dự án, không tính settings user, managed hay plugin.

```javascript
const fs = require('fs'), path = require('path');
const root = process.argv[2] ?? '.';
const at = p => path.join(root, p);
const list = d => fs.existsSync(at(d)) ? fs.readdirSync(at(d)) : [];
const json = f => fs.existsSync(at(f)) ? JSON.parse(fs.readFileSync(at(f), 'utf8')) : {};

console.log('CLAUDE.md:', fs.existsSync(at('CLAUDE.md')) ? 'có' : 'không');
for (const d of ['rules', 'skills', 'agents', 'output-styles', 'hooks'])
  console.log(`${d}:`, list(`.claude/${d}`).join(', ') || '-');
for (const f of ['.claude/settings.json', '.claude/settings.local.json']) {
  const s = json(f);
  for (const [event, groups] of Object.entries(s.hooks ?? {}))
    for (const g of groups)
      console.log(`${f} ${event} [${g.matcher ?? '*'}]: ${g.hooks.length} handler`);
  for (const k of ['deny', 'ask', 'allow'])
    console.log(`${f} ${k}: ${s.permissions?.[k]?.length ?? 0}`);
}
console.log('MCP:', Object.keys(json('.mcp.json').mcpServers ?? {}).join(', ') || '-');
console.log('CI:', list('.github/workflows').join(', ') || '-');
```

**4. Ghi chủ sở hữu và đường cập nhật.** File của gói dùng chung (plugin, template, bộ cấu hình của đội) là của người phát hành; file của bạn nằm riêng.

```mermaid
flowchart LR
  subgraph S["Của gói dùng chung: cập nhật có thể ghi đè"]
    S1["skill, agent, hook đi kèm"]
    S2["file settings do gói ghi"]
  end
  subgraph U["Của bạn"]
    U1["settings.local.json"]
    U2["CLAUDE.md, rules riêng"]
    U3["skill tên riêng"]
  end
  UPD["Bản cập nhật"] --> S
  EDIT["Sửa tay file của gói"] -. "drift: lệch bản phát hành" .-> S
```

**Drift** (lệch so với bản đã cài) khiến lần cập nhật sau hoặc đè mất sửa đổi, hoặc dừng lại, tuỳ công cụ: hãy đọc tài liệu của gói. Lời khuyên: đặt luật riêng ở `settings.local.json` (hoặc user settings nếu dùng cho mọi dự án), đặt tên skill có tiền tố của đội, commit trước khi cập nhật, xem trước thay đổi và đọc `git diff` sau đó. Đọc hook của gói trước khi tin: nó chạy bằng quyền của bạn.

**5. Trong lệnh hook, dùng `${CLAUDE_PROJECT_DIR}`** để không gãy khi shell đổi thư mục.

## Bẫy thường gặp

- **Coi hook là tường.** Hook lỗi với mã khác 2 thì hành động vẫn chạy. Cho script lỗi ghi log; điều quan trọng thêm luật `deny` và sandbox.
- **Cổng dựa vào sự hợp tác của model.** Nếu model tự tạo được điều kiện để qua cổng, cổng chỉ chống vô ý, không phải ranh giới bảo mật.
- **Nhiều hook gác một việc.** Khi một lời gọi bị từ chối, khó biết ai chặn. Cho mỗi thông báo chặn mang tên hook.
- **Chi phí cố định không ai thấy.** Rules và mô tả skill đi theo mọi phiên. Xem [B0-L2](B0-L2-context-window-va-ke-toan-token.md).
- **Bản đồ cũ.** Số skill, agent, hook đổi sau mỗi lần cập nhật. Chạy lại script, đừng tin con số trong tài liệu.

## Tự làm thử

1. Dựng một harness nhỏ trong thư mục nháp `~/claude-lab/harness`. Mọi lệnh ghi file đều nằm trong thư mục nháp này. Đừng chạy chúng ở thư mục nhà (`~`): ở đó `.claude/settings.json` là cài đặt thật của bạn.

```bash
mkdir -p ~/claude-lab/harness && cd ~/claude-lab/harness
git init && mkdir -p .claude/rules .claude/hooks .claude/skills/demo
echo 'Run tests before saying done.' > CLAUDE.md
echo 'process.exit(0)' > .claude/hooks/check.cjs
cat > ~/claude-lab/harness/.claude/settings.json <<'EOF'
{
  "permissions": { "deny": ["Bash(git reset --hard *)"] },
  "hooks": { "PreToolUse": [ { "matcher": "Bash", "hooks": [
    { "type": "command", "command": "node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/check.cjs\"" }
  ] } ] }
}
EOF
```

2. Lưu `map.cjs` ở mục Kỹ thuật vào thư mục này. Nếu mở cửa sổ Terminal mới, chạy `cd ~/claude-lab/harness` trước các bước sau.
3. Chạy `node map.cjs . > map.txt`, so từng dòng với file thật.
4. Đổi `check.cjs` thành `throw new Error('x')`, chạy `echo '{}' | node .claude/hooks/check.cjs; echo $?`. Ghi vào `ARCHITECTURE-MAP.md`: mã này có chặn không?
5. Viết tiếp `ARCHITECTURE-MAP.md` với các mục `## Chỉ dẫn`, `## Cưỡng chế`, `## Năng lực`, `## Quyền sở hữu`, `## Lời dặn cần thành luật`, kèm một sơ đồ mermaid.
6. Chạy `map.cjs` lên dự án thật của bạn và bổ sung những gì script không thấy (user settings, plugin).

**Xong khi** lệnh này in `XONG`:

```bash
cd ~/claude-lab/harness
grep -q 'PreToolUse \[Bash\]: 1 handler' map.txt && [ "$(grep -c '^## ' ARCHITECTURE-MAP.md)" -ge 5 ] && echo XONG
```

## Đối chiếu với dự án của bạn

1. **Quy tắc nào sai thì hậu quả nặng mà chỉ được dặn bằng chữ?** Đọc CLAUDE.md và rules. Tốt: mỗi cái có hook hoặc luật `deny`, hoặc CI kiểm. Quy ước phong cách thì để là chữ.
2. **Mọi hook trong settings có trỏ tới script đang tồn tại, và ngược lại?** Đối chiếu các `command` trong settings với file trong `.claude/hooks/`. Xoá hoặc đăng ký cái mồ côi; thư viện dùng chung thì không tính.
3. **Hook gác lỗi thì chuyện gì xảy ra?** Đọc nhánh xử lý lỗi. Tốt: có log và đội đã chọn rõ cho qua hay chặn. Hook chỉ để nhắc việc thì cho qua là ổn.
4. **File nào do gói bên ngoài sở hữu, và có ai sửa tay không?** Xem `git log` trên các file đó. Có thì chuyển phần riêng ra file của bạn. Không dùng gói thì bỏ qua.
5. **Trước khi cập nhật gói có cách xem trước và quay lại không?** Tốt: commit sạch, có bước xem trước, đọc diff. Thiếu thì viết thành quy trình ngắn.
6. **Cấu hình chung và cấu hình cá nhân đã tách chưa?** Xem `.gitignore` có `settings.local.json`. Đội một người thì ít cần.

## Nguồn

Kiểm ngày 18/12/2026:

- [Explore the .claude directory](https://code.claude.com/docs/en/claude-directory)
- [Hooks](https://code.claude.com/docs/en/hooks)
