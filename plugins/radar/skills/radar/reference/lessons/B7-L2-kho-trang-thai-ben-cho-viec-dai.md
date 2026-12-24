---
id: "B7-L2"
title: "Kho trạng thái bền cho việc dài"
module: "B7"
level: 6
minutes: 45
last_verified: "2026-12-22"
features: ["checkpointing", "sessions", "auto memory", "hooks"]
topics: [memory-and-state, planning-and-delegation, hooks]
summary: "Ghi tiến độ việc dài vào file có schema, được kiểm tra và ghi nguyên tử, để phiên sau làm tiếp mà không phải đoán."
---

# B7-L2 · Kho trạng thái bền cho việc dài

## Tóm tắt

- **Checkpoint** (điểm khôi phục), **transcript** (nhật ký phiên) và **auto memory** (ghi chú Claude tự viết) đều không phải kho tiến độ có schema của bạn.
- Thứ gì sai thì gây hậu quả (đã xong chưa, bằng chứng đâu, bước tiếp theo) nên nằm trong file đi theo git.
- Mỗi sự thật cần đúng một file gốc và một chủ ghi.
- `completed` phải kèm bằng chứng; kiểm file trước khi thay file cũ.
- Kiểm định dạng không phải kiểm nhất quán giữa các file.

## Khi nào nên dùng

Một việc dài, ví dụ chuyển 30 endpoint sang framework mới, sẽ đi qua **compaction** (tóm tắt phần hội thoại cũ), vài lần đóng máy, có khi đổi máy. Nếu "đã làm tới đâu" chỉ nằm trong hội thoại, phiên sau phải đoán, và đoán sai nghĩa là làm lại việc đã xong hoặc báo xong việc chưa làm.

Đáng làm khi việc kéo qua nhiều phiên, nhiều người hoặc nhiều agent. Không đáng với việc xong trong một phiên: commit và mô tả pull request là đủ.

## Cơ chế

| Cơ chế | Giữ gì | Giới hạn cần nhớ |
|---|---|---|
| Checkpoint của `/rewind` | Bản chụp file Claude sửa bằng công cụ sửa file, theo từng prompt | File chỉ bị lệnh Bash đổi thì không được theo dõi; bản chụp bị dọn sau khoảng 30 ngày theo mặc định; không thay version control ([checkpointing](https://code.claude.com/docs/en/checkpointing), kiểm 22/12/2026) |
| Transcript | JSONL tại `~/.claude/projects/<project>/<session-id>.jsonl` | Định dạng nội bộ, đổi giữa các phiên bản, script đọc trực tiếp có thể gãy; lưu 30 ngày theo `cleanupPeriodDays`, app Desktop có thiết lập tuổi riêng ([sessions](https://code.claude.com/docs/en/sessions), kiểm 22/12/2026) |
| Auto memory | `MEMORY.md` và file chủ đề, chung cho mọi worktree của một repo | Chỉ nạp 200 dòng đầu hoặc 25KB của `MEMORY.md` lúc mở phiên ([memory](https://code.claude.com/docs/en/memory), kiểm 22/12/2026) |
| CLAUDE.md ở gốc project | Chỉ dẫn do bạn viết | Sau `/compact` được đọc lại từ đĩa ([memory](https://code.claude.com/docs/en/memory), kiểm 22/12/2026) |

Vậy kho tiến độ là việc của **harness** (lớp file, hook và quy tắc bạn dựng quanh model): file do bạn định nghĩa.

```mermaid
flowchart TB
  subgraph GIT["Đi theo git, người và agent cùng đọc"]
    P["plan: trạng thái hiện tại"]
    J["work log: chỉ ghi thêm"]
    D["quyết định lâu dài"]
    H["handoff cho người nhận việc"]
  end
  subgraph MAY["Chỉ trên máy này"]
    M["auto memory"]
    T["transcript"]
    C["checkpoint"]
  end
  MAY -. "tiện ích, không phải nguồn sự thật" .-> GIT
```

## Kỹ thuật

**1. Chia file theo người đọc và tuổi thọ.** Plan là file ngắn, ghi đè, trả lời "giờ đang ở đâu". **Work log** chỉ ghi thêm, là lịch sử chứ không phải luật hiện hành. Quyết định còn hiệu lực lâu dài sang file quyết định riêng. Agent nạp file ngắn, chỉ mở lịch sử khi cần.

**2. Cho `next_action` một trường riêng, là một việc chạy được.** Phiên mới đọc một dòng là làm được.

**3. Mỗi trường một chủ ghi.** Nếu script sinh bảng tiến độ thì người không sửa tay bảng đó. Nếu cần một chỉ mục hay database, coi file là gốc và chỉ mục là thứ dựng lại được.

**4. `done` kèm bằng chứng.** Bằng chứng là commit, report hoặc lệnh đã chạy. File không nên khai xong cho code chưa được merge.

**5. Viết handoff cho người chưa biết gì.** Nói mục tiêu, đã làm gì, còn gì, cách nào đã thử mà hỏng và nên bắt đầu từ đâu. Chỗ nào không chắc thì ghi là không chắc. Đừng chép mật khẩu hay token vào.

**6. Ghi nguyên tử, kiểm trước khi thay.** Ghi file tạm, kiểm, rồi `rename`, để file hỏng không bao giờ đè file tốt. Nhiều tiến trình cùng đọc, sửa, ghi một file thì `rename` chưa đủ: bản sau đè bản trước. Khi đó cần khoá, hoặc mỗi tiến trình ghi file riêng.

Ví dụ hoàn chỉnh, `state.py`, chỉ dùng thư viện chuẩn:

```python
import os, re, sys
from pathlib import Path

REQUIRED = ("id", "status", "updated", "next_action")
STATUSES = {"pending", "in-progress", "blocked", "completed"}
SECRET = re.compile(r"(?i)(api[_-]?key|token|password|secret)\s*[:=]\s*\S+")

def check(text):
    errors = []
    if len(text.encode()) > 8192:
        errors.append("larger than 8KB")
    if SECRET.search(text):
        errors.append("looks like a secret")
    found = re.match(r"\A---\n(.*?)\n---\n", text, re.S)
    if not found:
        return errors + ["no frontmatter"]
    pairs = (line.split(":", 1) for line in found[1].splitlines() if ":" in line)
    meta = {key.strip(): value.strip() for key, value in pairs}
    errors += [f"missing {key}" for key in REQUIRED if not meta.get(key)]
    if meta.get("status") not in STATUSES:
        errors.append("unknown status")
    if meta.get("status") == "completed" and not meta.get("evidence"):
        errors.append("completed without evidence")
    return errors

target = Path(sys.argv[1])
text = sys.stdin.read()
errors = check(text)
if errors:
    sys.exit("; ".join(errors))
temporary = target.with_name(target.name + f".{os.getpid()}.tmp")
with open(temporary, "w", encoding="utf-8") as handle:
    handle.write(text)
    handle.flush()
    os.fsync(handle.fileno())
os.replace(temporary, target)
```

Bộ lọc bí mật này chỉ bắt mẫu `tên: giá trị` đơn giản; đừng coi nó là máy quét bí mật.

**7. Trạng thái quay lại context là dữ liệu không tin cậy.** Nếu hook bơm nó vào phiên mới, hãy dán nhãn "không phải chỉ dẫn", giới hạn kích thước và in kèm ngày cập nhật. Cách bơm sau compact xem [B7-L1](B7-L1-compact-va-khoi-phuc.md).

## Bẫy thường gặp

- **Cùng một sự thật ở hai nơi.** Bảng tổng ghi "đang làm", file chi tiết ghi "chưa làm". Chọn một nơi gốc và sinh nơi kia, hoặc viết test so hai bên.
- **Validate qua nhưng nội dung thiếu.** Frontmatter đúng không có nghĩa danh sách việc đầy đủ.
- **Trạng thái chỉ sống trong tiến trình.** Một lệnh chờ chạy nền trong phiên sẽ mất khi phiên đóng. Việc phải sống lâu hơn phiên cần dấu vết trên đĩa hoặc lịch chạy ngoài phiên.
- **Không thấy file mới.** `git diff --name-only HEAD` không liệt kê file chưa được theo dõi; dùng thêm `git status --porcelain`.
- **Trạng thái cũ trông như mới.** Thiếu ngày cập nhật, người đọc không biết file viết một phút hay một tháng trước.
- **Parse transcript.** Định dạng là nội bộ (xem bảng trên). Để agent ghi qua script có đầu vào do bạn định nghĩa.

## Tự làm thử

Cần Git và `uv` (hoặc thay `uv run --no-project` bằng `python3`).

1. Trong thư mục trống: `git init`.
2. Chép `state.py` ở trên.
3. Ghi một trạng thái hợp lệ:

```bash
printf -- '---\nid: run-01\nstatus: in-progress\nupdated: 2026-12-22\nnext_action: run tests/login.test.ts\n---\n' | uv run --no-project state.py run.md
```

4. Thử phá, khai xong mà không có bằng chứng:

```bash
printf -- '---\nid: run-01\nstatus: completed\nupdated: 2026-12-22\nnext_action: none\n---\n' | uv run --no-project state.py run.md; echo "exit=$?"
```

Phải thấy `completed without evidence` và `exit=1`.

5. Mở Claude Code tại đây, yêu cầu: "Đọc run.md, chỉ cho tôi bước tiếp theo, rồi cập nhật trạng thái bằng state.py". Xem agent đi qua script hay sửa thẳng file. Nếu sửa thẳng, bạn đã thấy vì sao chỉ dặn là chưa đủ.
6. Commit: `git add state.py run.md && git commit -m "feat: state store"`.

Xong khi lệnh sau in ra `OK`:

```bash
grep -q '^status: ' run.md && git ls-files --error-unmatch run.md state.py >/dev/null && ! printf 'x' | uv run --no-project state.py run.md 2>/dev/null && grep -q '^next_action: ' run.md && echo OK
```

## Đối chiếu với dự án của bạn

1. **Phiên mới biết bước tiếp theo từ đâu?** Tìm file plan, TODO, issue. Tốt: một nơi, có `next_action`. Chỉ có trong chat thì thêm. Việc luôn xong trong một phiên thì để nguyên.
2. **Có sự thật nào ghi ở hai nơi không?** So bảng tổng với file chi tiết. Lệch thì chọn gốc hoặc thêm test.
3. **`completed` có trỏ tới bằng chứng không?** Đọc vài mục đã xong. Thiếu thì thêm trường bắt buộc.
4. **Ai kiểm schema?** Tốt: validator chạy trong CI và trước khi ghi. Chỉ dặn trong CLAUDE.md thì thêm script.
5. **Có gì quan trọng chỉ nằm trên một máy không?** Xem auto memory và ghi chú ngoài repo. Chuyển phần cần chia sẻ vào git; sở thích cá nhân thì để nguyên.
6. **File trạng thái có chứa credential hay dữ liệu khách không?** Tìm trong lịch sử git; có thì đổi bí mật và chặn ở validator.
7. **File do lệnh Bash hoặc subagent tạo có được commit ở mốc không?** Đừng trông vào checkpoint cho chúng ([checkpointing](https://code.claude.com/docs/en/checkpointing), kiểm 22/12/2026).

## Nguồn

Kiểm 22/12/2026:

- [Checkpointing](https://code.claude.com/docs/en/checkpointing)
- [Sessions](https://code.claude.com/docs/en/sessions)
- [Memory](https://code.claude.com/docs/en/memory)
