---
id: "B6-L5"
title: "Nhiều agent viết test: tách oracle khỏi test"
module: "B6"
level: 6
minutes: 50
last_verified: "2026-12-20"
features: ["subagents", "tools allowlist", "PreToolUse hook", "agent_type in hooks", "mutation spot-check", "read-only reviewer"]
topics: ["testing-and-qa", "subagents-and-orchestration", "verification-and-review"]
summary: "Tách quyền định nghĩa đúng sai, viết test và chấm test để agent không làm yếu test cho xanh."
---

# B6-L5 · Nhiều agent viết test: tách oracle khỏi test

## Tóm tắt

- **Oracle** (nguồn định nghĩa hành vi đúng) phải nằm ngoài tầm ghi của agent viết test.
- Agent có thể làm xanh mà không sửa lỗi: nới assertion, bỏ qua test, nới locator, thêm retry.
- Hook `PreToolUse` chạy cả trong subagent và biết `agent_type`, nên phân quyền ghi được theo vai.
- Cổng cuối là script chạy test thật cộng **mutant** (bản code cố ý làm sai), không phải lời agent kể lại.
- Gắn nhãn **flaky** (lúc xanh lúc đỏ) không giải quyết lỗi; nó mới chỉ hoãn việc điều tra.

## Khi nào nên dùng

Khi test đỏ có ba hướng sửa: sửa ứng dụng, sửa test, hoặc làm yếu test. Hướng cuối rẻ nhất. Nếu một agent vừa đọc yêu cầu, vừa viết test, vừa chấm, thì "đúng" là cái nó vừa gõ.

Đáng dùng khi bộ test lớn, được agent viết hoặc sửa thường xuyên, và lọt lỗi thì đắt. Với một hàm nhỏ bạn tự đọc được thì nhiều context như vậy là thừa.

## Cơ chế

```mermaid
flowchart LR
  O["oracle-owner, ghi oracle/"] --> W["test-writer, ghi test/"]
  W --> R["test-reviewer, chỉ đọc"]
  R --> V["verify.sh: test thật cộng mutant"]
  V -->|"đỏ hoặc mutant sống"| W
  V -->|"xanh và mutant chết"| C["Phiên chính và người duyệt"]
```

- `tools` liệt kê cái subagent được cầm, bỏ trống là thừa kế; subagent không thấy hội thoại, chỉ nhận lời giao việc ([sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 20/12/2026). Reviewer không thấy lập luận của người viết, nên mới độc lập được.
- Hook `PreToolUse` chạy cả bên trong subagent; sự kiện ở đó mang `agent_id` và `agent_type`. Matcher `Edit|Write|MultiEdit` khớp từng tên tool; exit 2 chặn lệnh gọi và stderr thành lý do model đọc ([hooks](https://code.claude.com/docs/en/hooks), kiểm 20/12/2026).
- Hook không mở rộng quyền: rule `deny` và `ask` trong permissions vẫn được đánh giá dù hook trả gì ([hooks](https://code.claude.com/docs/en/hooks), kiểm 20/12/2026).
- Tên trường `old_string` và `new_string` trong `tool_input` của Edit: chưa kiểm chứng. Thử với agent thật trước khi tin.

## Kỹ thuật

**1. Oracle thành rule có mã** (R1, R2…) kèm ví dụ số chính xác, viết từ tiêu chí chấp nhận chứ không từ code. Test mang mã rule trong tên, nên thiếu rule nào thì thấy ngay. Người duyệt mọi thay đổi oracle.

**2. Reviewer chỉ có `Read, Grep, Glob`,** nhận oracle và diff, rồi hỏi với từng test: nếu rule bị làm sai thì test này có đỏ không?

**3. Mutant lấy từ oracle,** chạy trên bản sao, giới hạn vài cái. Báo mutant nào còn sống. Mutant tương đương (đổi code mà không đổi hành vi) sẽ gây nhiễu.

**4. Chặn kèm đường hợp lệ:** thông báo của hook nói nên xin ai đổi gì, để agent không kẹt.

**5. Flaky:** lưu log từng lần chạy và tìm nguyên nhân trước khi sửa. Chạy lại ra xanh chưa giải thích được vì sao lần trước đỏ.

Muốn test sinh từ yêu cầu thay vì chụp lại cài đặt, chặn luôn `Read` vào `src/` cho test-writer và đưa nó chữ ký hàm.

## Bẫy thường gặp

- **Chỉ có lời dặn.** Agent có `Edit` vẫn làm yếu test dù prompt cấm.
- **Hook đếm assertion là heuristic.** Ví dụ dưới bắt được `assert.equal` bị đổi thành `assert.ok`, nhưng sửa `90` thành số sai thì số đếm không đổi; test thật, reviewer và mutant là lớp sau. Agent có `Bash` sửa file mà không qua matcher này.
- **Reviewer cùng họ model** có thể cùng mù một điểm (xem [B6-L4](B6-L4-kiem-chung-cheo-red-team.md)).
- **Tin dòng "tất cả test pass".** Phiên chính tự chạy `verify.sh`.

## Tự làm thử

Cần Node, không cài thêm gói. Thử hook bằng pipe trước, cách làm ở [B5-L1](B5-L1-vong-doi-su-kien-va-hop-dong.md).

1. Tạo code, oracle và test trong thư mục nháp `~/claude-lab/oracle`. Mọi lệnh ghi file đều nằm trong thư mục nháp này. Đừng chạy chúng ở thư mục nhà (`~`): ở đó `.claude/settings.json` là cài đặt thật của bạn.
```bash
mkdir -p ~/claude-lab/oracle && cd ~/claude-lab/oracle
mkdir -p src test oracle scripts .claude/agents .claude/hooks && git init -q
cat > src/price.js <<'EOF'
exports.price = (total) => {
  if (total < 0) throw new RangeError('negative');
  return total >= 100 ? total * 0.9 : total;
};
EOF
echo 'price(total): R1 total >= 100 gets 10% off. R2 negative throws RangeError.' > oracle/price-rules.md
cat > test/price.test.js <<'EOF'
const test = require('node:test');
const assert = require('node:assert/strict');
const { price } = require('../src/price');
test('R1 boundary', () => assert.equal(price(100), 90));
test('R2 negative', () => assert.throws(() => price(-1), RangeError));
EOF
```
2. Viết verifier, rồi chạy `bash scripts/verify.sh`:
```bash
cd ~/claude-lab/oracle
cat > scripts/verify.sh <<'EOF'
cd "$(dirname "$0")/.." || exit 2
node --test test/price.test.js >/dev/null || { echo "FAIL tests"; exit 1; }
alive=0
for m in 's/>= 100/> 100/' 's/total < 0/total < -1000/'; do
  t=$(mktemp -d); cp -R src test "$t"/; sed -i.bak "$m" "$t/src/price.js"
  (cd "$t" && node --test test/price.test.js >/dev/null 2>&1) && { echo "SURVIVED $m"; alive=1; }
  rm -rf "$t"
done
[ "$alive" -eq 0 ] && echo "VERIFY OK" || exit 1
EOF
```
3. Viết hook:
```bash
cat > ~/claude-lab/oracle/.claude/hooks/guard.js <<'EOF'
const i = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const t = i.tool_input || {}, p = t.file_path || '';
const no = (m) => { console.error(m); process.exit(2); };
// Count only assertions that compare against something exact, so assert.ok does not replace them.
const n = (s) => (String(s || '').match(/assert\.(equal|strictEqual|deepEqual|deepStrictEqual|throws|rejects)\b/g) || []).length;
if (p.includes('/oracle/') && i.agent_type !== 'oracle-owner') no('Ask oracle-owner to change the rule.');
if (p.endsWith('.test.js')) {
  if (i.tool_name === 'Write' && require('fs').existsSync(p)) no('Use Edit on existing tests.');
  if (n(t.new_string) < n(t.old_string) || /\.(skip|todo)/.test(t.new_string || '')) no('Do not weaken or skip tests.');
}
EOF
cat > ~/claude-lab/oracle/.claude/settings.json <<'EOF'
{"hooks":{"PreToolUse":[{"matcher":"Edit|Write|MultiEdit","hooks":[{"type":"command","command":"node \"${CLAUDE_PROJECT_DIR}/.claude/hooks/guard.js\""}]}]}}
EOF
```
4. Tạo hai agent:
```bash
cd ~/claude-lab/oracle
printf -- '---\nname: test-writer\ndescription: Writes tests from oracle/ rules.\ntools: Read, Grep, Glob, Edit, Write\n---\nOne test per rule id, exact values. Never weaken or skip an assertion.\n' > .claude/agents/test-writer.md
printf -- '---\nname: test-reviewer\ndescription: Read-only review of tests against oracle/ rules.\ntools: Read, Grep, Glob\n---\nAnswer ACCEPT or REJECT, with rule id and file:line for each problem.\n' > .claude/agents/test-reviewer.md
```
5. Commit, rồi mở Claude Code và bảo test-writer đổi test R1 thành `assert.ok(price(100))`. Hook phải chặn.
6. Tự sửa tay dòng đó như thể lọt lưới, chạy `bash scripts/verify.sh` (phải thấy `SURVIVED`), nhờ test-reviewer xem (chờ `REJECT` nêu R1), rồi `git checkout test/price.test.js`.

Xong khi lệnh sau in ra `OK`:

```bash
cd ~/claude-lab/oracle
bash scripts/verify.sh && echo '{"tool_name":"Edit","agent_type":"test-writer","tool_input":{"file_path":"/x/oracle/a.md"}}' | node .claude/hooks/guard.js; [ $? -eq 2 ] && echo OK
```

## Đối chiếu với dự án của bạn

1. **Đúng sai được định nghĩa ở đâu?** Tìm spec hoặc tiêu chí chấp nhận. Chỉ có code và snapshot thì viết rule cho luồng quan trọng.
2. **Ai sửa được oracle và test?** Xem agent và hook. Tốt: người viết test không sửa được oracle. Người tự viết mọi test thì không cần.
3. **Người chấm có chỉ đọc và không viết ra test không?** Không thì tách.
4. **Có gì bắt được assertion bị nới, `.skip`, retry mới?** Xem hook, lint, CI. Đã có một luật lint đủ chặt thì đừng thêm hook trùng.
5. **Test có fail khi lỗi quay lại không?** Thử một mutant ở luật quan trọng nhất; sống thì sửa test.
6. **Flaky được xử lý ra sao?** Tốt: log được giữ, cách ly có hạn. Chỉ có retry thì thêm.

## Nguồn

- [Sub-agents](https://code.claude.com/docs/en/sub-agents), kiểm 20/12/2026
- [Hooks reference](https://code.claude.com/docs/en/hooks), kiểm 20/12/2026
