---
id: "B0-L2"
title: "Context window và kế toán token"
module: "B0"
level: "foundation"
minutes: 45
last_verified: "2026-12-18"
features: ["context window", "/context", "prompt caching", "auto-compaction", "subagents", "skill listing budget", "MCP tool search"]
topics: ["context-and-tokens", "token-optimization"]
summary: "Đọc được context đến từ đâu, đo token từng request, và tránh các thao tác làm mất cache giữa phiên."
---

# B0-L2 · Context window và kế toán token

## Tóm tắt

- Model không nhớ gì giữa hai request, nên mọi thứ trong context được gửi và tính lại ở mỗi lượt.
- Prompt caching khớp theo phần đầu request: đổi một chỗ thì mọi thứ phía sau phải ghi lại.
- Đổi model giữa phiên làm mất cache; sửa file trong repo thì không.
- Kết quả tool dài và lịch sử hội thoại là những phần dễ phình nhanh; lọc tại nguồn hoặc giao cho subagent.
- Số thật lấy từ `/context` và transcript, không đoán.

## Khi nào nên dùng

**Harness** (khung chỉ dẫn, công cụ và kiểm tra quanh agent) càng được chia sẻ thì mỗi dòng CLAUDE.md, mỗi mô tả skill, mỗi đoạn chữ hook chèn vào càng bị trả tiền nhiều lần. Cần kế toán token khi hạn mức cạn sớm mà không rõ vì sao, khi dự án có log hay báo cáo test cồng kềnh, hoặc trước khi thêm plugin, MCP server, rules mới.

## Cơ chế

**Context window** (tổng token model nhìn thấy trong một request) không phải bộ nhớ. Mỗi **request** (một lần gọi API) gửi lại system prompt, ngữ cảnh dự án và toàn bộ lịch sử. **Prompt caching** (lưu phần đầu request đã xử lý để lần sau đọc lại rẻ) khớp chính xác theo **prefix** (đoạn đầu). Thứ tự đi từ phần tĩnh nhất (system prompt, định nghĩa tool) qua CLAUDE.md, rules, auto memory, đến phần đổi mỗi lượt (hội thoại, kết quả tool, chữ do hook chèn) ([prompt caching](https://code.claude.com/docs/en/prompt-caching), kiểm 18/12/2026).

Gõ `/context` để xem phân rã theo nhóm ([desktop](https://code.claude.com/docs/en/desktop), kiểm 18/12/2026). Sáu khối cần giải thích được:

| Khối | Vào khi nào, lớn cỡ nào | Nguồn (kiểm 18/12/2026) |
|---|---|---|
| **System prompt** (chỉ dẫn nền) và tool có sẵn | Từ request đầu; đổi theo phiên bản | [prompt caching](https://code.claude.com/docs/en/prompt-caching) |
| CLAUDE.md, rules, **auto memory** (ghi chú Claude tự lưu) | Đầu phiên; rules không có `paths` luôn được nạp; `MEMORY.md` lấy 200 dòng hoặc 25KB đầu | [memory](https://code.claude.com/docs/en/memory) |
| Mô tả **skill** | Ngân sách 1% context window; mỗi mục cắt ở 1.536 ký tự; tràn thì skill ít dùng mất mô tả trước | [skills](https://code.claude.com/docs/en/skills) |
| Tool **MCP** | **Tool search** (hoãn nạp định nghĩa) bật mặc định: đầu phiên chỉ có tên tool và hướng dẫn server, cắt ở 4.096 ký tự | [mcp](https://code.claude.com/docs/en/mcp) |
| Lịch sử hội thoại | Tăng mỗi lượt, gồm cả chữ hook chèn | [features overview](https://code.claude.com/docs/en/features-overview) |
| Kết quả tool | Nằm lại tới khi compact hoặc bị Claude Code dọn | [costs](https://code.claude.com/docs/en/costs) |

Sonnet 5 trở lên và Opus 4.7 trở lên mặc định có cửa sổ 1M. Với các model này, **auto-compaction** (tự tóm tắt hội thoại cũ) mặc định tính trên cửa sổ 400K và chạy ở khoảng 367K; scheduled task của Desktop dùng 1M ([model config](https://code.claude.com/docs/en/model-config), kiểm 18/12/2026).

**Đổi gì thì mất cache** ([prompt caching](https://code.claude.com/docs/en/prompt-caching), kiểm 18/12/2026):

| Mất cache | Giữ cache |
|---|---|
| Đổi model (mỗi model một cache) | Sửa file trong repo |
| Đổi **effort** (mức suy nghĩ), trừ Sonnet 5.5+, Opus 5.5+, Haiku 5.5, Fable 5.1+ khi dùng gói thuê bao hoặc API key | Sửa CLAUDE.md gốc (bản mới chỉ có hiệu lực sau `/clear`, `/compact` hoặc khởi động lại) |
| Bật tắt fast mode, nâng phiên bản | Đổi permission mode hay output style, gọi skill |
| Khi tool search tắt: thêm bớt server MCP, chặn hẳn một tool | `/rewind`, spawn subagent |
| `/compact` (lớp hội thoại và dự án dựng lại) | |

**TTL** (thời gian sống của cache, tính lại mỗi lần trúng): gói thuê bao trong hạn mức dùng 1 giờ cho hội thoại chính, 5 phút cho subagent; API key mặc định 5 phút. So với giá input gốc, ghi cache tốn 1,25 lần (5 phút) hoặc 2 lần (1 giờ), đọc tốn 0,1 lần, riêng Opus và Sonnet 5.5, 5.6 là 0,05 lần ([giá cache](https://platform.claude.com/docs/en/build-with-claude/prompt-caching), kiểm 22/12/2026).

Phép tính của chúng tôi theo giá API (cách gói Pro trừ hạn mức: chưa kiểm chứng), với 150.000 token trên model đọc 0,05: lượt cache ấm tốn 7.500 token quy đổi; lượt ngay sau khi đổi sang model cùng hệ số phải ghi lại với TTL 1 giờ, tốn 300.000, gấp 40 lần.

**Subagent** (agent con có context riêng) không đọc cache của cha và chỉ trả tóm tắt về. Nó vẫn nạp CLAUDE.md và git status, trừ hai agent có sẵn Explore và Plan ([features overview](https://code.claude.com/docs/en/features-overview), kiểm 18/12/2026). Sau compact, phần nạp đầu phiên quay lại; rules có `paths` và chữ hook chèn bị tóm tắt cùng hội thoại ([context window](https://code.claude.com/docs/en/context-window), kiểm 18/12/2026). Xem [B7-L1](B7-L1-compact-va-khoi-phuc.md).

## Kỹ thuật

```mermaid
flowchart TD
  A["Context đang phình"] --> B{"Đang đi sai hướng?"}
  B -->|"Có"| C["rewind về prefix đã cache"]
  B -->|"Không"| D{"Việc kế tiếp liên quan?"}
  D -->|"Có"| E["compact kèm yêu cầu giữ gì"]
  D -->|"Không"| F["clear, không tốn request tóm tắt"]
  A --> G{"Đọc log lớn?"}
  G -->|"Có"| H["Giao subagent hoặc lọc bằng script"]
```

1. **Chốt model và effort đầu phiên.** Cần model khác cho việc con thì giao subagent có `model` riêng. Skill khai `model:` khác model phiên, chạy trong hội thoại chính, là một lần đổi model ([prompt caching](https://code.claude.com/docs/en/prompt-caching), kiểm 18/12/2026).
2. **Compact giữa hai việc, khi cache còn ấm,** kèm yêu cầu giữ gì: `/compact giữ danh sách test fail`. Việc không liên quan thì `/clear` ([costs](https://code.claude.com/docs/en/costs), kiểm 18/12/2026).
3. **Lọc đầu ra lớn trước khi nó vào context,** giữ đường dẫn file gốc để không giấu lỗi:

```bash
grep -nE "ERROR|FAIL" app.log | head -n 30; echo "log đầy đủ: $PWD/app.log"
```

4. **CLAUDE.md dưới 200 dòng.** `@import` không giảm token; comment HTML dạng khối bị cắt trước khi nạp, hợp để ghi chú cho người ([memory](https://code.claude.com/docs/en/memory), kiểm 18/12/2026). Xem [B1-L1](B1-L1-claude-md-rules-va-pham-vi.md).
5. **Hook chèn chữ thì chèn ít và không lặp:** trỏ đường dẫn thay vì chép cả file. Chữ chèn nối vào cuối nên không phá prefix, nhưng được gửi lại mãi. Xem [B1-L2](B1-L2-bom-context-bang-hook.md) và [B1-L3](B1-L3-ngan-sach-metadata-skill-mcp-plugin.md).

## Bẫy thường gặp

- **Tưởng câu "chỉ dùng khi..." ở đầu file là điều kiện nạp.** Đó chỉ là lời dặn model; rules không có frontmatter `paths` vào context ở mọi phiên. Muốn bỏ một file rules mà không sửa nó, thử `claudeMdExcludes` trong `.claude/settings.local.json` ([memory](https://code.claude.com/docs/en/memory), kiểm 18/12/2026).
- **Thanh phần trăm có hai nghĩa.** `used_percentage` của statusline từ v2.1.336 đo theo cửa sổ auto-compact ([statusline](https://code.claude.com/docs/en/statusline), kiểm 18/12/2026), nên compact xảy ra khi thanh khoảng 92% (367K trên 400K, phép tính của chúng tôi). Script tự tính phải nói rõ chia cho cái gì.
- **Chữ hook chèn không sống nguyên qua compact.** Nó bị tóm tắt cùng hội thoại. Lời khuyên của chúng tôi: phần nào cần giữ thì chèn lại ở hook `SessionStart` có nguồn `compact`.
- **Cửa sổ nhỏ làm mất mô tả skill.** Ngân sách 1% là khoảng 10.000 token trên 1M nhưng chỉ khoảng 2.000 trên 200K (phép tính của chúng tôi). Hàng Skills trong `/context` báo kích thước sau khi áp ngân sách ([skills](https://code.claude.com/docs/en/skills), kiểm 18/12/2026).

## Tự làm thử

**Transcript** (bản ghi phiên, file JSONL) có định dạng nội bộ, đổi theo phiên bản ([sessions](https://code.claude.com/docs/en/sessions), kiểm 18/12/2026), nên script này chỉ để học. Đừng commit transcript.

1. Tạo thư mục trống `context-lab`, vào đó, chạy `seq 1 3000 > big.txt`.
2. Mở Claude Code tại đây, gõ `/context`, chép số vào `ket-qua.md`.
3. Nhờ Claude đọc `big.txt`, gõ `/context` lại, ghi hàng nào tăng.
4. Đổi model, gửi một câu ngắn; đổi về, gửi thêm một câu.
5. Lưu `ledger.py`:

```python
import json, sys
from pathlib import Path

seen, prev, n = set(), None, 0
for line in Path(sys.argv[1]).read_text(encoding="utf-8").splitlines():
    try:
        msg = json.loads(line).get("message")
    except (json.JSONDecodeError, AttributeError):
        continue
    if not isinstance(msg, dict) or not isinstance(msg.get("usage"), dict):
        continue
    if msg.get("id") in seen:  # one request may span several lines
        continue
    if msg.get("id"):
        seen.add(msg["id"])
    u = msg["usage"]
    new, write, read = (u.get(k) or 0 for k in (
        "input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
    if new + write + read == 0:
        continue
    model = msg.get("model", "?")
    note = "ĐỔI MODEL" if prev and model != prev else ""
    prev, n = model, n + 1
    print(f"{n:>3} {model:<26} new={new:>7} write={write:>7} read={read:>8} {note}")
```

6. Chạy trên transcript mới nhất của thư mục này. Tổng `new`, `write`, `read` là input của một request.

```bash
python3 ledger.py "$(ls -t ~/.claude/projects/*context-lab/*.jsonl | head -n 1)" | tee bang.txt
```

7. Ghi vào `ket-qua.md` số `write` và `read` ở hai dòng đổi model. Câu cần tự kiểm (tài liệu không nói): đổi về trong TTL thì cache cũ của model đó còn đọc được không?

**Xong khi** lệnh này in `XONG`:

```bash
[ "$(grep -c "ĐỔI MODEL" bang.txt)" -ge 2 ] && [ -s ket-qua.md ] && echo XONG
```

## Đối chiếu với dự án của bạn

1. **Chi phí cố định lúc mở phiên là bao nhiêu?** Gõ `/context` ở phiên mới, khi bật và tắt từng plugin. Tốt: biết hàng nào lớn nhất và vì sao. Hàng không dùng thì gỡ; hàng nhỏ thì để nguyên.
2. **Có rules nào chỉ cần cho một phần repo mà nạp mọi lúc?** Mở `.claude/rules/`, tìm file không có `paths`. Thêm `paths` nếu chỉ liên quan một thư mục; luật an toàn chung thì giữ.
3. **Có skill hay agent nào khai `model:` khác phiên chính?** Tìm trong `.claude/` và plugin. Chạy trong hội thoại chính thì cân nhắc chuyển sang subagent.
4. **Log và báo cáo test vào context thế nào?** Đọc script test. Tốt: chỉ dòng lỗi kèm đường dẫn file đầy đủ. Đầu ra vốn ngắn thì bỏ qua.
5. **Hook nào chèn chữ vào mỗi lượt?** Xem `UserPromptSubmit` trong settings. Tốt: ngắn, không trùng, chèn lại được sau compact. Không có hook thì bỏ qua.

## Nguồn

Kiểm ngày 18/12/2026: [context window](https://code.claude.com/docs/en/context-window), [prompt caching](https://code.claude.com/docs/en/prompt-caching), [costs](https://code.claude.com/docs/en/costs), [model config](https://code.claude.com/docs/en/model-config), [memory](https://code.claude.com/docs/en/memory), [skills](https://code.claude.com/docs/en/skills), [mcp](https://code.claude.com/docs/en/mcp), [features overview](https://code.claude.com/docs/en/features-overview), [statusline](https://code.claude.com/docs/en/statusline), [desktop](https://code.claude.com/docs/en/desktop), [sessions](https://code.claude.com/docs/en/sessions).

Kiểm ngày 22/12/2026: [giá prompt caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching)
