# Đối chiếu harness: câu hỏi của mọi bài học

Trang này gom câu hỏi đối chiếu của từng bài. Cách dùng cho một agent đang làm trong dự án khác:

1. Đọc harness hiện có trước: CLAUDE.md và rules, skill, agent, hook, settings, MCP, plugin, CI.
2. Đọc hết các câu hỏi dưới đây, giữ lại những nhóm hợp với dự án.
3. Mở trang chi tiết của nhóm đó để biết xem ở đâu, thế nào là tốt, thiếu thì làm gì. Trả lời bằng bằng chứng `file:dòng`.
4. Chỉ mở bài học của những câu mà dự án còn thiếu hoặc làm khác.
5. Báo ba nhóm: đã có, nên thêm (tối đa năm việc, việc lợi nhất trước), không cần và vì sao. Hỏi người dùng trước khi sửa file.

Cách làm khác với bài học không có nghĩa là sai: giữ nguyên thứ đang chạy tốt nếu không có lý do rõ để đổi.

## Nền móng và giải phẫu một harness

Chi tiết: [B0](harness-check/B0.md)

- [B0-L1 · Vòng lặp agent từ bên trong](lessons/B0-L1-vong-lap-agent-tu-ben-trong.md): Lệnh test và build trả về bao nhiêu chữ? Lệnh nào tự chạy, phải hỏi, bị cấm? Matcher có khớp đúng tool mà hook chờ không? Dữ liệu cấm đọc có còn đường khác không? Lượt không người trực làm gì khi gặp prompt?
- [B0-L2 · Context window và kế toán token](lessons/B0-L2-context-window-va-ke-toan-token.md): Chi phí cố định lúc mở phiên là bao nhiêu? Có rules nào chỉ cần cho một phần repo mà nạp mọi lúc? Có skill hay agent nào khai `model:` khác phiên chính? Log và báo cáo test vào context thế nào? Hook nào chèn chữ vào mỗi lượt?
- [B0-L3 · Hệ thống quyền: chế độ, luật, auto mode và sandbox](lessons/B0-L3-he-thong-quyen-che-do-luat.md): Hành động nào đi ra ngoài máy, và mỗi cái ở allow, ask hay deny? Mỗi luật quan trọng còn đường vòng nào? Lượt không người trông gặp ask thì sao? Có điều cấm nào chỉ nằm trong prompt hoặc CLAUDE.md? File bí mật có luật deny không, và ai đọc được bằng script? Đội có biết `autoMode` không chia sẻ được qua repo?
- [B0-L4 · Giải phẫu một harness: lập bản đồ các lớp](lessons/B0-L4-lap-ban-do-mot-harness.md): Quy tắc nào sai thì hậu quả nặng mà chỉ được dặn bằng chữ? Mọi hook trong settings có trỏ tới script đang tồn tại, và ngược lại? Hook gác lỗi thì chuyện gì xảy ra? File nào do gói bên ngoài sở hữu, và có ai sửa tay không? Trước khi cập nhật gói có cách xem trước và quay lại không? Cấu hình chung và cấu hình cá nhân đã tách chưa?
- [B0-L5 · Tự định vị dự án trên 8 cấp](lessons/B0-L5-tu-dinh-vi-tren-8-cap.md): Cấp 3: chỉ dẫn có thật và còn đúng không? Cấp 4: lỗi lặp có biến thành luật hay test không? Cấp 5: skill và MCP nào đang được dùng, cái nào chỉ nằm đó? Cấp 6: agent nhận phản hồi tự động gì sau khi sửa code? Cấp 7: job không người trông có mode quyền, trần lượt và cách dọn rõ ràng không? Cấp 8: đội agent có giải bài toán mà một phiên không giải được không? Điều "phải luôn đúng" là lời dặn hay hook?

## Lớp chỉ dẫn và ngân sách context

Chi tiết: [B1](harness-check/B1.md)

- [B1-L1 · CLAUDE.md, rules và phạm vi chỉ dẫn](lessons/B1-L1-claude-md-rules-va-pham-vi.md): CLAUDE.md gốc dài bao nhiêu? Có đoạn nào chỉ đúng cho một thư mục? Rule nào không có `paths`? Luật "cấm tuyệt đối" được thi hành ở đâu? Sở thích cá nhân có lẫn vào file chung? Có chỗ nào mâu thuẫn hoặc chép lại nguồn khác?
- [B1-L2 · Bơm context bằng hook](lessons/B1-L2-bom-context-bang-hook.md): Giá trị nào đang được dặn bằng chữ mà sai thì tốn kém? Hook bơm nào dùng `cwd` cho thông tin dự án? Khối bơm dài bao nhiêu? Hook lỗi có để lại dấu vết không? Có bài kiểm input giả không? Subagent và phiên chính có nhận cùng đường dẫn không?
- [B1-L3 · Ngân sách metadata: skill, MCP, plugin](lessons/B1-L3-ngan-sach-metadata-skill-mcp-plugin.md): Skill chiếm bao nhiêu trong `/context`? Skill nào chỉ người chạy mà chưa khoá? Skill nào chưa từng được gọi? Mô tả nào dài hoặc chồng nhau? Server MCP nào đang bật mà không dùng? Tool search có đang tắt không? Có bộ câu thử định tuyến không?
- [B1-L4 · Output style: đổi hành vi ở tầng hệ thống](lessons/B1-L4-output-style-doi-hanh-vi.md): Yêu cầu về giọng hay khung nào đang bị gõ lặp? CLAUDE.md có đoạn chỉ đúng khi review hay giải thích? Style tự viết có `keep-coding-instructions: true` đúng chính tả không? Có quy tắc an toàn nào chỉ nằm trong style? Style có lặp lại điều đã nói ở chỗ khác không? Subagent nào được kỳ vọng theo style?
- [B1-L5 · Tường lửa context: chặn lần đọc làm ngập phiên](lessons/B1-L5-tuong-lua-context.md): Thư mục sinh tự động nào lớn? Đã có hook hoặc deny rule nào che chúng chưa? Matcher có phủ mọi tool đọc không? Thông báo chặn có nói cách làm khác không? Hook hỏng thì sao? Thứ không được phép đọc có đang chỉ dựa vào hook? Trước và sau, `/context` khác nhau thế nào?

## Lên kế hoạch, giao việc, đánh giá, đúc kết

Chi tiết: [B2](harness-check/B2.md)

- [B2-L1 · Plan kiểm được: tiêu chí xong, phần loại trừ và điều kiện dừng](lessons/B2-L1-plan-co-hop-dong.md): Tiêu chí xong có lệnh không? Lệnh kiểm có được ghi sẵn không? Có mục loại trừ và điều kiện dừng không? Ai duyệt plan, ở đâu? Hành động không đảo ngược có bị chặn thật không? Plan cũ có còn đúng trạng thái không?
- [B2-L2 · Giao việc: handoff brief và /goal](lessons/B2-L2-giao-viec-handoff-brief-va-goal.md): Prompt giao việc trong skill và agent có nêu file được sửa và lệnh nghiệm thu không? Subagent báo kết quả theo dạng nào? Ghi chú bàn giao có cho biết điều gì đã được kiểm không? Lệnh goal hay prompt chạy dài có đòi bằng chứng in ra không? Chạy không người trông ở đâu? Hook có bị tắt không?
- [B2-L3 · Đánh giá: kiểm chứng trước khi nói xong](lessons/B2-L3-danh-gia-kiem-chung-truoc-khi-noi-xong.md): "Xong" được định nghĩa bằng lệnh nào? Có gì chặn Claude kết thúc khi check đỏ không? Review có dùng ngữ cảnh mới không? Có `REVIEW.md` không? Test có rỗng không? Test của logic quan trọng đã bị gieo lỗi thử chưa? Làm yếu assertion có cần người duyệt không?
- [B2-L4 · Đúc kết: biến lỗi lặp lại thành luật và kiểm tra](lessons/B2-L4-duc-ket-loi-lap-thanh-luat-va-kiem-tra.md): CLAUDE.md dài bao nhiêu? Lời dặn nào lặp mà kiểm được bằng máy? Mỗi kiểm tra có test không? Sự cố được ghi ở đâu? Quyết định bền có tách khỏi nhật ký không? Auto memory có gì? Ai duyệt thay đổi harness?

## Kỹ thuật viết skill

Chi tiết: [B3](harness-check/B3.md)

- [B3-L1 · Giải phẫu SKILL.md: description là bộ định tuyến](lessons/B3-L1-giai-phau-skill-md-description.md): Skill có tác dụng phụ nào model vẫn tự gọi được? Mô tả có mở đầu bằng việc skill làm không? `description` cộng `when_to_use` có vượt 1.536 ký tự không? Skill gần nhau có ranh giới rõ không? Mô tả có khớp cách nói của người dùng không? Có bộ câu thử định tuyến trong repo không?
- [B3-L2 · Progressive disclosure: references, scripts, assets](lessons/B3-L2-progressive-disclosure-references-scripts.md): Thân skill nào dài? Mỗi đường dẫn có điều kiện nạp không? Có file mồ côi hay đường dẫn gãy không? Luật an toàn nằm ở đâu? Có bước "đếm, lọc, định dạng" đang viết bằng chữ không? Script đi kèm có gọi qua `${CLAUDE_SKILL_DIR}` không? Có đo trước khi tách không?
- [B3-L3 · Gate, flag và hợp đồng hành vi](lessons/B3-L3-gate-flag-va-hop-dong-hanh-vi.md): Skill có tác dụng phụ nào model tự gọi được? Câu "không bao giờ", "chỉ được" nào chỉ là chữ? Skill có flag thì dòng mặc định có được viết ra và an toàn không? Hai mode cùng lúc thì sao? Flag "bỏ qua" có báo lỗ hổng không? Có ai tưởng `allowed-tools` là giới hạn không? Hook đã được thử bằng input giả chưa?
- [B3-L4 · Đo skill bằng eval](lessons/B3-L4-do-skill-bang-eval.md): Skill nào được tự gọi mà chưa có ca nào? Có ca âm gần từ khoá không? Prompt có giống cách người dùng gõ không? Grader nào là `llm` mà code kiểm được? Có so với baseline không? CI có ghim model, judge, trần chi phí và `.gitignore` cho `evals/results/` không? Ca của skill có tác dụng phụ có chạm hệ thống thật không? Có kết quả nền trước lần sửa gần nhất không?

## MCP, plugin và phân phối

Chi tiết: [B4](harness-check/B4.md)

- [B4-L1 · MCP từ bên trong: transport, scope, chi phí token](lessons/B4-L1-mcp-tu-ben-trong-transport-scope.md): Server nào đang nạp, từ scope nào? Có khoá ghi thẳng trong cấu hình không? Tool ghi hoặc xoá có bị allow không? Có rule `mcp__` nào vô hiệu không? CI có chạy `claude -p` trên repo có `.mcp.json` không? Server nào thay được bằng CLI?
- [B4-L2 · Tự viết MCP server và CLI cho agent](lessons/B4-L2-tu-viet-mcp-server-va-cli-cho-agent.md): Agent đang gọi script nào qua `Bash`? Logic có tách khỏi phần đọc tham số không? Đầu ra có trần không? Thao tác ghi có tách khỏi thao tác đọc không? Rule quyền cấp theo tool hay cả server? CI xử lý `.mcp.json` thế nào? Có server nào thừa không?
- [B4-L3 · Plugin: cấu trúc, manifest, marketplace, bảo mật](lessons/B4-L3-plugin-cau-truc-manifest-marketplace.md): Project đang bật plugin nào, từ nguồn nào? Ai đã đọc hook, `.mcp.json`, `bin/` của chúng? Người mới có cài đủ plugin không? Skill trong `.claude/` có bị chép sang repo khác không? Manifest có `name`, `version`, `description` và qua `--strict` trong CI không? Phụ thuộc có range và tag phát hành không? Marketplace ngoài có tự cập nhật không?
- [B4-L4 · Phân phối và vận hành một bộ harness dùng chung](lessons/B4-L4-phan-phoi-va-van-hanh-bo-harness-dung-chung.md): Harness đến từ đâu? Có bản chép nào ở nhiều repo đã lệch nhau không? File nhận từ nơi khác có mã băm gốc không? Mỗi plugin mình phát hành dùng chiến lược version nào? CI có chạy `claude plugin validate` không? Phụ thuộc có range và tag không? Marketplace nào đang tự cập nhật? Skill mượn mã mở có kèm giấy phép không?

## Hook: guardrail và cảm biến phản hồi

Chi tiết: [B5](harness-check/B5.md)

- [B5-L1 · Vòng đời sự kiện và hợp đồng vào/ra của hook](lessons/B5-L1-vong-doi-su-kien-va-hop-dong.md): Quy tắc chữ nào đang bị bỏ qua lặp lại? Hook chặn nào có đường thoát bằng exit 1? Matcher có rộng hơn cần không? Lý do chặn có chỉ đường khác không? Hook có test bằng JSON giả không? Có công tắc tắt hook mà agent tự ghi được không?
- [B5-L2 · Guardrail chặn và giao thức xin phép](lessons/B5-L2-guardrail-va-giao-thuc-xin-phep.md): Việc nào ở đây không hoàn tác được? Mỗi hook chặn làm gì khi input hỏng hoặc bị crash? Hook có test cho ca phải cho qua không? Thông báo chặn có bước kế tiếp không? Hook có trả `allow` hay `updatedInput` không? Agent mở khoá được bằng gì? CLAUDE.md có nói phải làm gì khi bị chặn không?
- [B5-L3 · Cảm biến phản hồi: linter hành vi và hook Stop](lessons/B5-L3-cam-bien-phan-hoi-va-hook-stop.md): Agent có hay báo xong mà chưa chạy kiểm tra không? Tầng kiểm tra nào chạy dưới vài chục giây? Hook Stop hiện có đọc `stop_hook_active` và đếm vòng không? Lỗi hạ tầng có bị tính là test đỏ không? `timeout` có khai trong settings và lớn hơn ngân sách script không? Cảm biến nào đang chặn dựa trên phỏng đoán? `reason` có cấm sửa test để qua không?
- [B5-L4 · Bí mật, prompt injection và Rule of Two](lessons/B5-L4-bi-mat-injection-va-rule-of-two.md): Agent nào đủ cả ba tính chất? Agent đọc nội dung ngoài có khai `tools` không? File nào agent ghi được mà bước sau tin? Bí mật có nằm trong repo hay CLAUDE.md không? Phiên chạy tự động dùng chế độ quyền nào? Việc chặn mạng dựa vào deny rule hay sandbox? Hook an toàn nào fail-open?
- [B5-L5 · Dựng hook bền: thư viện, hiệu năng, test](lessons/B5-L5-dung-hook-ben-thu-vien-hieu-nang.md): Mỗi hook hỏng theo hướng nào? Hook chặn có test không? Có đặt `timeout` không? Bao nhiêu tiến trình chạy cho một lệnh Bash? Crash xem ở đâu? Sự cố cũ đã thành test chưa? Có guardrail nào nằm trong mod không?

## Multi-agent, điều phối và kiểm chứng

Chi tiết: [B6](harness-check/B6.md)

- [B6-L1 · Subagent: giới hạn tool, chia tầng model, cô lập context](lessons/B6-L1-subagent-gioi-han-tool-va-model.md): Agent nào không khai `tools`? Agent nào đọc nội dung ngoài mà còn có shell hoặc tool mạng? Agent review có `Edit` hoặc `Write` không? Model của mỗi agent có lý do không? Lời giao việc có tự đủ không? Kết quả của agent được ai kiểm?
- [B6-L2 · Giao thức điều phối](lessons/B6-L2-giao-thuc-dieu-phoi.md): Có khuôn giao việc dùng chung không? Báo cáo của worker có nêu việc còn dở không? File dùng chung do ai sửa? Có lệnh kiểm tra chung sau khi gộp không? Ghi song song có cách ly bằng cơ chế không? Có trần số worker và chi phí không?
- [B6-L3 · Mẫu relay và advisor: subagent không hỏi được người dùng](lessons/B6-L3-mau-relay-va-advisor.md): Agent nào được bảo "hỏi người dùng"? Câu hỏi lặp lại của dự án đã được hỏi ở phiên chính chưa? Cách báo thiếu thông tin có được định nghĩa không? Cuộc hỏi đáp dài có điểm dừng và file ghi lại không? Hành động không đảo ngược có dựa vào lời agent không? Quy trình nào phụ thuộc advisor tool?
- [B6-L4 · Kiểm chứng chéo: red-team và best-of-N](lessons/B6-L4-kiem-chung-cheo-red-team.md): Thay đổi rủi ro cao được ai review? Reviewer có chỉ đọc không? Finding có bắt buộc kèm bằng chứng không? Tiêu chí chấm có viết ra không? Đã dùng review có sẵn chưa? Fan-out có số đo không?
- [B6-L5 · Nhiều agent viết test: tách oracle khỏi test](lessons/B6-L5-multi-agent-tach-oracle.md): Đúng sai được định nghĩa ở đâu? Ai sửa được oracle và test? Người chấm có chỉ đọc và không viết ra test không? Có gì bắt được assertion bị nới, `.skip`, retry mới? Test có fail khi lỗi quay lại không? Flaky được xử lý ra sao?

## Trạng thái, bộ nhớ, khôi phục và tối ưu token

Chi tiết: [B7](harness-check/B7.md)

- [B7-L1 · Compact và khôi phục](lessons/B7-L1-compact-va-khoi-phuc.md): Trạng thái nào phải sống qua compact? Có hook `SessionStart` khớp `compact` không? `PreCompact` in gì ra stdout? Output bơm lại có dưới 10.000 ký tự, cảnh báo đứng trước không? Hành động không đảo ngược có dựa vào trí nhớ của model không? File trạng thái có lộ bí mật không? Hook có test không?
- [B7-L2 · Kho trạng thái bền cho việc dài](lessons/B7-L2-kho-trang-thai-ben-cho-viec-dai.md): Phiên mới biết bước tiếp theo từ đâu? Có sự thật nào ghi ở hai nơi không? `completed` có trỏ tới bằng chứng không? Ai kiểm schema? Có gì quan trọng chỉ nằm trên một máy không? File trạng thái có chứa credential hay dữ liệu khách không? File do lệnh Bash hoặc subagent tạo có được commit ở mốc không?
- [B7-L3 · Bộ nhớ dài hạn và phiên](lessons/B7-L3-bo-nho-dai-han-va-phien.md): Quy ước của team nằm ở đâu? Có điều "không được phép sai" nào chỉ dựa vào lời dặn không? Việc nhiều ngày có điểm làm tiếp trong file không? `MEMORY.md` có vượt 200 dòng hoặc 25KB không? Ký ức nào đã hết hạn? Subagent khai `memory:` gì? Transcript có chứa bí mật không?
- [B7-L4 · Tối ưu token toàn diện](lessons/B7-L4-toi-uu-token-toan-dien.md): Có số gốc cho một workflow chuẩn không? Skill nào đổi model giữa hội thoại chính? Mỗi agent có `model` hợp vai không? Lệnh nào đổ nguyên log vào context? Số worker song song có trần không? Công cụ đo có lưu prompt hay đọc credential không?

## Chạy nền, headless và CI

Chi tiết: [B8](harness-check/B8.md)

- [B8-L1 · Headless: claude -p và JSON có khuôn](lessons/B8-L1-headless-claude-p-va-json.md): Mọi lệnh `claude -p` có trần không? Script đọc kết quả thế nào? Gate hỏng thì sao? Quyền có rộng hơn việc cần không? Script có biết mình nạp gì không? Có input của người ngoài không? Phiên bản CLI có ghim không?
- [B8-L2 · Chạy theo lịch và theo mục tiêu](lessons/B8-L2-chay-theo-lich-va-muc-tieu.md): Việc định kỳ nào đang chạy, bằng cơ chế nào? Chạy hai lần có hại không? Chạy muộn thì kết quả còn đúng không? Chốt nào chỉ là chữ? Quyền và connector có hẹp không? Ai biết khi job không chạy?
- [B8-L3 · Claude trong CI](lessons/B8-L3-claude-trong-ci.md): Claude đang chạy ở đâu trong CI? Job đó đọc gì và được làm gì? Cấu hình của PR có được nạp không? Step nào thấy secret? Đủ trần chưa? Kết quả hỏng thì sao? Log có được che trước khi gửi không?
- [B8-L4 · Song song an toàn: worktree và quản lý tiến trình](lessons/B8-L4-song-song-an-toan-worktree-tien-trinh.md): Việc song song đang được cô lập không? Base có đúng không? Worktree mới chạy được test không? Cổng và thiết bị có chia theo slot không? Tiến trình mồ côi có bị phát hiện không? Có quy tắc dọn worktree không? Luật cho phép đã nhớ có quá rộng không?

## Agent teams, dynamic workflows và agent factory

Chi tiết: [B9](harness-check/B9.md)

- [B9-L1 · Agent teams và nhắn tin giữa phiên](lessons/B9-L1-agent-teams-va-nhan-tin-giua.md): Có quy tắc chọn subagent hay đội không? Biến bật đội có nằm trong settings của repo không? Spawn prompt có đủ bối cảnh và chỉ rõ ai sửa file nào không? Có quality gate bằng hook không, và nó kiểm gì? Điều kiện dừng được viết sẵn chưa? Quy trình có dựa vào duyệt plan hay tin nhắn làm sự đồng ý không? Đội dùng Desktop đã biết giới hạn chưa?
- [B9-L2 · Dynamic workflows và Code Mode](lessons/B9-L2-dynamic-workflows-va-code-mode.md): Quy trình fan-out nào đang viết bằng văn xuôi mà lẽ ra phải giống nhau mỗi lần? Workflow đã lưu có được review không? Workflow nào vừa phân tích vừa sửa mà không có điểm người duyệt? Tiêu chí dừng và trần chi phí nằm ở đâu? Thao tác không đảo ngược có bị chặn bằng deny rule hay hook không? Hook bảo vệ có phủ cả `Grep`, `Glob` và đặt `onFailure` không? Có muốn cấm hai tính năng này cho cả đội không?
- [B9-L3 · Agent factory: từ khẩu hiệu đến công cụ](lessons/B9-L3-agent-factory-tu-khau-hieu-den.md): Skill nào đã được đo so với không có skill? Mỗi skill tự kích hoạt có case nên bật và case không nên bật chưa? CI đọc `Δ` hay chỉ exit code? Agent nào thiếu `tools` tường minh hoặc có field gõ sai? Agent sinh nội dung có quyền rộng hơn việc của nó không? Phát hành có version và người duyệt không? Ai khai tử skill, theo luật nào?
- [B9-L4 · Agent SDK: dựng agent ngoài Claude Code](lessons/B9-L4-agent-sdk-dung-agent-ngoai-claude.md): Việc này có cần SDK không? Tool hẹp bằng `tools` hay chỉ duyệt sẵn bằng `allowedTools`? Luật bắt buộc có nằm ở hook có test và `onFailure: "block"` không? Có đủ `maxTurns`, `maxBudgetUsd` và timeout của job CI không? Code có đọc `is_error` và bắt exception không? `settingSources` và auto memory có được đặt chủ ý không? Đăng nhập bằng gì, ai trả tiền, transcript lưu ở đâu, ai đọc được?

## Chuyên đề

Chi tiết: [CD](harness-check/CD.md)

- [CD-L1 · Khai thác tối đa Opus 5.6: giao việc lớn, đưa ảnh, đặt giới hạn kiểm tra](lessons/CD-L1-khai-thac-toi-da-opus-5-6.md): Prompt, skill giao việc có thước đo kiểm được không? Có luật nào buộc kiểm lặp không? Vòng review có trần và dùng context mới không? Skill làm việc với UI có nhận ảnh và hỏi chỗ lệch không? Còn luật văn phong cũ không? Effort và model có được thử lại sau khi đổi đời chưa? "Không cần hỏi" có giới hạn ở việc quay lại được không?
- [CD-L2 · MCP gateway: gom skill, tool và API về một cổng có kiểm soát](lessons/CD-L2-mcp-gateway-gom-skill-tool-api.md): Dự án có thật sự cần gateway không? Ai giữ khoá nào? Mỗi thao tác đã xếp vào đọc, ghi, phá huỷ chưa? Settings có cho phép sẵn `mcp__<server>__*` cho server nào ghi được không? Định nghĩa tool của server ngoài đổi thì có ai biết không? Thao tác hàng loạt có người duyệt không, và agent có tự sửa được luật duyệt không? Đã có test cho lớp kiểm soát chưa?
