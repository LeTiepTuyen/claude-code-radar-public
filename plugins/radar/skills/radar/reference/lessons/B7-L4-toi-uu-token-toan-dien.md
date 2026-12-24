---
id: "B7-L4"
title: "Tối ưu token toàn diện"
module: "B7"
level: 6
minutes: 45
last_verified: "2026-12-22"
features: ["prompt caching", "/usage", "compaction", "subagents", "statusline", "OpenTelemetry"]
topics: [token-optimization, context-and-tokens, subagents-and-orchestration]
summary: "Ước giá một lần đổi model, compact hay giao subagent, và đo cache hit của cả phiên chính lẫn subagent trước khi tối ưu."
---

# B7-L4 · Tối ưu token toàn diện

## Tóm tắt

- Phần trăm context cho biết còn bao nhiêu chỗ, không cho biết bạn đang tốn bao nhiêu.
- Output (gồm **thinking**, phần suy nghĩ) đắt hơn đọc cache rất nhiều.
- Đổi model hoặc nghỉ quá **TTL** (thời gian sống của cache) làm phải ghi lại cả prefix.
- **Compaction** (tóm tắt hội thoại cũ) có giá; chỉ hoàn vốn về tiền khi phiên còn đủ dài.
- **Cache hit** (phần input đọc lại từ cache) của phiên chính không tính subagent.

## Khi nào nên dùng

Đáng làm khi bạn chạm hạn mức, trả tiền theo API, hoặc sắp nhân workflow lên nhiều **subagent** (agent phụ có context riêng). Không đáng khi việc nhỏ và chưa chạm trần. Đừng tiết kiệm bằng cách cắt bước kiểm chứng: một lượt làm lại thường đắt hơn.

## Cơ chế

### Giá một request

Giá API, USD cho mỗi triệu token ([pricing](https://platform.claude.com/docs/en/about-claude/pricing), kiểm 22/12/2026):

| Model | Input thường | Ghi cache 5 phút | Ghi cache 1 giờ | Đọc cache | Output |
|---|---|---|---|---|---|
| Opus 5.6 | 4 | 5 | 8 | 0,20 | 20 |
| Sonnet 5.6 | 2 | 2,50 | 4 | 0,10 | 10 |
| Haiku 5.5, prompt tới 100k | 0,10 | 0,125 | 0,20 | 0,01 | 0,50 |
| Haiku 5.5, prompt trên 100k | 0,50 | 0,625 | 1 | 0,05 | 2,50 |

Cách gói Pro quy các dòng này ra hạn mức: chưa kiểm chứng. Hãy coi đô la API là đơn vị so sánh, không phải hoá đơn.

Ví dụ minh hoạ một lượt trên Opus 5.6: đọc 150k từ cache tốn 0,03 USD, ghi mới 5k (TTL 1 giờ) tốn 0,04, output 3k tốn 0,06. Output đắt gấp 100 lần đọc cache, và thinking tính như output, nên `/effort` là một cần gạt chi phí thật ([costs](https://code.claude.com/docs/en/costs), kiểm 22/12/2026).

### Cái gì làm vỡ cache

Với gói thuê bao còn trong hạn mức, hội thoại chính dùng TTL 1 giờ, còn subagent, workflow và teammate dùng 5 phút. Dùng API key hoặc đã sang usage credits thì mặc định 5 phút. Đổi được bằng `promptCacheTtl` và `subagentPromptCacheTtl`, cần v2.1.242 trở lên ([prompt-caching](https://code.claude.com/docs/en/prompt-caching), kiểm 22/12/2026).

Ví dụ với 150k context trên Opus 5.6: đổi sang Sonnet 5.6 phải ghi lại, khoảng 0,60 USD; nghỉ quá TTL rồi làm tiếp trên Opus, khoảng 1,20 USD. Theo cùng trang (kiểm 22/12/2026), đổi effort trên Opus 5.5 trở lên (gói thuê bao), sửa file, đổi permission mode, gọi skill và `/rewind` giữ cache. Ngược lại, skill khai `model:` khác model phiên cũng là đổi model; bật tắt fast mode làm vỡ cache; thêm MCP server hay chặn hẳn một tool cũng vậy khi tool không được hoãn nạp.

### Điểm hoà vốn của compact

Compact gửi một request riêng. Cache còn ấm thì request đó đọc prefix từ cache; cache đã nguội thì cả lịch sử tính như input chưa cache. Sau đó lớp hội thoại và project context được ghi lại ([prompt-caching](https://code.claude.com/docs/en/prompt-caching), kiểm 22/12/2026).

Ví dụ nén 150k xuống 30k: đọc 150k (0,03), viết tóm tắt 8k (0,16), ghi 30k mới (0,24), tổng 0,43. Mỗi request sau đó tiết kiệm 120k đọc cache, tức 0,024, nên hoà vốn ở khoảng request thứ 18.

Lý do khác để compact (sắp đầy cửa sổ, **context rot**, tức chất lượng giảm vì context nhiễu) vẫn đứng riêng. Sang việc không liên quan thì `/clear` không tốn request tóm tắt ([costs](https://code.claude.com/docs/en/costs), kiểm 22/12/2026).

### Subagent tốn gì

Subagent không đọc cache của cha: nó ghi cache riêng, còn cha chỉ nhận thêm lời gọi và kết quả. **Fork** thì thừa hưởng đúng prefix của cha nên đọc được cache đó ([prompt-caching](https://code.claude.com/docs/en/prompt-caching), kiểm 22/12/2026). Subagent vẫn nạp CLAUDE.md và git status, trừ Explore và Plan ([sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 22/12/2026).

Ví dụ minh hoạ: cần đọc 40k log, phiên chính còn khoảng 30 request.

| Cách làm | Phép tính | Tổng |
|---|---|---|
| Đọc ngay trong phiên Opus | ghi 40k (0,32) cộng 30 lần đọc lại (0,24) | 0,56 |
| Giao subagent Sonnet | ghi 60k (0,15), đọc 400k (0,04), output 5k (0,05), tóm tắt 2k về cha (0,02) | 0,26 |

Kết luận đảo chiều khi log nhỏ hoặc phiên sắp đóng. Xem [B6-L1](B6-L1-subagent-gioi-han-tool-va-model.md).

### Đo bằng gì

| Công cụ | Cho biết | Giới hạn (kiểm 22/12/2026) |
|---|---|---|
| `/usage`, dòng `Prompt cache (main)` | Tỉ lệ hit, số miss, nguyên nhân miss gần nhất | v2.1.251, nguyên nhân từ v2.1.260; không tính subagent ([costs](https://code.claude.com/docs/en/costs)) |
| **Statusline**, object `prompt_cache` | `hit_ratio`, `misses`, `warm`, `expires_at` | Chỉ phiên chính ([statusline](https://code.claude.com/docs/en/statusline)) |
| OpenTelemetry | `claude_code.token.usage` theo `type`, `query_source`, `agent.name` | Agent tự định nghĩa hiện thành `custom` ([monitoring-usage](https://code.claude.com/docs/en/monitoring-usage)) |

Trên app Desktop, context meter và usage ring cho xem context và hạn mức gói ([desktop](https://code.claude.com/docs/en/desktop), kiểm 22/12/2026). Statusline nhận `rate_limits.five_hour` và `seven_day` qua stdin cho Pro, Max, Ultra sau response đầu tiên ([statusline](https://code.claude.com/docs/en/statusline), kiểm 22/12/2026), nên không cần tự đọc token đăng nhập để lấy hạn mức.

## Kỹ thuật

1. **Chốt model đầu phiên.** Cần model khác thì giao subagent.
2. **Compact ở ranh giới việc, khi cache còn ấm.** Trạng thái đã ở file thì mở phiên mới ([B7-L3](B7-L3-bo-nho-dai-han-va-phien.md)).
3. **Lọc trước khi model thấy.** Script trả dòng lỗi và đường dẫn log đầy đủ. Tài liệu có mẫu hook `PreToolUse` cắt output test ([costs](https://code.claude.com/docs/en/costs), kiểm 22/12/2026); giữ exit code và file gốc để không nuốt lỗi.
4. **Fan-out ít mà gọn.** Chạy thử một worker, đo, rồi mới nhân lên. Đặt `maxTurns` cho agent dễ lặp ([sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 22/12/2026).
5. **Để ý lượt nền.** Scheduled task trong phiên, goal check-in và tin nhắn giữa các phiên có thể gửi cả context khi bạn không gõ gì ([costs](https://code.claude.com/docs/en/costs), kiểm 22/12/2026).
6. **Ghi số gốc, đổi một thứ mỗi lần,** so chi phí trên mỗi lần **thành công**.

Để thấy cả subagent, đọc transcript của chúng tại `~/.claude/projects/<project>/<session>/subagents/agent-<id>.jsonl` ([sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 22/12/2026). Định dạng transcript là nội bộ và có thể đổi ([sessions](https://code.claude.com/docs/en/sessions), kiểm 22/12/2026), nên `cost.py` dưới đây chỉ để khảo sát, đừng gắn vào CI. Nó chỉ in số và tên model:

```python
import json, sys
from pathlib import Path

# USD per MTok: input, write 5m, write 1h, cache read, output (checked 2026-12-22)
PRICE = {"opus-5-6": (4, 5, 8, .2, 20), "sonnet-5-6": (2, 2.5, 4, .1, 10),
         "haiku-5-5": (.1, .125, .2, .01, .5)}

def requests(path):
    seen = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        try:
            m = json.loads(line).get("message")
            seen[m["id"]] = (m.get("model", "?"), m["usage"])  # last line wins
        except (ValueError, AttributeError, TypeError, KeyError):
            pass
    return seen.values()

main = Path(sys.argv[1])
total = 0
for path in [main, *sorted((main.with_suffix("") / "subagents").glob("*.jsonl"))]:
    read = prompt = usd = n = unpriced = 0
    models = set()
    for model, u in requests(path):
        new = u.get("input_tokens") or 0
        w = u.get("cache_creation_input_tokens") or 0
        r = u.get("cache_read_input_tokens") or 0
        if not new + w + r:
            continue
        n, read, prompt = n + 1, read + r, prompt + new + w + r
        models.add(model)
        price = next((p for k, p in PRICE.items() if k in model), None)
        if not price:
            unpriced += 1
            continue
        if "haiku-5-5" in model and new + w + r > 100_000:
            price = tuple(x * 5 for x in price)
        w1h = (u.get("cache_creation") or {}).get("ephemeral_1h_input_tokens") or 0
        usd += (new * price[0] + (w - w1h) * price[1] + w1h * price[2]
                + r * price[3] + (u.get("output_tokens") or 0) * price[4]) / 1e6
    total += usd
    kind = "main" if path == main else "subagent"
    print(f"{kind:<9} req={n:<4} hit={read / max(prompt, 1):.0%} usd={usd:.3f} "
          f"unpriced={unpriced} {sorted(models)}")
print(f"TOTAL usd={total:.3f}")
```

## Bẫy thường gặp

- **Hit cao mà vẫn cạn hạn mức.** Subagent song song không nằm trong thống kê phiên chính.
- **Model rẻ có bậc giá** khi prompt trên 100k (bảng trên).
- **Subagent chờ lâu.** Lệnh chạy quá 5 phút làm cache của nó hết hạn.

## Tự làm thử

1. Trong thư mục trống, lưu `cost.py` ở trên và chạy `git init`.
2. Mở Claude Code tại đây, gửi: "Dùng một subagent liệt kê file trong thư mục này và tóm tắt cost.py". Gõ `/compact`, rồi hỏi thêm một câu ngắn.
3. Trong terminal, tại cùng thư mục, lấy transcript mới nhất (thay `<project>` bằng tên thư mục tương ứng dưới `~/.claude/projects`):

```bash
uv run --no-project cost.py "$(ls -t ~/.claude/projects/<project>/*.jsonl | head -1)" | tee report.txt
```

4. Ghi vào `ket-qua.md` ba dòng: so sánh hit, phần tiền của subagent, một thay đổi sẽ thử. Request compact có thể không xuất hiện trong transcript (chưa kiểm chứng), nên tổng có thể thấp hơn thực tế. Model khác bảng giá hiện ở `unpriced`; bổ sung giá từ trang pricing.

Xong khi lệnh sau in ra `OK`:

```bash
grep -q '^main' report.txt && grep -q '^subagent' report.txt && grep -q '^TOTAL' report.txt && ! grep -q 'unpriced=[1-9]' report.txt && [ "$(grep -c . ket-qua.md)" -ge 3 ] && echo OK
```

## Đối chiếu với dự án của bạn

1. **Có số gốc cho một workflow chuẩn không?** Tìm ghi chú đo token, hit, đạt hay không. Thiếu thì đo trước; dùng thưa thì bỏ qua.
2. **Skill nào đổi model giữa hội thoại chính?** Tìm `model:` trong `.claude/skills/`. Context thường lớn thì chuyển sang subagent.
3. **Mỗi agent có `model` hợp vai không?** Mở `.claude/agents/`. Việc cơ học dùng model rẻ nếu tỉ lệ đạt không giảm.
4. **Lệnh nào đổ nguyên log vào context?** Xem script test, build. Tốt: in dòng lỗi và đường dẫn log.
5. **Số worker song song có trần không?** Đọc skill điều phối; thiếu thì ghi trần.
6. **Công cụ đo có lưu prompt hay đọc credential không?** Chỉ nên giữ số, tên model và session id.

## Nguồn

Kiểm 22/12/2026:

- [Prompt caching](https://code.claude.com/docs/en/prompt-caching)
- [Costs](https://code.claude.com/docs/en/costs)
- [Monitoring usage](https://code.claude.com/docs/en/monitoring-usage)
- [Statusline](https://code.claude.com/docs/en/statusline)
- [Sub-agents](https://code.claude.com/docs/en/sub-agents)
- [Sessions](https://code.claude.com/docs/en/sessions)
- [Desktop](https://code.claude.com/docs/en/desktop)
- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing)
