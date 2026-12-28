var e=`---
week: 2026-W51
generated: 2026-12-19
items: 5
---

## Top 5 AI Software Development Trends of 2026
Tác giả: Latent Space (swyx)
Nguồn: https://latent.space/p/top-5-ai-dev-trends-2026/
Ngày đăng: 2026-12-17
Chủ đề: ai-engineering-trends, harness-engineering, planning-and-delegation, evals
Thời gian đọc: không rõ

Bài tóm tắt dòng phát triển của nghề kỹ sư AI: năm 2023 là gõ prompt cho LLM, năm 2024 là công cụ code AI trong editor, năm 2025 là phát triển kiểu **agentic** (agent tự quyết bước tiếp theo) ngay trong terminal. Sang 2026, các **agent harness** (lớp vỏ bọc model gồm tool, vòng lặp và quyền, như Claude Code hay Codex) gánh phần việc nền của việc code. Nhờ đó trọng tâm của kỹ sư chuyển sang lập plan, review code và **evals** (bộ đo chất lượng). Phần năm xu hướng chi tiết nằm ở bài gốc, đoạn trích chỉ cho thấy phần mở đầu.

## How Harbor Became the Standard for AI Agent Evals — Alex Shaw, Manifest
Tác giả: Latent Space (swyx)
Nguồn: https://latent.space/p/harbor/
Ngày đăng: 2026-12-15
Chủ đề: evals, permissions-and-safety
Thời gian đọc: không rõ

Cuộc trò chuyện với Alex Shaw, đồng sáng lập Manifest, công ty đứng sau Harbor, nhóm từng làm Terminal-Bench. Harbor trở thành khung chuẩn để đánh giá agent: ngay cả các phòng lab đại học cũng dùng cùng công cụ với các lab hàng đầu để dựng benchmark riêng. Alex đi qua một task Harbor cụ thể, bắt đầu từ **sandbox** (môi trường cô lập) nơi agent làm việc. Phần còn lại của buổi nói chuyện (cách chấm điểm, cách mở rộng) không có trong đoạn trích, chi tiết: xem bài gốc.

## automatically verifying software via loops of agony
Tác giả: Geoffrey Huntley
Nguồn: https://ghuntley.com/agony/
Ngày đăng: 2026-12-14
Chủ đề: verification-and-review, headless-and-ci
Thời gian đọc: không rõ

Huntley đặt tên "agony box" cho một cách tự động kiểm chứng phần mềm do AI sinh ra bằng vòng lặp liên tục gây áp lực lên code cho tới khi nó đứng vững. Ông mở đầu bằng nhận xét rằng quanh chủ đề **formal methods** (chứng minh hình thức tính đúng đắn của phần mềm) có nhiều tiếng ồn, trong khi mối quan tâm tới độ đúng đắn của code AI đang làm kiểu kiểm chứng này trở nên phổ biến. Bài hứa hướng dẫn tự dựng hệ thống này; cách làm cụ thể không có trong đoạn trích, chi tiết: xem bài gốc.

## NeurIPS 2026 Keynote - Evals: The Rest of the Iceberg and Horizons to Explore
Tác giả: Eugene Yan
Nguồn: https://eugeneyan.com/speaking/neurips-2026
Ngày đăng: 2026-12-12
Chủ đề: evals
Thời gian đọc: không rõ

Đây là trang giới thiệu bài keynote của Eugene Yan tại NeurIPS 2026 về evals. Đoạn trích rất ngắn, chỉ nêu hai ý: sắc thái nằm sau một điểm eval gộp (phần chìm của tảng băng), và hướng đi tiếp theo của eval. Nội dung chi tiết, ví dụ và khuyến nghị không có trong đoạn trích, chi tiết: xem bài gốc. Nên đọc như điểm vào chủ đề, rồi đối chiếu với **eval dataset** (bộ ca kiểm thử đại diện có kết quả mong đợi) của riêng bạn.

## Fragments: December 15
Tác giả: Martin Fowler
Nguồn: https://martinfowler.com/fragments/2026-12-15.html
Ngày đăng: 2026-12-15
Chủ đề: ai-engineering-trends
Thời gian đọc: không rõ

Martin Fowler ghi lại vài buổi thảo luận mở ở Thoughtworks Future of Software Development Retreat tổ chức tại Rishikesh, Ấn Độ. Ông nhấn mạnh việc nghe góc nhìn Ấn Độ về sự lên ngôi của **agentic engineering** (kỹ nghệ phần mềm có agent làm phần lớn việc) là quan trọng, vì đây là trung tâm phát triển phần mềm doanh nghiệp. Ông chỉ dự được một số buổi nên đây là ghi chú cá nhân, không phải bản tổng kết. Nội dung từng phiên không có trong đoạn trích, chi tiết: xem bài gốc.
`,t=`---
week: 2026-W52
generated: 2026-12-28
items: 2
---

## AI đang đưa chúng ta quay lại Waterfall, hay làm Agile rẻ hơn?
Tác giả: Thiệu Nguyễn (vividkit)
Nguồn: https://thieunv.substack.com/p/ai-ang-ua-chung-ta-quay-lai-waterfall
Ngày đăng: 2026-12-16
Chủ đề: planning-and-delegation, verification-and-review
Thời gian đọc: 10 phút
Điểm: 8/8 · bằng chứng 2, nguyên gốc 2, áp dụng 2, chiều sâu 2

Tác giả làm tính năng hẹn giờ xuất bản. Spec ngắn cho ra bản đầu có test xanh, nhưng thử trên dữ liệu thật thì lộ nhiều lỗ hổng: lộ giá, lộ link tải, sai thứ tự danh sách. Việc sửa mất hơn chục commit và hơn 650 dòng test.

Ông tách ba loại chi phí: tạo prototype giảm mạnh, học chỉ giảm khi prototype chạm phần rủi ro nhất, còn sửa sai không tự rẻ đi.

Quy trình 4 bước: **spec** (bản đặc tả) nhẹ một trang, kiểm chứng lát cắt rủi ro nhất, vòng lặp nhỏ sẵn sàng bỏ nhánh hỏng, và xếp lớp kiểm chứng. Phần cuối bị cắt, chi tiết: xem bài gốc.

## Claude Code với WordPress: quy trình lập trình theme, plugin và sửa site an toàn
Tác giả: Toàn Bùi (A Realistic Dreamer)
Nguồn: https://arealisticdreamer.com/claude-code-wordpress/
Ngày đăng: 2026-12-24
Chủ đề: instructions-and-rules, hooks, verification-and-review
Thời gian đọc: 12 phút
Điểm: 7/8 · bằng chứng 2, nguyên gốc 2, áp dụng 2, chiều sâu 1

Tác giả chia ba cách dùng Claude Code với WordPress theo mức rủi ro: bản local có Git, **WP-CLI** (công cụ dòng lệnh của WordPress) và **MCP** (giao thức nối agent với công cụ ngoài) vào site thật.

Mẫu CLAUDE.md có các "luật cứng": mỗi tính năng cần lệnh chứng minh kể cả ca 401/403/400, và "xong" nghĩa là dán kết quả thật. Một phiên 18 phút dựng plugin mẫu bắt được 4 lỗi nhờ các ca kiểm tra thất bại.

Hook chặn sửa \`wp-config.php\` chưa đủ nếu agent dùng lệnh shell, và Git không khôi phục được database. Phần cuối bị cắt, chi tiết: xem bài gốc.

# Đã loại

- [AI agent cho WordPress: agent làm được gì trên site của bạn và rủi ro cần chặn](https://arealisticdreamer.com/ai-agent-wordpress/) · 7/8 · Bài tốt nhưng cùng tác giả với bài WordPress đã chọn.
- [How Y Combinator Reinvented Itself for AI | Jared Friedman, Y Combinator](https://latent.space/p/how-y-combinator-reinvented-itself-for-ai-jared-friedman-y-combinator/) · 4/8 · Chủ yếu bàn kinh doanh startup và hạ tầng, ít bước nào bạn làm được với Claude Code.
- [Quoting Boris Cherny](https://simonwillison.net/2026/Dec/23/boris-cherny/) · 4/8 · Chỉ là một đoạn trích ngắn, nêu kết quả mà không giải thích cách làm.
- [[AINews] The $100M market for your company's data](https://latent.space/p/ainews-openhands-micro1/) · 3/8 · Bản tin tổng hợp về thương vụ mua bán, không phải bài về cách xây dựng với agent.
- [llm-anthropic 0.32](https://simonwillison.net/2026/Dec/22/llm-anthropic/) · 0/8 · Chỉ là ghi chú phát hành thêm hai model, không có nội dung để học.
`,n=`vendors:
- id: anthropic
  vi: Anthropic
  en: Anthropic
  hosts:
  - anthropic.com
  - claude.com
  - claude.ai
  - docs.claude.com
  - code.claude.com
  - platform.claude.com
  - claude.dev
- id: openai
  vi: OpenAI
  en: OpenAI
  hosts:
  - openai.com
  - chatgpt.com
  - developers.openai.com
  - platform.openai.com
- id: google
  vi: Google
  en: Google
  hosts:
  - blog.google
  - deepmind.google
  - ai.google.dev
  - developers.googleblog.com
  - gemini.google.com
  - cloud.google.com
  - aistudio.google.com
- id: testing
  vi: Công cụ kiểm thử
  en: Test tools
  hosts:
  - playwright.dev
  - appium.io
  - webdriver.io
news_categories:
- id: model
  vi: Model
  en: Model
- id: product
  vi: Sản phẩm
  en: Product
- id: dev-tool
  vi: Công cụ dev
  en: Developer tool
tools:
- id: claude-code
  vi: Claude Code
  vendor: anthropic
  keywords:
  - claude code
- id: claude-api
  vi: Claude API
  vendor: anthropic
  keywords:
  - claude api
  - anthropic api
  - messages api
  - claude agent sdk
- id: codex
  vi: Codex
  vendor: openai
  keywords:
  - codex
- id: chatgpt
  vi: ChatGPT
  vendor: openai
  keywords:
  - chatgpt
- id: openai-api
  vi: OpenAI API
  vendor: openai
  keywords:
  - openai api
  - responses api
  - agents sdk
  - openai agents sdk
- id: gemini-cli
  vi: Gemini CLI
  vendor: google
  keywords:
  - gemini cli
- id: gemini-app
  vi: Gemini app
  vendor: google
  keywords:
  - gemini app
- id: gemini-api
  vi: Gemini API
  vendor: google
  keywords:
  - gemini api
  - google ai studio
  - agent development kit
- id: playwright
  vi: Playwright
  keywords:
  - playwright
- id: webdriverio
  vi: WebdriverIO
  keywords:
  - webdriverio
  - wdio
- id: appium
  vi: Appium
  keywords:
  - appium
- id: github-actions
  vi: GitHub Actions
  keywords:
  - github actions
`,r=`domains:
- id: foundations
  vi: Nền tảng và model
  en: Foundations and models
- id: context
  vi: Context, token và bộ nhớ
  en: Context, tokens and memory
- id: extensions
  vi: Mở rộng agent
  en: Extending agents
- id: orchestration
  vi: Điều phối và tự động hóa
  en: Orchestration and automation
- id: quality
  vi: Chất lượng và an toàn
  en: Quality and safety
- id: products
  vi: Công cụ và sản phẩm
  en: Tools and products
topics:
- id: agent-fundamentals
  domain: foundations
  vi: Vòng lặp agent
  en: The agent loop
  scope: Cách một agent hoạt động bên trong, gồm vòng lặp gọi tool, lượt hội thoại và system prompt. Phần kỹ thuật bọc quanh agent thì dùng harness-engineering.
  keywords:
  - agent loop
  - agentic loop
  - tool use
  - tool call
  - tool calling
  - system prompt
- id: harness-engineering
  domain: foundations
  vi: Harness engineering
  en: Harness engineering
  scope: Thiết kế lớp bọc quanh model (chỉ dẫn, hook, công cụ, vòng phản hồi) để agent làm đúng và kiểm được. Cơ chế của một hook cụ thể thì dùng hooks.
  keywords:
  - harness
  - harness engineering
  - agent harness
  - scaffolding
  - feedback loop
- id: prompt-engineering
  domain: foundations
  vi: Prompt engineering
  en: Prompt engineering
  scope: Cách viết prompt, mô tả và brief để model hiểu đúng ý, kể cả few-shot và mẫu prompt. Chọn nội dung đưa vào context thì dùng context-and-tokens.
  keywords:
  - prompt engineering
  - prompting
  - prompt guide
  - system prompt
  - few-shot
  - prompt template
- id: models-and-releases
  domain: foundations
  vi: Model mới và năng lực
  en: New models and capabilities
  scope: Tin ra mắt model, system card, so sánh năng lực giữa các model của Anthropic, OpenAI và Google. Tính năng của một sản phẩm cụ thể thì dùng ai-assistants.
  keywords:
  - new model
  - model card
  - system card
  - reasoning model
  - frontier model
  - open-weight*
  - gpt-*
  - opus
  - sonnet
  - haiku
  - gemini pro
  - gemini flash
- id: ai-engineering-trends
  domain: foundations
  vi: Xu hướng nghề kỹ sư AI
  en: AI engineering trends
  scope: Bài nhìn xa về nghề kỹ sư AI, agentic engineering và tương lai phát triển phần mềm. Kỹ thuật cụ thể thì chọn chủ đề kỹ thuật tương ứng.
  keywords:
  - trend
  - agentic engineering
  - future of software
  - software development
  - vibe coding
  - ai engineer
  - career
- id: context-and-tokens
  domain: context
  vi: Context engineering
  en: Context engineering
  scope: Chọn và sắp xếp nội dung đưa vào context window, gồm đo context và nén. Giảm token hay chi phí thì dùng token-optimization.
  keywords:
  - context
  - context window
  - context engineering
  - compact*
  - context rot
- id: token-optimization
  domain: context
  vi: Tối ưu token và chi phí
  en: Token and cost optimization
  scope: Giảm token, chi phí và độ trễ bằng cache, chia tầng model, cắt metadata. Cách chọn nội dung cho context thì dùng context-and-tokens.
  keywords:
  - token
  - token usage
  - token budget
  - prompt cach*
  - cache hit
  - caching
  - cost
  - rate limit
  - effort
  - cheaper
- id: instructions-and-rules
  domain: context
  vi: Chỉ dẫn, rules và output style
  en: Instructions, rules and output styles
  scope: Nơi và cách đặt chỉ dẫn lâu dài cho agent như CLAUDE.md, rules, output style. Chỉ dẫn chạy bằng code thì dùng hooks.
  keywords:
  - claude.md
  - rules
  - instruction
  - output style
  - system prompt
  - settings
  - memory file
- id: memory-and-state
  domain: context
  vi: Bộ nhớ và trạng thái
  en: Memory and state
  scope: Giữ thông tin qua nhiều phiên bằng memory, checkpoint, file tiến độ và journal. Cấu hình chỉ dẫn tĩnh thì dùng instructions-and-rules.
  keywords:
  - memory
  - checkpoint
  - resume
  - handoff
  - persist*
  - precompact
- id: skills
  domain: extensions
  vi: Skill
  en: Skills
  scope: Viết, định tuyến và nạp skill (SKILL.md, description, progressive disclosure). Đóng gói skill để phân phối thì dùng plugins-and-distribution.
  keywords:
  - skill
  - slash command
  - progressive disclosure
  - skill.md
  - description routing
- id: mcp
  domain: extensions
  vi: MCP
  en: Model Context Protocol
  scope: 'Nối agent với công cụ và dữ liệu ngoài qua Model Context Protocol: transport, scope, viết server. Gọi API trực tiếp bằng SDK thì dùng agent-sdk.'
  keywords:
  - mcp
  - model context protocol
  - mcp server
  - connector
  - tool server
- id: plugins-and-distribution
  domain: extensions
  vi: Plugin và phân phối
  en: Plugins and distribution
  scope: Đóng gói, phân phối, cập nhật và rà plugin hoặc bộ kit cho nhiều người dùng.
  keywords:
  - plugin
  - marketplace
  - manifest
  - distribution
  - agentize
- id: hooks
  domain: extensions
  vi: Hook
  en: Hooks
  scope: 'Chạy code tất định ở các sự kiện của vòng lặp agent: chặn, bơm context, kiểm sau khi làm. Quyền cấp cho tool thì dùng permissions-and-safety.'
  keywords:
  - hook
  - pretooluse
  - posttooluse
  - userpromptsubmit
  - sessionstart
  - exit code 2
- id: agent-sdk
  domain: extensions
  vi: Agent SDK và API
  en: Agent SDK and APIs
  scope: Xây agent bằng code qua Agent SDK hoặc API của Anthropic, OpenAI, Google (tool calling, structured output). Dùng MCP để nối công cụ thì dùng mcp.
  keywords:
  - agent sdk
  - agents sdk
  - sdk
  - agent development kit
  - responses api
  - messages api
  - managed agents
  - function calling
  - structured output
- id: planning-and-delegation
  domain: orchestration
  vi: Lập plan và giao việc
  en: Planning and delegation
  scope: Viết plan có hợp đồng, handoff brief và /goal để giao việc cho agent. Chia việc cho nhiều agent song song thì dùng subagents-and-orchestration.
  keywords:
  - plan mode
  - planning
  - handoff
  - /goal
  - delegat*
  - spec
  - compounding
  - self-improv*
- id: subagents-and-orchestration
  domain: orchestration
  vi: Multi-agent và điều phối
  en: Subagents and orchestration
  scope: 'Chạy nhiều agent: subagent, giao thức điều phối, relay, advisor, chạy song song. Một team agent hay workflow động dài hơi thì dùng agent-teams-and-workflows.'
  keywords:
  - subagent
  - multi-agent
  - multi agent
  - orchestrat*
  - advisor
  - relay
  - parallel agent
- id: agent-teams-and-workflows
  domain: orchestration
  vi: Agent teams và workflow
  en: Agent teams and dynamic workflows
  scope: Đội agent tự phối hợp và workflow động tự chạy lâu dài. Chỉ giao việc cho một subagent thì dùng subagents-and-orchestration.
  keywords:
  - agent team
  - dynamic workflow
  - workflow
  - code mode
  - agent factory
  - autonomous agent
- id: headless-and-ci
  domain: orchestration
  vi: Chạy nền, headless và CI
  en: Headless, background and CI
  scope: 'Chạy agent không người trông: claude -p, CI, tác vụ hẹn giờ, worktree, agent nền. Kiểm thử phần mềm bằng tool thì dùng testing-and-qa.'
  keywords:
  - headless
  - claude -p
  - github actions
  - gitlab
  - ci/cd
  - scheduled task
  - routine
  - cron
  - background agent
  - worktree
- id: evals
  domain: quality
  vi: Eval cho agent
  en: Evals for agents
  scope: Đo chất lượng agent hoặc skill bằng bộ eval, benchmark, grader, baseline. Kiểm một kết quả cụ thể trước khi báo xong thì dùng verification-and-review.
  keywords:
  - eval
  - evaluation
  - benchmark
  - grader
  - llm judge
  - terminal-bench
  - swe-bench
  - eval dataset
- id: verification-and-review
  domain: quality
  vi: Kiểm chứng và code review
  en: Verification and code review
  scope: 'Kiểm một kết quả cụ thể là đúng: verify trước khi báo xong, code review, red-team, mutation. Đo chất lượng cả một agent hay skill bằng bộ chấm thì dùng evals.'
  keywords:
  - verification
  - verify*
  - code review
  - mutation
  - red-team
  - red team
  - formal methods
  aliases:
  - evals-and-verification
- id: testing-and-qa
  domain: quality
  vi: Kiểm thử và QA
  en: Testing and QA
  scope: 'Viết, chạy và giữ ổn định test phần mềm: Playwright, WebdriverIO, Appium, flaky, E2E. Đánh giá agent bằng eval thì dùng evals.'
  keywords:
  - testing
  - test automation
  - test suite
  - qa
  - playwright
  - webdriverio
  - appium
  - flaky
  - e2e
  - ios simulator
  - browser
- id: permissions-and-safety
  domain: quality
  vi: Quyền và an toàn
  en: Permissions and safety
  scope: Quyền của tool, chế độ duyệt, sandbox, bí mật, prompt injection và quyền riêng tư. Cơ chế viết hook nói chung thì dùng hooks.
  keywords:
  - permission
  - sandbox
  - auto mode
  - guardrail
  - prompt injection
  - security
  - secret*
  - privacy
  - rule of two
- id: desktop-app
  domain: products
  vi: App desktop, IDE và CLI
  en: Desktop app, IDE and CLI
  scope: Dùng Claude Code qua app desktop, VS Code, terminal và statusline. Cấu hình hành vi của agent thì dùng chủ đề kỹ thuật tương ứng.
  keywords:
  - desktop
  - desktop app
  - vs code
  - vscode
  - ide
  - cli
  - terminal
  - statusline
  - side chat
- id: ai-assistants
  domain: products
  vi: Trợ lý AI và tìm hiểu sâu
  en: AI assistants and deep research
  scope: Tính năng của trợ lý dành cho người dùng như ChatGPT, Gemini app, Claude app, deep research, voice. Ra mắt một model mới thì dùng models-and-releases.
  keywords:
  - chatgpt
  - gemini app
  - claude app
  - deep research
  - voice mode
  - canvas
  - notebooklm
`;export{e as i,n,t as r,r as t};