---
id: "B2-L3"
title: "Đánh giá: kiểm chứng trước khi nói xong"
module: "B2"
level: 4
minutes: 45
last_verified: "2026-12-19"
features: ["/code-review", "subagent reviewer", "Stop hook", "/goal", "mutation spot-check", "verify before done"]
topics: ["verification-and-review", "testing-and-qa"]
summary: "Chọn tầng kiểm chứng theo rủi ro, cho reviewer ngữ cảnh mới soi diff và gieo lỗi để biết test của agent có thật bắt lỗi."
---

# B2-L3 · Đánh giá: kiểm chứng trước khi nói xong

## Tóm tắt

- "Tất cả test pass" nói rất ít; hãy đòi lệnh đã chạy, **exit code** (mã thoát) và output.
- Cùng một model viết code và test thì test dễ lặp lại đúng giả định sai của code.
- Reviewer ngữ cảnh mới có lợi vì chưa thấy lập luận của người viết.
- **Mutation spot-check** (gieo vài lỗi xem test có đỏ không) trả lời câu test có bắt lỗi không.
- Không kiểm được thì báo "chưa chạy check", không báo xong.

## Khi nào nên dùng

Agent có xu hướng kết thúc lượt với màn hình xanh. Test nó viết có thể assert đúng cái mock vừa dựng, hoặc chụp nguyên đầu ra hiện tại. `exit 0` khi đó chỉ nói lệnh không kêu.

Kiểm bằng lệnh đáng làm ở hầu hết việc sửa code. Reviewer riêng đáng khi diff nhiều file, chạm hợp đồng chung hoặc khó hoàn tác. Mutation đáng cho logic quan trọng có test mới. Không cần mọi tầng cho một sửa typo; mutation trên suite chậm thì rất đắt, hãy giới hạn số lỗi gieo.

```mermaid
flowchart LR
  A["Agent tự nói xong"] --> B["Lệnh chạy, in kết quả"]
  B --> C["Stop hook hoặc goal"]
  C --> D["Reviewer ngữ cảnh mới"]
  D --> E["Mutation spot-check"]
  E --> F["Người duyệt ở ranh giới đã định"]
```

## Cơ chế

### Bốn mức kiểm

Với một kiểm tra trả pass hoặc fail, có bốn mức chặt dần: viết trong prompt (Claude tự quyết khi nào đủ), `/goal` (model nhỏ kiểm điều kiện sau mỗi lượt), **Stop hook** (hook chạy khi lượt định kết thúc, thoát mã 2 thì Claude phải làm tiếp, do harness cưỡng chế), và người không viết code kiểm bằng `/code-review` ([best-practices](https://code.claude.com/docs/en/best-practices), kiểm 19/12/2026). Cùng trang khuyên đòi bằng chứng là lệnh đã chạy và đầu ra. `/goal` chỉ đọc hội thoại, xem [B2-L2](B2-L2-giao-viec-handoff-brief-va-goal.md); Stop hook xem [B5-L3](B5-L3-cam-bien-phan-hoi-va-hook-stop.md).

### `/code-review`

Mọi điểm dưới đây theo [code-review-local](https://code.claude.com/docs/en/code-review-local), kiểm 19/12/2026:

- `/code-review` (alias `/review`) xem diff của nhánh hiện tại cộng thay đổi chưa commit; target có thể là số PR, nhánh, đường dẫn hoặc khoảng commit.
- Trong terminal nó chạy như **subagent** (agent phụ) nền với context riêng, không làm đầy hội thoại chính.
- Không có `--fix` thì chỉ báo cáo; có `--fix` thì sửa qua **permission mode** (chế độ quyền) của bạn. Sửa của review nền nằm ngoài checkpoint, `/rewind` không hoàn lại được, phải dùng git.
- Luật riêng cho reviewer đặt trong `REVIEW.md` ở gốc repo; effort `low` giảm dương tính giả, từ `medium` trở lên mở rộng phạm vi.
- Mức nghiêm trọng gồm Important, Pre-existing, Nit; với Fable và Opus 5.5 trở lên, dưới effort `max` hai loại sau bị ẩn mặc định, bật bằng `--include-nits --include-pre-existing`.

Reviewer được bảo "tìm lỗi" thì luôn tìm ra cái gì đó, nên prompt review nên so với spec và nêu "bỏ qua style" ([best-practices](https://code.claude.com/docs/en/best-practices), kiểm 19/12/2026). Reviewer có lợi vì chưa thấy lập luận của người viết, không phải vì giao cho subagent thì tự nhiên tốt hơn (cùng trang, kiểm 19/12/2026).

## Kỹ thuật

**1. Ghi yêu cầu bằng chứng vào brief.** Ví dụ: "Báo lệnh đã chạy, exit code và 5 dòng cuối đầu ra. Không làm yếu hay bỏ test để lấy màu xanh. Phần chưa kiểm thì liệt kê riêng."

**2. Cho reviewer spec (hoặc tiêu chí) và diff,** không đưa hội thoại. Reviewer tự viết thì bỏ công cụ Write và Edit để nó không "sửa cho đẹp rồi báo sạch". Finding cũng có thể sai, nên đối chiếu với code trước khi sửa theo.

```text
Review diff main...HEAD theo docs/spec.md. Chỉ báo lỗi làm sai spec hoặc
làm hỏng hành vi cũ, kèm file:dòng và cách tái hiện. Bỏ qua style.
```

**3. Hỏi mỗi test mới ba câu.**

| Câu hỏi | Dấu hiệu xấu |
|---|---|
| Code sai thì test có đỏ không? | chỉ kiểm "có giá trị", hoặc kiểm lại đúng cái mock vừa dựng |
| Test có thật sự chạy không? | `skip` không lý do, job CI không chạy file đó |
| Lỗi có tới được kết quả không? | `catch {}` rỗng, `\|\| true` sau lệnh test |

**4. Gieo lỗi trên bản sao.** Giới hạn trước số lỗi để không tốn quá nhiều thời gian. Phân loại từng lỗi:

- **killed**: test đỏ đúng ở assertion nhắm tới.
- **survived**: test vẫn xanh dù hành vi đổi; ứng viên viết thêm test.
- **equivalent**: hành vi nhìn từ ngoài không đổi.
- **invalid**: lỗi gieo làm hỏng biên dịch hoặc setup; không tính là killed.

Kết quả chỉ đúng trên các lỗi đã gieo: "3 trên 3" không chứng minh suite đầy đủ.

## Bẫy thường gặp

- **Test xanh che lỗi.** Dữ liệu test quá sạch so với dữ liệu thật, ví dụ không bao giờ rỗng hay có dấu, thì lỗi ở các ca đó không lộ.
- **Assert lỏng.** Kiểm thông báo lỗi "có chữ invalid" vẫn pass khi một lỗi khác cũng chứa chữ đó. Assert mã lỗi hoặc nguyên thông báo.
- **Agent tự đặt kỳ vọng theo code.** Giá trị trong assert có thể chỉ chép lại hành vi đang sai; so với spec trước khi tin.
- **Delegate không có shell báo "đã kiểm".** Agent chính tự chạy lại kiểm tra, đừng tin dòng tóm tắt.
- **Đọc "không thấy finding" thành "không có finding".** Nit và lỗi có sẵn có thể đang bị ẩn.
- **Chạy `--fix` khi chưa commit.** Git là đường lui duy nhất.

## Tự làm thử

Cần Node, trong thư mục trống `mutation-lab`.

1. Tạo `price.js`:

```javascript
function discount(total, isMember) {
  if (isMember && total >= 100) return total * 0.9;
  return total;
}
module.exports = { discount };
```

2. Tạo `price.test.js`, cố ý yếu:

```javascript
const test = require('node:test');
const assert = require('node:assert');
const { discount } = require('./price');
test('member', () => assert.ok(discount(200, true) <= 200));
test('non member', () => assert.equal(discount(50, false), 50));
```

3. Chạy `node --test`, phải xanh.
4. Tạo `mutate.sh`; nó gieo ba lỗi lên bản sao, không đụng file gốc:

```bash
for m in 's/>= 100/> 100/' 's/0.9/1.1/' 's/(isMember /(true /'; do
  mkdir mutant && cp price.test.js mutant/
  sed "$m" price.js > mutant/price.js
  if cmp -s price.js mutant/price.js; then echo "invalid $m"
  elif (cd mutant && node --test >/dev/null 2>&1); then echo "survived $m"
  else echo "killed $m"; fi
  rm -r mutant
done
```

5. Chạy `sh mutate.sh`. Kỳ vọng lỗi thứ hai killed, hai lỗi còn lại survived.
6. Thêm hai assertion thật: `discount(100, true)` bằng 90 và `discount(100, false)` bằng 100.
7. Chạy lại `node --test` rồi `sh mutate.sh`.

Xong khi lệnh sau in `3`:

```bash
sh mutate.sh | grep -c '^killed'
```

## Đối chiếu với dự án của bạn

1. **"Xong" được định nghĩa bằng lệnh nào?** Đọc CLAUDE.md, CI, `package.json`. Thiếu thì ghi lệnh và yêu cầu in output.
2. **Có gì chặn Claude kết thúc khi check đỏ không?** Xem hook `Stop` trong `.claude/settings.json`. Chỉ thêm khi lệnh đủ nhanh và ổn định.
3. **Review có dùng ngữ cảnh mới không?** Mở agent và skill review. Tốt: nhận spec và diff, không có quyền sửa. Repo nhỏ, rủi ro thấp thì `/code-review` là đủ.
4. **Có `REVIEW.md` không?** Chỉ thêm khi review lặp lại nhận xét vô ích hoặc bỏ sót luật riêng.
5. **Test có rỗng không?** Tìm `skip`, `|| true`, `catch {}`. Mỗi chỗ cần lý do hoặc sửa.
6. **Test của logic quan trọng đã bị gieo lỗi thử chưa?** Chọn một module, gieo ba lỗi trên bản sao. Survivor thì xác nhận hành vi mong đợi rồi viết test. Code ít rủi ro thì bỏ qua.
7. **Làm yếu assertion có cần người duyệt không?** Xem quy tắc review PR; thiếu thì ghi vào CLAUDE.md.

## Nguồn

- [Best practices](https://code.claude.com/docs/en/best-practices), kiểm 19/12/2026
- [Code review (local)](https://code.claude.com/docs/en/code-review-local), kiểm 19/12/2026
