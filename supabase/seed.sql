-- DevNest — Sample Seed Data (run AFTER supabase/schema.sql in Supabase SQL Editor)
-- Idempotent: safe to run multiple times without duplicating rows.

do $$
declare
  v_user1 uuid := '11111111-1111-4111-8111-111111111111';
  v_user2 uuid := '22222222-2222-4222-8222-222222222222';

  v_tag_react uuid;
  v_tag_ts uuid;
  v_tag_pg uuid;
  v_tag_supa uuid;
  v_tag_ai uuid;

  v_post1 uuid := 'aaaa1111-1111-4111-8111-111111111111';
  v_post2 uuid := 'aaaa2222-2222-4222-8222-222222222222';
  v_proj1 uuid := 'bbbb1111-1111-4111-8111-111111111111';
  v_proj2 uuid := 'bbbb2222-2222-4222-8222-222222222222';
  v_ques1 uuid := 'cccc1111-1111-4111-8111-111111111111';
  v_ques2 uuid := 'cccc2222-2222-4222-8222-222222222222';
  v_repo1 uuid := 'dddd1111-1111-4111-8111-111111111111';
  v_repo2 uuid := 'dddd2222-2222-4222-8222-222222222222';

  v_ans1 uuid := 'eeee1111-1111-4111-8111-111111111111';
  v_ans2 uuid := 'eeee2222-2222-4222-8222-222222222222';
begin
  -- 1. Ensure 2 demo auth users exist (trigger on_auth_user_created creates profiles)
  -- GoTrue requires empty strings (not NULL) in token/email_change columns when scanning on login.
  if not exists (select 1 from auth.users where id = v_user1) then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, confirmation_token, recovery_token,
      email_change_token_new, email_change,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user1,
      'authenticated',
      'authenticated',
      'viet.demo@devnest.local',
      crypt('DevNest123!', gen_salt('bf')),
      now(), '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"user_name":"quocvietpham185"}'::jsonb,
      now(),
      now()
    );
  end if;

  if not exists (select 1 from auth.users where id = v_user2) then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password,
      email_confirmed_at, confirmation_token, recovery_token,
      email_change_token_new, email_change,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at
    ) values (
      '00000000-0000-0000-0000-000000000000',
      v_user2,
      'authenticated',
      'authenticated',
      'vien.demo@devnest.local',
      crypt('DevNest123!', gen_salt('bf')),
      now(), '', '', '', '',
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"user_name":"quocvien0123"}'::jsonb,
      now(),
      now()
    );
  end if;

  update auth.users
  set confirmation_token = coalesce(confirmation_token, ''),
      recovery_token = coalesce(recovery_token, ''),
      email_change_token_new = coalesce(email_change_token_new, ''),
      email_change = coalesce(email_change, '')
  where id in (v_user1, v_user2);

  update public.profiles
  set bio = 'Frontend Lead & UI/UX — DevNest', github_username = 'quocvietpham185', role = 'admin'
  where id = v_user1;

  update public.profiles
  set bio = 'Backend, Supabase RLS & GitHub Integration — DevNest', github_username = 'quocvien0123'
  where id = v_user2;

  -- 2. Tags
  insert into public.tags (name, slug) values
    ('react', 'react'),
    ('typescript', 'typescript'),
    ('postgresql', 'postgresql'),
    ('supabase', 'supabase'),
    ('ai', 'ai')
  on conflict (name) do nothing;

  select id into v_tag_react from public.tags where name = 'react';
  select id into v_tag_ts from public.tags where name = 'typescript';
  select id into v_tag_pg from public.tags where name = 'postgresql';
  select id into v_tag_supa from public.tags where name = 'supabase';
  select id into v_tag_ai from public.tags where name = 'ai';

  -- 3. Blog Posts (published)
  insert into public.content_items (id, author_id, kind, title, is_draft, created_at) values
    (v_post1, v_user1, 'post', 'Thiết kế Full-Text Search với PostgreSQL GIN Index trên Supabase', false, now() - interval '3 days'),
    (v_post2, v_user2, 'post', 'Tối ưu Gemini API với Thinking Level và cơ chế Fallback an toàn', false, now() - interval '2 days')
  on conflict (id) do nothing;

  insert into public.posts (id, body_markdown, published, published_at) values
    (
      v_post1,
      E'## Đặt vấn đề\n\nKhi ứng dụng có nhiều loại nội dung (`posts`, `projects`, `repos`, `questions`), việc tìm kiếm bằng `ILIKE` trên từng bảng rất chậm.\n\n## Giải pháp với bảng cha `content_items`\n\nChúng ta gom metadata về bảng `content_items` và tạo trigger đồng bộ `tsvector`:\n\n```sql\ncreate index content_items_search_idx\n  on public.content_items using gin (search_vector);\n```\n\nNhờ đó truy vấn tìm kiếm toàn văn chạy mượt trên cả tiêu đề lẫn nội dung chi tiết.',
      true,
      now() - interval '3 days'
    ),
    (
      v_post2,
      E'## Bài toán độ trễ khi gọi LLM\n\nKhi tóm tắt README dài bằng Gemini, nếu `maxOutputTokens` thấp hoặc model suy luận quá lâu, phản hồi có thể bị cắt giữa chừng (`MAX_TOKENS`).\n\n## Cách xử lý trong DevNest\n\n```ts\nconst generationConfig = {\n  temperature: 0.3,\n  maxOutputTokens: 2048,\n  thinkingConfig: { thinkingLevel: "MINIMAL" },\n};\n```\n\nNếu API trả lỗi hoặc `finishReason !== "STOP"`, hệ thống tự chuyển sang `extractive-fallback` để người dùng luôn nhận được kết quả.',
      true,
      now() - interval '2 days'
    )
  on conflict (id) do nothing;

  -- 4. Projects
  insert into public.content_items (id, author_id, kind, title, is_draft, created_at) values
    (v_proj1, v_user1, 'project', 'DevNest — Nền tảng cộng đồng cho lập trình viên', false, now() - interval '4 days'),
    (v_proj2, v_user2, 'project', 'StudyFlow — Trình quản lý tiến độ học tập & Pomodoro', false, now() - interval '1 day')
  on conflict (id) do nothing;

  insert into public.projects (id, description, status, repo_url, demo_url) values
    (
      v_proj1,
      'Cộng đồng chia sẻ bài viết Markdown, showcase dự án, hỏi đáp Q&A và tóm tắt GitHub README bằng Gemini AI. Xây dựng với React 19, TypeScript, Express và Supabase RLS.',
      'completed',
      'https://github.com/quocvietpham185/DevNest',
      'http://localhost:5173'
    ),
    (
      v_proj2,
      'Ứng dụng web giúp sinh viên IT lập kế hoạch ôn thi, chia phiên Pomodoro và đồng bộ ghi chú Markdown. Đang tìm thêm bạn phụ trách mobile responsive.',
      'looking_for_collaborators',
      'https://github.com/quocvien0123/webrtc-node-app',
      null
    )
  on conflict (id) do nothing;

  -- 5. Q&A Questions + Best Answer
  insert into public.content_items (id, author_id, kind, title, is_draft, created_at) values
    (v_ques1, v_user1, 'question', 'Làm sao tránh lỗi RLS khi người dùng tạo tag mới trong Supabase?', false, now() - interval '5 days'),
    (v_ques2, v_user2, 'question', 'Cách cấu hình bucket post-images để upload ảnh trực tiếp từ Markdown Editor?', false, now() - interval '12 hours')
  on conflict (id) do nothing;

  insert into public.questions (id, body_markdown, status) values
    (
      v_ques1,
      E'Mình dùng `supabase.from("tags").upsert(...)` từ client nhưng bị báo lỗi quyền `UPDATE` dù đã bật policy `INSERT` cho `authenticated`.\n\nCó cách nào gọn mà không cần mở quyền `UPDATE` bảng `tags` cho user thường không?',
      'resolved'
    ),
    (
      v_ques2,
      E'Mình muốn người dùng đã đăng nhập có thể tải ảnh lên thư mục `<user_id>/` trong bucket `post-images`. Cần viết policy trên `storage.objects` như thế nào?',
      'open'
    )
  on conflict (id) do nothing;

  insert into public.comments (id, content_id, author_id, body, is_accepted_answer, created_at) values
    (
      v_ans1,
      v_ques1,
      v_user2,
      E'Nguyên nhân là `ON CONFLICT DO UPDATE` của `upsert` yêu cầu quyền `UPDATE` trên bảng `tags`. Bạn nên `select` tìm `id` trước, nếu chưa có mới `insert`, và bắt mã lỗi `23505` (unique violation) để đọc lại khi có race condition.',
      true,
      now() - interval '4 days'
    ),
    (
      v_ans2,
      v_ques1,
      v_user1,
      'Cảm ơn bạn, mình đã tách thành hàm `getOrCreateTag()` và chạy ổn định rồi!',
      false,
      now() - interval '4 days' + interval '2 hours'
    )
  on conflict (id) do nothing;

  update public.questions set accepted_comment_id = v_ans1 where id = v_ques1 and accepted_comment_id is null;

  -- 6. Shared Repos
  insert into public.content_items (id, author_id, kind, title, is_draft, created_at) values
    (v_repo1, v_user2, 'repo', 'quocvietpham185/DevNest', false, now() - interval '6 days'),
    (v_repo2, v_user1, 'repo', 'vitejs/vite', false, now() - interval '3 hours')
  on conflict (id) do nothing;

  insert into public.repos (id, github_url, owner, name, description, stars, primary_language, note) values
    (
      v_repo1,
      'https://github.com/quocvietpham185/DevNest',
      'quocvietpham185',
      'DevNest',
      'A developer community for sharing what you build and learning from others.',
      12,
      'TypeScript',
      'Kho mã nguồn chính của dự án DevNest với đầy đủ Phase 1-3 và kiểm thử tự động.'
    ),
    (
      v_repo2,
      'https://github.com/vitejs/vite',
      'vitejs',
      'vite',
      'Next generation frontend tooling. It''s fast!',
      70000,
      'TypeScript',
      'Công cụ build siêu nhanh dùng cho frontend của DevNest, hỗ trợ HMR tức thì.'
    )
  on conflict (id) do nothing;

  -- 7. Content Tags
  insert into public.content_tags (content_id, tag_id) values
    (v_post1, v_tag_pg),
    (v_post1, v_tag_supa),
    (v_post2, v_tag_ai),
    (v_post2, v_tag_ts),
    (v_proj1, v_tag_react),
    (v_proj1, v_tag_ts),
    (v_proj1, v_tag_supa),
    (v_proj2, v_tag_react),
    (v_ques1, v_tag_supa),
    (v_ques1, v_tag_pg),
    (v_ques2, v_tag_supa),
    (v_repo1, v_tag_ts),
    (v_repo2, v_tag_ts)
  on conflict do nothing;

  -- 8. Sample likes
  insert into public.likes (user_id, content_id) values
    (v_user1, v_post2),
    (v_user2, v_post1),
    (v_user2, v_proj1),
    (v_user1, v_repo1)
  on conflict do nothing;
end $$;
