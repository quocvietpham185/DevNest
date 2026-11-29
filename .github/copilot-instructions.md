# GitHub Copilot & AI Assistant Instructions — DevNest

1. Tuân thủ giới hạn bảo mật trong `CLAUDE.md` và `AGENTS.md`: không bao giờ đưa secret, service-role key hoặc dữ liệu người dùng thật vào gợi ý hay test fixture.
2. Mọi endpoint AI mới trong `server/src/routes/ai.ts` phải kiểm tra kiểu dữ liệu đầu vào (`400`), có timeout (`AbortSignal.timeout`), và có nhánh fallback xác định (`extractive-fallback` / `keyword-fallback` / `template-fallback`) kèm trường `source`.
3. Mọi luồng người dùng chính (`NewPost`, `ShareRepo`, `RepoDetail`) phải có test hành vi Playwright trong `e2e/` mô phỏng Supabase cục bộ tại `127.0.0.1:4190`.
4. Trước khi mở PR vào `main`, chạy đủ: `npm run lint`, `npm test`, `npm run eval:ai`, `npm run build`.
