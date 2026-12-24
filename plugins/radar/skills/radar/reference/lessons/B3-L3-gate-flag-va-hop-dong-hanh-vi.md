---
id: "B3-L3"
title: "Gate, flag và hợp đồng hành vi"
module: "B3"
level: 5
minutes: 45
last_verified: "2026-12-19"
features: ["skill arguments", "disable-model-invocation", "skill frontmatter hooks", "PreToolUse hook", "permission deny rules"]
topics: ["skills", "harness-engineering"]
summary: "Viết bảng flag và gate để skill cư xử nhất quán, và chuyển những ràng buộc nguy hiểm thành hook hoặc deny rule."
---

# B3-L3 · Gate, flag và hợp đồng hành vi

## Tóm tắt

- **Flag** như `--fast` là quy ước của skill, không phải tính năng nền tảng: model đọc nó như chữ, theo bảng bạn viết.
- Chữ trong skill là lời dặn, không phải khoá cửa.
- Ràng buộc mà vi phạm không hoàn tác được thì cần **hook** (script chạy tất định tại một sự kiện), deny rule hoặc `disable-model-invocation`.
- `allowed-tools` chỉ cấp trước quyền, không giới hạn công cụ.
- Hai flag mâu thuẫn thì dừng và nêu tên, đừng âm thầm chọn một.

## Khi nào nên dùng

Một skill `deploy-api` bắt đầu là "deploy lên staging", rồi thêm "chỉ kiểm tra, chưa deploy", "bỏ qua smoke test", "rollback". Tách mỗi biến thể thành một skill thì nhân đôi mô tả phải nạp. Để model tự đoán ý thì hai người gõ cùng một câu có thể nhận hai hành vi khác nhau. Bảng flag là **hợp đồng hành vi** giữa người gọi và skill.

Đáng làm khi skill có từ hai biến thể trở lên, nhiều người dùng, hoặc có bước nguy hiểm. Không đáng khi skill chỉ làm một việc và sai thì sửa lại được dễ dàng.

## Cơ chế

```mermaid
flowchart TD
    A["Một ràng buộc muốn đưa vào skill"] --> B{"Vi phạm thì sao?"}
    B -->|"Chất lượng kém, sửa lại được"| C["Chữ: bảng mode, quy tắc, gate"]
    B -->|"Mất dữ liệu, chạm môi trường thật"| D["Cơ chế tất định"]
    D --> E["deny rule"]
    D --> F["hook PreToolUse"]
    D --> G["disable-model-invocation"]
```

**Arguments** (đối số). Mọi thứ gõ sau tên skill được thay vào `$ARGUMENTS`; có thể lấy theo vị trí `$0`, `$1` với quy tắc trích dẫn kiểu shell, hoặc đặt tên bằng trường `arguments`. Nếu skill không có chỗ nhận, Claude Code nối thêm dòng `ARGUMENTS: <giá trị>` vào cuối ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026). Tài liệu không mô tả cơ chế parse flag nào, và `argument-hint` chỉ hiện gợi ý khi gõ.

**Skill là hướng dẫn, không phải cưỡng chế.** Claude làm theo thân skill, nhưng không chữ nào được thực thi cứng. Các cơ chế thật ([skills](https://code.claude.com/docs/en/skills), kiểm 19/12/2026):

| Cơ chế | Tác dụng |
|---|---|
| `disable-model-invocation: true` | Model không tự gọi; lời gọi bị chặn nếu tin nhắn của bạn không có `/tên` như một từ riêng |
| `allowed-tools` | Chỉ cấp trước quyền; công cụ không liệt kê vẫn theo permission settings. Trong auto mode, classifier vẫn có thể chặn lệnh Bash đã liệt kê |
| `disallowed-tools` | Được thực thi: công cụ bị từ chối khi skill đang hoạt động |
| Deny rule trong settings | Chặn công cụ ở mọi skill |

Hook khai được ngay trong frontmatter skill; nó chỉ chạy sau khi skill được gọi và bị gỡ khi `/clear` hoặc `/resume` ([hooks](https://code.claude.com/docs/en/hooks), kiểm 19/12/2026). `PreToolUse` chặn bằng exit code 2 (stderr thành lý do Claude thấy) hoặc JSON `permissionDecision: "deny"`; exit 0 không in gì nghĩa là không quyết định, luồng quyền chạy bình thường. Trang hook không nói rõ hook có bị bỏ qua ở chế độ bypass hay auto không: chưa kiểm chứng, hãy thử trên máy bạn trước khi tin.

## Kỹ thuật

**1. Dòng "không flag" đứng đầu bảng.** Người mới không đọc flag, nên hành vi mặc định phải an toàn và được viết ra.

**2. Phân biệt hai loại flag.** Loại thay đường đi (`--dry-run`, `--rollback`) và loại chỉ cộng thêm hành vi (`--verbose`). Ghi riêng để người gọi biết loại nào ghép được.

**3. Loại trừ bằng dừng hẳn.** `--dry-run --rollback` cùng lúc thì dừng, nêu hai flag và lý do.

**4. Flag tắt một bước thì skill phải báo lỗ hổng.** `--skip-smoke` kèm câu "smoke test chưa chạy" trong báo cáo cuối.

**5. Gate ngắn, đặt sát bước rủi ro, có lý do trong câu.** Lý do giúp model áp dụng đúng cả tình huống luật không lường tới. Đừng viết "MUST" khắp nơi, vì khi đó không gì nổi bật.

**6. Cấu hình nhiều tầng thì ghi rõ thứ tự:** flag, rồi project, rồi user, rồi mặc định. Đọc cấu hình lỗi thì giữ hành vi an toàn. Phần tính được thì để script quyết, model chỉ đọc kết quả.

**7. Mỗi tên một nghĩa.** Cùng một flag mang hai nghĩa ở hai skill thì người dùng sẽ nhớ nhầm.

Ví dụ hoàn chỉnh:

```markdown
---
name: deploy-api
description: Deploy the API service to staging, or roll it back.
argument-hint: "[--dry-run|--rollback] [--skip-smoke]"
disable-model-invocation: true
hooks:
  PreToolUse:
    - matcher: "Write|Edit"
      hooks:
        - type: command
          command: '"${CLAUDE_PROJECT_DIR}"/.claude/hooks/only-reports.sh'
---

| Input | Route |
|---|---|
| No flag | Print the plan and wait for approval, then deploy to staging |
| `--dry-run` | Print the plan only |
| `--rollback` | Redeploy the previous release |
| `--skip-smoke` | Modifier: skip smoke tests and report that they did not run |

`--dry-run` and `--rollback` are exclusive: if both appear, stop and name both.

**Gate:** never deploy to a target whose name contains "prod". This skill is for staging only, and a wrong deploy hits real users.

Write the deploy report under `reports/`.
```

## Bẫy thường gặp

- **Chữ không đủ.** Quy tắc "chỉ ghi vào thư mục X" trong prompt không giới hạn đường dẫn của `Write`. Nếu ghi nhầm gây hại, hãy chặn bằng hook.
- **Hook khớp chuỗi trong lệnh là gờ giảm tốc, không phải tường.** Nó báo nhầm, và đổi cách viết là né được. Kiểm đường dẫn thật vững hơn.
- **Matcher bỏ sót.** Hook cho `Write|Edit` không thấy file được ghi bằng lệnh Bash. Cần chặn cả đường đó bằng permission hoặc sandbox.
- **Tưởng allow rule là khoá.** Muốn khoá công cụ, dùng `disallowed-tools` hoặc deny rule.

## Tự làm thử

1. Tạo thư mục: `mkdir -p gate-lab/.claude/skills/deploy-api gate-lab/.claude/hooks && cd gate-lab`.
2. Chép ví dụ trên vào `SKILL.md` trong thư mục skill.
3. Lưu đoạn sau thành `.claude/hooks/only-reports.sh` (cần `jq`):
   ```bash
   #!/bin/sh
   p=$(jq -r .tool_input.file_path)
   root=${CLAUDE_PROJECT_DIR:-$PWD}
   case "$p" in
     *..*) ;;
     reports/*|"$root"/reports/*) exit 0 ;;
   esac
   echo "Only reports/ is writable during deploy-api" >&2
   exit 2
   ```
4. Chạy `chmod +x .claude/hooks/only-reports.sh`.
5. Lưu thành `check.sh`, rồi chạy `sh check.sh`:
   ```bash
   h=.claude/hooks/only-reports.sh
   echo '{"tool_input":{"file_path":"/tmp/x.txt"}}' | $h 2>/dev/null; a=$?
   echo '{"tool_input":{"file_path":"reports/a.md"}}' | $h; b=$?
   [ $a -eq 2 ] && [ $b -eq 0 ] && echo OK
   ```
6. Mở Claude Code, gõ `/deploy-api --dry-run --rollback`, xem skill có dừng và nêu cả hai flag không.
7. Gõ "deploy API giúp mình" không kèm `/tên`, xác nhận skill không tự chạy.

Xong khi `sh check.sh` in ra `OK`; bước 6 và 7 ghi nhận bằng mắt.

## Đối chiếu với dự án của bạn

1. **Skill có tác dụng phụ nào model tự gọi được?** Mở mọi `SKILL.md`. Tốt: skill deploy, xoá, gửi ra ngoài có `disable-model-invocation: true`. Để nguyên nếu tự gọi là chủ ý và đã có hook chặn.
2. **Câu "không bao giờ", "chỉ được" nào chỉ là chữ?** Grep `never`, `only`, `MUST`. Vi phạm không hoàn tác được thì thêm hook hoặc deny rule; chỉ làm kém chất lượng thì giữ chữ.
3. **Skill có flag thì dòng mặc định có được viết ra và an toàn không?** Thiếu thì thêm.
4. **Hai mode cùng lúc thì sao?** Tốt: dừng và nêu tên. Bỏ qua nếu chúng cộng được với nhau.
5. **Flag "bỏ qua" có báo lỗ hổng không?** Đọc mẫu báo cáo cuối của skill.
6. **Có ai tưởng `allowed-tools` là giới hạn không?** Trường này chỉ cho dùng tool mà không phải hỏi, không cấm tool khác; muốn cấm thì dùng deny rule.
7. **Hook đã được thử bằng input giả chưa?** Cần một ca bị chặn và một ca được qua. Chưa có thì viết.

## Nguồn

- [Skills](https://code.claude.com/docs/en/skills): arguments, `disable-model-invocation`, `allowed-tools`, `disallowed-tools`, hooks trong frontmatter, kiểm 19/12/2026
- [Hooks](https://code.claude.com/docs/en/hooks): `PreToolUse`, exit code 2, `permissionDecision`, kiểm 19/12/2026

Xem thêm [B3-L2](B3-L2-progressive-disclosure-references-scripts.md) về cách tách skill và [B3-L4](B3-L4-do-skill-bang-eval.md) về cách đo.
