-- DevNest — Rich Sample Seed Data (run AFTER supabase/schema.sql in Supabase SQL Editor)
-- Idempotent: safe to run multiple times without duplicating rows.

do $$
declare
  v_u1 uuid := '11111111-1111-4111-8111-111111111111';
  v_u2 uuid := '22222222-2222-4222-8222-222222222222';
  v_u3 uuid := '33333333-3333-4333-8333-333333333333';
  v_u4 uuid := '44444444-4444-4444-8444-444444444444';
  v_u5 uuid := '55555555-5555-4555-8555-555555555555';

  v_t_react uuid; v_t_ts uuid; v_t_pg uuid; v_t_supa uuid;
  v_t_ai uuid; v_t_node uuid; v_t_tw uuid; v_t_docker uuid;
  v_t_py uuid; v_t_next uuid; v_t_devops uuid; v_t_sys uuid;
  v_t_fe uuid; v_t_be uuid; v_t_db uuid; v_t_tools uuid;

  v_p1 uuid := 'aaaa1111-1111-4111-8111-111111111111';
  v_p2 uuid := 'aaaa2222-2222-4222-8222-222222222222';
  v_p3 uuid := 'aaaa3333-3333-4333-8333-333333333333';
  v_p4 uuid := 'aaaa4444-4444-4444-8444-444444444444';
  v_p5 uuid := 'aaaa5555-5555-4555-8555-555555555555';
  v_p6 uuid := 'aaaa6666-6666-4666-8666-666666666666';

  v_j1 uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_j2 uuid := 'bbbb2222-2222-4222-8222-222222222222';
  v_j3 uuid := 'bbbb3333-3333-4333-8333-333333333333';
  v_j4 uuid := 'bbbb4444-4444-4444-8444-444444444444';
  v_j5 uuid := 'bbbb5555-5555-4555-8555-555555555555';

  v_q1 uuid := 'cccc1111-1111-4111-8111-111111111111';
  v_q2 uuid := 'cccc2222-2222-4222-8222-222222222222';
  v_q3 uuid := 'cccc3333-3333-4333-8333-333333333333';
  v_q4 uuid := 'cccc4444-4444-4444-8444-444444444444';
  v_q5 uuid := 'cccc5555-5555-4555-8555-555555555555';

  v_r1 uuid := 'dddd1111-1111-4111-8111-111111111111';
  v_r2 uuid := 'dddd2222-2222-4222-8222-222222222222';
  v_r3 uuid := 'dddd3333-3333-4333-8333-333333333333';
  v_r4 uuid := 'dddd4444-4444-4444-8444-444444444444';
  v_r5 uuid := 'dddd5555-5555-4555-8555-555555555555';
  v_r6 uuid := 'dddd6666-6666-4666-8666-666666666666';
  v_r7 uuid := 'dddd7777-7777-4777-8777-777777777777';
  v_r8 uuid := 'dddd8888-8888-4888-8888-888888888888';
  v_r9 uuid := 'dddd9999-9999-4999-8999-999999999999';
  v_r10 uuid := 'ddddaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  v_r11 uuid := 'ddddbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  v_r12 uuid := 'ddddcccc-cccc-4ccc-8ccc-cccccccccccc';
  v_r13 uuid := 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
  v_r14 uuid := 'ddddeeee-eeee-4eee-8eee-eeeeeeeeeeee';
  v_r15 uuid := 'ddddffff-ffff-4fff-8fff-ffffffffffff';
  v_r16 uuid := 'dddd0000-0000-4000-8000-000000000000';

  v_a1 uuid := 'eeee1111-1111-4111-8111-111111111111';
  v_a2 uuid := 'eeee2222-2222-4222-8222-222222222222';
  v_a3 uuid := 'eeee3333-3333-4333-8333-333333333333';
  v_a4 uuid := 'eeee4444-4444-4444-8444-444444444444';
  v_a5 uuid := 'eeee5555-5555-4555-8555-555555555555';
  v_a6 uuid := 'eeee6666-6666-4666-8666-666666666666';
  v_a7 uuid := 'eeee7777-7777-4777-8777-777777777777';
  v_a8 uuid := 'eeee8888-8888-4888-8888-888888888888';
begin
  -- 1. Demo users (password for all: DevNest123!)
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, confirmation_token, recovery_token, email_change_token_new, email_change,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) values
    ('00000000-0000-0000-0000-000000000000', v_u1, 'authenticated', 'authenticated', 'viet.demo@devnest.local', crypt('DevNest123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}'::jsonb, '{"user_name":"quocvietpham185"}'::jsonb, now() - interval '30 days', now()),
    ('00000000-0000-0000-0000-000000000000', v_u2, 'authenticated', 'authenticated', 'vien.demo@devnest.local', crypt('DevNest123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}'::jsonb, '{"user_name":"quocvien0123"}'::jsonb, now() - interval '28 days', now()),
    ('00000000-0000-0000-0000-000000000000', v_u3, 'authenticated', 'authenticated', 'minhanh@devnest.local', crypt('DevNest123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}'::jsonb, '{"user_name":"minhanh_dev"}'::jsonb, now() - interval '20 days', now()),
    ('00000000-0000-0000-0000-000000000000', v_u4, 'authenticated', 'authenticated', 'hoangnam@devnest.local', crypt('DevNest123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}'::jsonb, '{"user_name":"hoangnam_fe"}'::jsonb, now() - interval '15 days', now()),
    ('00000000-0000-0000-0000-000000000000', v_u5, 'authenticated', 'authenticated', 'thaoai@devnest.local', crypt('DevNest123!', gen_salt('bf')), now(), '', '', '', '', '{"provider":"email","providers":["email"]}'::jsonb, '{"user_name":"thao_ai"}'::jsonb, now() - interval '10 days', now())
  on conflict (id) do nothing;

  update auth.users
  set confirmation_token = coalesce(confirmation_token, ''),
      recovery_token = coalesce(recovery_token, ''),
      email_change_token_new = coalesce(email_change_token_new, ''),
      email_change = coalesce(email_change, '')
  where id in (v_u1, v_u2, v_u3, v_u4, v_u5);

  update public.profiles set bio = 'Frontend Lead & UI/UX — DevNest', github_username = 'quocvietpham185', role = 'admin' where id = v_u1;
  update public.profiles set bio = 'Backend, Supabase RLS & GitHub Integration — DevNest', github_username = 'quocvien0123' where id = v_u2;
  update public.profiles set bio = 'Full-stack TypeScript & PostgreSQL enthusiast' where id = v_u3;
  update public.profiles set bio = 'UI Engineer · React, Tailwind CSS & Design Systems' where id = v_u4;
  update public.profiles set bio = 'Applied AI & LLM Evaluation Researcher' where id = v_u5;

  -- 2. Tags
  insert into public.tags (name, slug) values
    ('react', 'react'),
    ('typescript', 'typescript'),
    ('postgresql', 'postgresql'),
    ('supabase', 'supabase'),
    ('ai', 'ai'),
    ('nodejs', 'nodejs'),
    ('tailwindcss', 'tailwindcss'),
    ('docker', 'docker'),
    ('python', 'python'),
    ('nextjs', 'nextjs'),
    ('devops', 'devops'),
    ('system-design', 'system-design'),
    ('frontend', 'frontend'),
    ('backend', 'backend'),
    ('database', 'database'),
    ('tools', 'tools')
  on conflict (name) do nothing;

  select id into v_t_react from public.tags where name = 'react';
  select id into v_t_ts from public.tags where name = 'typescript';
  select id into v_t_pg from public.tags where name = 'postgresql';
  select id into v_t_supa from public.tags where name = 'supabase';
  select id into v_t_ai from public.tags where name = 'ai';
  select id into v_t_node from public.tags where name = 'nodejs';
  select id into v_t_tw from public.tags where name = 'tailwindcss';
  select id into v_t_docker from public.tags where name = 'docker';
  select id into v_t_py from public.tags where name = 'python';
  select id into v_t_next from public.tags where name = 'nextjs';
  select id into v_t_devops from public.tags where name = 'devops';
  select id into v_t_sys from public.tags where name = 'system-design';
  select id into v_t_fe from public.tags where name = 'frontend';
  select id into v_t_be from public.tags where name = 'backend';
  select id into v_t_db from public.tags where name = 'database';
  select id into v_t_tools from public.tags where name = 'tools';

  -- 3. Blog Posts (6)
  insert into public.content_items (id, author_id, kind, title, is_draft, created_at) values
    (v_p1, v_u1, 'post', 'Thiết kế Full-Text Search với PostgreSQL GIN Index trên Supabase', false, now() - interval '1 day'),
    (v_p2, v_u2, 'post', 'Tối ưu Gemini API với Thinking Level và cơ chế Fallback an toàn', false, now() - interval '2 days'),
    (v_p3, v_u3, 'post', 'Row Level Security (RLS) trong PostgreSQL: 5 bẫy phổ biến và cách tránh', false, now() - interval '3 days'),
    (v_p4, v_u4, 'post', 'Code Splitting với React.lazy và Vite giúp giảm 65% bundle chính', false, now() - interval '5 days'),
    (v_p5, v_u5, 'post', 'Đánh giá chất lượng LLM bằng Script tự động thay vì cảm tính', false, now() - interval '7 days'),
    (v_p6, v_u3, 'post', 'Xác thực GitHub Webhook bằng HMAC-SHA256 và timingSafeEqual trong Node.js', false, now() - interval '9 days')
  on conflict (id) do nothing;

  insert into public.posts (id, body_markdown, published, published_at) values
    (v_p1, E'## Đặt vấn đề\n\nKhi ứng dụng có nhiều loại nội dung (`posts`, `projects`, `repos`, `questions`), việc tìm kiếm bằng `ILIKE` trên từng bảng rất chậm.\n\n## Giải pháp với bảng cha `content_items`\n\nGom metadata về bảng `content_items` và tạo trigger đồng bộ `tsvector`:\n\n```sql\ncreate index content_items_search_idx\n  on public.content_items using gin (search_vector);\n```\n\nNhờ đó truy vấn tìm kiếm toàn văn chạy mượt trên cả tiêu đề lẫn nội dung chi tiết.', true, now() - interval '1 day'),
    (v_p2, E'## Bài toán độ trễ khi gọi LLM\n\nKhi tóm tắt README dài bằng Gemini, nếu `maxOutputTokens` thấp hoặc model suy luận quá lâu, phản hồi có thể bị cắt giữa chừng (`MAX_TOKENS`).\n\n## Cách xử lý trong DevNest\n\n```ts\nconst generationConfig = {\n  temperature: 0.3,\n  maxOutputTokens: 2048,\n  thinkingConfig: { thinkingLevel: "MINIMAL" },\n};\n```\n\nNếu API trả lỗi hoặc `finishReason !== "STOP"`, hệ thống tự chuyển sang `extractive-fallback` để người dùng luôn nhận được kết quả.', true, now() - interval '2 days'),
    (v_p3, E'## Vì sao RLS quan trọng?\n\nKhi client kết nối trực tiếp tới Supabase, **RLS là tuyến phòng thủ cuối cùng**.\n\n### 3 nguyên tắc vàng\n1. Luôn tách quyền đọc công khai và ghi có kiểm tra `not public.is_banned()`.\n2. Không cho phép người dùng tự `UPDATE` cột `role` hay `is_banned` bằng `grant update (col1, col2)`.\n3. Kiểm tra `security definer` kèm `set search_path = public`.', true, now() - interval '3 days'),
    (v_p4, E'## Tách thư viện nặng khỏi bundle chính\n\n`react-markdown` và `highlight.js` chiếm hơn 150 kB. Khi chuyển sang `React.lazy` cho các route chi tiết (`PostDetail`, `QuestionDetail`, `RepoDetail`), trang chủ tải nhanh hơn hẳn.\n\n```tsx\nconst PostDetail = lazy(() =>\n  import("./pages/PostDetail").then((m) => ({ default: m.PostDetail }))\n);\n```', true, now() - interval '5 days'),
    (v_p5, E'## Đừng chỉ "nhìn thấy chạy được"\n\nTrong dự án có AI, cần bộ kiểm thử lặp lại (`eval:ai`) kiểm tra:\n- Độ phủ các ý chính từ đầu vào thực tế.\n- Không bị rò HTML/badge vào bản tóm tắt.\n- Tỷ lệ thành công khi đổi prompt v1 sang v2.', true, now() - interval '7 days'),
    (v_p6, E'## Bảo vệ Webhook endpoint\n\nLuôn đọc `rawBody` trước khi parse JSON và so sánh chữ ký bằng `crypto.timingSafeEqual` để tránh timing attack.\n\n```ts\nconst expected = Buffer.from("sha256=" + hmac);\nreturn received.length === expected.length && timingSafeEqual(received, expected);\n```', true, now() - interval '9 days')
  on conflict (id) do nothing;

  -- 4. Projects (5)
  insert into public.content_items (id, author_id, kind, title, is_draft, created_at) values
    (v_j1, v_u1, 'project', 'DevNest — Nền tảng cộng đồng cho lập trình viên', false, now() - interval '12 hours'),
    (v_j2, v_u2, 'project', 'StudyFlow — Trình quản lý tiến độ học tập & Pomodoro', false, now() - interval '4 days'),
    (v_j3, v_u4, 'project', 'VietUI — Bộ component Tailwind v4 tối giản cho đồ án sinh viên', false, now() - interval '6 days'),
    (v_j4, v_u5, 'project', 'DocuScan — Trợ lý đọc tài liệu kỹ thuật và sinh quiz ôn tập', false, now() - interval '8 days'),
    (v_j5, v_u3, 'project', 'PgGuard — Công cụ kiểm tra tự động chính sách RLS trên Postgres', false, now() - interval '11 days')
  on conflict (id) do nothing;

  insert into public.projects (id, description, status, repo_url, demo_url) values
    (v_j1, 'Cộng đồng chia sẻ bài viết Markdown, showcase dự án, hỏi đáp Q&A và tóm tắt GitHub README bằng Gemini AI. Xây dựng với React 19, TypeScript, Express và Supabase RLS.', 'completed', 'https://github.com/quocvietpham185/DevNest', 'https://quocvietpham185.github.io/DevNest/'),
    (v_j2, 'Ứng dụng web giúp sinh viên IT lập kế hoạch ôn thi, chia phiên Pomodoro và đồng bộ ghi chú Markdown. Đang tìm thêm bạn phụ trách mobile responsive.', 'looking_for_collaborators', 'https://github.com/quocvien0123/webrtc-node-app', null),
    (v_j3, 'Thư viện 25+ UI pattern (Modal, Toast, DataTable, CodeBlock) hỗ trợ Dark Mode sẵn có và truy cập bàn phím chuẩn WCAG.', 'completed', 'https://github.com/tailwindlabs/tailwindcss', null),
    (v_j4, 'Upload file PDF/Markdown môn học, tự động trích xuất khái niệm trọng tâm và tạo câu hỏi trắc nghiệm bằng Gemini Flash.', 'in_progress', 'https://github.com/vitejs/vite', null),
    (v_j5, 'CLI nhỏ chạy trên CI để phát hiện bảng Postgres bật RLS nhưng thiếu policy hoặc để lộ cột nhạy cảm.', 'in_progress', null, null)
  on conflict (id) do nothing;

  -- 5. Q&A Questions (5) + Answers
  insert into public.content_items (id, author_id, kind, title, is_draft, created_at) values
    (v_q1, v_u1, 'question', 'Làm sao tránh lỗi RLS khi người dùng tạo tag mới trong Supabase?', false, now() - interval '6 hours'),
    (v_q2, v_u2, 'question', 'Cách cấu hình bucket post-images để upload ảnh trực tiếp từ Markdown Editor?', false, now() - interval '2 days'),
    (v_q3, v_u4, 'question', 'Deploy React Router SPA lên GitHub Pages bị lỗi 404 khi nhấn F5 ở subpath?', false, now() - interval '3 days'),
    (v_q4, v_u5, 'question', 'Nên dùng thinkingLevel nào cho Gemini Flash khi cần tóm tắt nhanh dưới 2 giây?', false, now() - interval '6 days'),
    (v_q5, v_u3, 'question', 'Cách viết trigger PostgreSQL đồng bộ tsvector cho nhiều bảng con có cột khác nhau?', false, now() - interval '10 days')
  on conflict (id) do nothing;

  insert into public.questions (id, body_markdown, status) values
    (v_q1, E'Mình dùng `supabase.from("tags").upsert(...)` từ client nhưng bị báo lỗi quyền `UPDATE` dù đã bật policy `INSERT` cho `authenticated`.\n\nCó cách nào gọn mà không cần mở quyền `UPDATE` bảng `tags` cho user thường không?', 'resolved'),
    (v_q2, E'Mình muốn người dùng đã đăng nhập có thể tải ảnh lên thư mục `<user_id>/` trong bucket `post-images`. Cần viết policy trên `storage.objects` như thế nào?', 'open'),
    (v_q3, E'Khi vào trang chủ `/DevNest/` thì bình thường, nhưng bấm vào `/DevNest/repos` rồi nhấn F5 thì GitHub Pages báo 404. Mọi người xử lý sao ạ?', 'resolved'),
    (v_q4, E'Mình gọi Gemini với `maxOutputTokens: 600` thì thỉnh thoảng bị cắt giữa câu và `finishReason` là `MAX_TOKENS`. Làm sao tối ưu tốc độ mà không bị cắt?', 'resolved'),
    (v_q5, E'Bảng `posts` dùng `body_markdown`, còn `projects` dùng `description`. Viết chung 1 trigger function thế nào để không lỗi `record "new" has no field`?', 'open')
  on conflict (id) do nothing;

  insert into public.comments (id, content_id, author_id, body, is_accepted_answer, created_at) values
    (v_a1, v_q1, v_u2, E'Nguyên nhân là `ON CONFLICT DO UPDATE` của `upsert` yêu cầu quyền `UPDATE` trên bảng `tags`. Bạn nên `select` tìm `id` trước, nếu chưa có mới `insert`, và bắt mã lỗi `23505` (unique violation) để đọc lại khi có race condition.', true, now() - interval '5 hours'),
    (v_a2, v_q1, v_u1, 'Cảm ơn bạn, mình đã tách thành hàm `getOrCreateTag()` và chạy ổn định rồi!', false, now() - interval '4 hours'),
    (v_a3, v_q3, v_u1, E'Bạn cấu hình `base: "/DevNest/"` trong `vite.config.ts`, truyền `basename={import.meta.env.BASE_URL}` cho `BrowserRouter`, rồi copy `dist/index.html` thành `dist/404.html` khi build nhé.', true, now() - interval '2 days'),
    (v_a4, v_q4, v_u2, E'Đặt `thinkingConfig: { thinkingLevel: "MINIMAL" }` và tăng `maxOutputTokens: 2048` kết hợp kiểm tra `finishReason === "STOP"` trước khi hiển thị là ổn định nhất.', true, now() - interval '5 days'),
    (v_a5, v_q2, v_u3, E'Bạn dùng `(storage.foldername(name))[1] = auth.uid()::text` trong điều kiện `with check` cho policy `INSERT` và `UPDATE` trên `storage.objects` nhé.', false, now() - interval '1 day'),
    (v_a6, v_p1, v_u3, 'Bài viết rất rõ ràng, mình đã áp dụng `wfts(simple)` và tìm được cả từ khóa trong đoạn mô tả.', false, now() - interval '18 hours'),
    (v_a7, v_p2, v_u5, 'Cách fallback khi `finishReason !== "STOP"` giúp UI không bao giờ hiện câu trả lời cụt.', false, now() - interval '1 day'),
    (v_a8, v_j1, v_u4, 'Giao diện Dark Mode và bộ lọc chủ đề trang chủ nhìn rất gọn!', false, now() - interval '6 hours')
  on conflict (id) do nothing;

  update public.questions set accepted_comment_id = v_a1 where id = v_q1 and accepted_comment_id is null;
  update public.questions set accepted_comment_id = v_a3 where id = v_q3 and accepted_comment_id is null;
  update public.questions set accepted_comment_id = v_a4 where id = v_q4 and accepted_comment_id is null;

  -- 6. Shared Repos (16 high-star community repos verified from GitHub API)
  insert into public.content_items (id, author_id, kind, title, is_draft, created_at) values
    (v_r1, v_u2, 'repo', 'quocvietpham185/DevNest', false, now() - interval '2 hours'),
    (v_r2, v_u1, 'repo', 'vitejs/vite', false, now() - interval '1 day'),
    (v_r3, v_u3, 'repo', 'supabase/supabase', false, now() - interval '2 days'),
    (v_r4, v_u4, 'repo', 'tailwindlabs/tailwindcss', false, now() - interval '3 days'),
    (v_r5, v_u4, 'repo', 'facebook/react', false, now() - interval '4 days'),
    (v_r6, v_u4, 'repo', 'shadcn-ui/ui', false, now() - interval '5 days'),
    (v_r7, v_u1, 'repo', 'vercel/next.js', false, now() - interval '6 days'),
    (v_r8, v_u5, 'repo', 'ollama/ollama', false, now() - interval '7 days'),
    (v_r9, v_u5, 'repo', 'open-webui/open-webui', false, now() - interval '8 days'),
    (v_r10, v_u5, 'repo', 'langchain-ai/langchain', false, now() - interval '9 days'),
    (v_r11, v_u2, 'repo', 'fastapi/fastapi', false, now() - interval '10 days'),
    (v_r12, v_u2, 'repo', 'nestjs/nest', false, now() - interval '11 days'),
    (v_r13, v_u3, 'repo', 'prisma/orm', false, now() - interval '12 days'),
    (v_r14, v_u3, 'repo', 'astral-sh/uv', false, now() - interval '13 days'),
    (v_r15, v_u2, 'repo', 'docker/compose', false, now() - interval '14 days'),
    (v_r16, v_u4, 'repo', 'biomejs/biome', false, now() - interval '15 days')
  on conflict (id) do nothing;

  insert into public.repos (id, github_url, owner, name, description, stars, primary_language, note) values
    (v_r1, 'https://github.com/quocvietpham185/DevNest', 'quocvietpham185', 'DevNest', 'A developer community for sharing what you build and learning from others.', 1, 'TypeScript', 'Kho mã nguồn chính của dự án DevNest với đầy đủ Phase 1-3, CI Playwright E2E và đánh giá AI.'),
    (v_r2, 'https://github.com/vitejs/vite', 'vitejs', 'vite', 'Next generation frontend tooling. It''s fast!', 84581, 'TypeScript', 'Công cụ build siêu nhanh dùng cho frontend của DevNest, hỗ trợ HMR tức thì và code-splitting.'),
    (v_r3, 'https://github.com/supabase/supabase', 'supabase', 'supabase', 'The Postgres development platform. Supabase gives you a dedicated Postgres database to build your web, mobile, and AI applications.', 115942, 'TypeScript', 'Nền tảng BaaS mã nguồn mở phổ biến nhất hiện nay cho Auth, RLS, Storage và PostgreSQL Full-Text Search.'),
    (v_r4, 'https://github.com/tailwindlabs/tailwindcss', 'tailwindlabs', 'tailwindcss', 'A utility-first CSS framework for rapid UI development.', 99242, 'TypeScript', 'Framework CSS v4 giúp xây dựng giao diện Dark Mode nhất quán với bộ token màu tùy chỉnh.'),
    (v_r5, 'https://github.com/facebook/react', 'facebook', 'react', 'The library for web and native user interfaces.', 252498, 'JavaScript', 'Thư viện UI phổ biến nhất thế giới, nền tảng cho toàn bộ giao diện DevNest.'),
    (v_r6, 'https://github.com/shadcn-ui/ui', 'shadcn-ui', 'ui', 'Composable, accessible components with thoughtful defaults. Build your own component library with code you can customize, extend, and make your own.', 130388, 'TypeScript', 'Bộ UI component copy-paste được chia sẻ nhiều nhất trong cộng đồng React/Tailwind trên Facebook & GitHub.'),
    (v_r7, 'https://github.com/vercel/next.js', 'vercel', 'next.js', 'The React Framework', 144059, 'JavaScript', 'Framework full-stack cho React hỗ trợ SSR, App Router và tối ưu SEO vượt trội.'),
    (v_r8, 'https://github.com/ollama/ollama', 'ollama', 'ollama', 'Get up and running with Inkling, Kimi, GLM, MiniMax, DeepSeek, gpt-oss, Qwen, Gemma and other models.', 189781, 'Go', 'Chạy LLM mã nguồn mở (Llama, Qwen, Gemma, DeepSeek) ngay trên máy cá nhân chỉ bằng một lệnh.'),
    (v_r9, 'https://github.com/open-webui/open-webui', 'open-webui', 'open-webui', 'User-friendly AI Interface (Supports Ollama, OpenAI API, ...)', 160681, 'Svelte', 'Giao diện chat AI tự host giống ChatGPT, hỗ trợ RAG tài liệu và kết nối Ollama/Gemini.'),
    (v_r10, 'https://github.com/langchain-ai/langchain', 'langchain-ai', 'langchain', 'The agent engineering platform.', 150599, 'Python', 'Framework xây dựng AI Agent, RAG pipeline và kết nối nhiều mô hình ngôn ngữ lớn.'),
    (v_r11, 'https://github.com/fastapi/fastapi', 'fastapi', 'fastapi', 'FastAPI framework, high performance, easy to learn, fast to code, ready for production', 105319, 'Python', 'Framework Python hiệu năng cao tự sinh tài liệu OpenAPI, rất hợp làm API cho dịch vụ AI.'),
    (v_r12, 'https://github.com/nestjs/nest', 'nestjs', 'nest', 'A progressive TypeScript framework for Node.js backends: from a small API in one file to efficient, scalable, enterprise-grade systems', 77254, 'TypeScript', 'Framework Backend Node.js kiến trúc module chuẩn mực cho dự án TypeScript quy mô lớn.'),
    (v_r13, 'https://github.com/prisma/orm', 'prisma', 'orm', 'The Prisma ORM: write your application in TypeScript with human-readable queries instead of SQL.', 47843, 'TypeScript', 'ORM type-safe hàng đầu cho TypeScript & PostgreSQL, tự sinh migration và client type.'),
    (v_r14, 'https://github.com/astral-sh/uv', 'astral-sh', 'uv', 'An extremely fast Python package and project manager, written in Rust.', 93151, 'Rust', 'Trình quản lý gói Python viết bằng Rust nhanh gấp 10-100 lần pip truyền thống.'),
    (v_r15, 'https://github.com/docker/compose', 'docker', 'compose', 'Define and run multi-container applications with Docker', 39248, 'Go', 'Công cụ định nghĩa và chạy hệ thống nhiều container (Web + API + Postgres) chỉ với một file YAML.'),
    (v_r16, 'https://github.com/biomejs/biome', 'biomejs', 'biome', 'A toolchain for web projects, aimed to provide functionalities to maintain them. Biome offers formatter and linter, usable via CLI and LSP.', 26422, 'Rust', 'Linter + Formatter siêu tốc viết bằng Rust thay thế ESLint và Prettier.')
  on conflict (id) do update set
    stars = excluded.stars,
    description = excluded.description,
    primary_language = excluded.primary_language,
    note = excluded.note;

  -- 7. Content Tags
  insert into public.content_tags (content_id, tag_id) values
    (v_p1, v_t_pg), (v_p1, v_t_supa), (v_p1, v_t_db),
    (v_p2, v_t_ai), (v_p2, v_t_ts), (v_p2, v_t_node), (v_p2, v_t_be),
    (v_p3, v_t_pg), (v_p3, v_t_supa), (v_p3, v_t_db),
    (v_p4, v_t_react), (v_p4, v_t_ts), (v_p4, v_t_fe),
    (v_p5, v_t_ai), (v_p5, v_t_py),
    (v_p6, v_t_node), (v_p6, v_t_ts), (v_p6, v_t_be),
    (v_j1, v_t_react), (v_j1, v_t_ts), (v_j1, v_t_supa), (v_j1, v_t_ai),
    (v_j2, v_t_react), (v_j2, v_t_node), (v_j2, v_t_fe),
    (v_j3, v_t_tw), (v_j3, v_t_react), (v_j3, v_t_fe),
    (v_j4, v_t_ai), (v_j4, v_t_py),
    (v_j5, v_t_pg), (v_j5, v_t_devops), (v_j5, v_t_db),
    (v_q1, v_t_supa), (v_q1, v_t_pg), (v_q1, v_t_db),
    (v_q2, v_t_supa),
    (v_q3, v_t_react), (v_q3, v_t_devops), (v_q3, v_t_fe),
    (v_q4, v_t_ai), (v_q4, v_t_ts),
    (v_q5, v_t_pg), (v_q5, v_t_db),
    (v_r1, v_t_ts), (v_r1, v_t_react), (v_r1, v_t_supa), (v_r1, v_t_fe),
    (v_r2, v_t_ts), (v_r2, v_t_react), (v_r2, v_t_fe), (v_r2, v_t_tools),
    (v_r3, v_t_supa), (v_r3, v_t_pg), (v_r3, v_t_db), (v_r3, v_t_be),
    (v_r4, v_t_tw), (v_r4, v_t_fe),
    (v_r5, v_t_react), (v_r5, v_t_fe),
    (v_r6, v_t_react), (v_r6, v_t_tw), (v_r6, v_t_fe), (v_r6, v_t_ts),
    (v_r7, v_t_next), (v_r7, v_t_react), (v_r7, v_t_fe),
    (v_r8, v_t_ai), (v_r8, v_t_tools),
    (v_r9, v_t_ai), (v_r9, v_t_fe),
    (v_r10, v_t_ai), (v_r10, v_t_py), (v_r10, v_t_be),
    (v_r11, v_t_py), (v_r11, v_t_be),
    (v_r12, v_t_node), (v_r12, v_t_ts), (v_r12, v_t_be),
    (v_r13, v_t_db), (v_r13, v_t_pg), (v_r13, v_t_ts),
    (v_r14, v_t_py), (v_r14, v_t_tools), (v_r14, v_t_devops),
    (v_r15, v_t_docker), (v_r15, v_t_devops), (v_r15, v_t_tools),
    (v_r16, v_t_tools), (v_r16, v_t_ts), (v_r16, v_t_fe)
  on conflict do nothing;

  -- 8. Likes, Bookmarks, Follows & Sample Reports (for /admin demo)
  insert into public.likes (user_id, content_id) values
    (v_u1, v_p2), (v_u1, v_p3), (v_u1, v_r1), (v_u1, v_q3),
    (v_u2, v_p1), (v_u2, v_j1), (v_u2, v_p4), (v_u2, v_r2),
    (v_u3, v_p1), (v_u3, v_j1), (v_u3, v_q1), (v_u3, v_r3),
    (v_u4, v_p4), (v_u4, v_j1), (v_u4, v_r4),
    (v_u5, v_p2), (v_u5, v_p5), (v_u5, v_q4)
  on conflict do nothing;

  insert into public.bookmarks (user_id, content_id) values
    (v_u1, v_p3), (v_u1, v_r2), (v_u1, v_q1)
  on conflict do nothing;

  insert into public.user_follows (follower_id, followee_id) values
    (v_u2, v_u1), (v_u3, v_u1), (v_u4, v_u1), (v_u1, v_u2)
  on conflict do nothing;

  insert into public.tag_follows (user_id, tag_id) values
    (v_u1, v_t_react), (v_u1, v_t_ts), (v_u1, v_t_supa), (v_u1, v_t_ai)
  on conflict do nothing;

  insert into public.reports (content_id, reporter_id, reason, status) values
    (v_j5, v_u4, 'Link repository mẫu đang để trống, nhờ tác giả bổ sung thêm.', 'open'),
    (v_p6, v_u5, 'Kiểm tra lại ví dụ cấu hình biến môi trường webhook.', 'open')
  on conflict (content_id, reporter_id) do nothing;
end $$;
