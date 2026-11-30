# Báo cáo Kiểm thử & Nghiệm thu theo Phiên bản (E4)

## Nghiệm thu nhánh `feat/ai-governance-and-tests`

Snapshot mã kiểm thử ngày **14/12/2026** theo giờ Việt Nam là [`563ffcc6be86f52581f5273f1eb0a4b9a8a1b804`](https://github.com/quocvietpham185/DevNest/tree/563ffcc6be86f52581f5273f1eb0a4b9a8a1b804). Nó dùng [`f73aa9b`](https://github.com/quocvietpham185/DevNest/commit/f73aa9b) của `main` làm cơ sở.

| Kiểm tra | Kết quả trên snapshot |
|---|---|
| `npm run lint` | Pass trên Windows Node 26.13.0 và CI Node 22, 24. |
| `npm test` | 14/14 API test. Bao gồm metadata thừa trong tóm tắt, dàn ý thiếu mục, dàn ý tiếng Việt hợp lệ và hết hạn mức Gemini. Express chạy thật, Gemini được mô phỏng. |
| `npm run eval:ai` | 5/5 ca fallback. Ba bộ dữ liệu README, gợi ý tag và dàn ý. |
| `npm run build` | Pass cho cả client và server. |
| `npm run test:e2e` | 11/11 kịch bản Chromium. Có NewPost, README, lỗi và thử lại, Repo Share không cần tra cứu, trùng repo, xóa bù, và tra cứu quá thời gian. Trình duyệt và Express chạy thật, Supabase REST/Auth dùng fixture. |
| PostgreSQL 16 RLS | 4/4 kiểm tra với schema thật. Tác giả đọc được nháp, tài khoản khác không đọc hoặc xuất bản được, khách không đọc được nháp, khách đọc được sau khi tác giả xuất bản. |
| GitHub Actions | [Run 49278512043](https://github.com/quocvietpham185/DevNest/actions/runs/49278512043) pass 4/4 job trên đúng SHA. Node 24 chạy thêm `npm audit --audit-level=high`. |

## Tái lập lỗi AI trước và sau khi sửa

Chạy lại hai fixture hồi quy từ [`8c440b0`](https://github.com/quocvietpham185/DevNest/commit/8c440b0) trên checkout tạm của `f73aa9b`, chỉ thay `server/test/api.test.ts` bằng bản có test mới. Lệnh dùng là:

```sh
npm exec -w server -- tsx --test '--test-name-pattern=absent from the README|missing or fenced sections' test/api.test.ts
```

Kết quả trước sửa là **2/2 test thất bại**. Cả hai endpoint trả nguồn `gemini` dù fixture yêu cầu `extractive-fallback` hoặc `template-fallback`. Cùng các trường hợp đó đều pass trong bộ 14 test trên SHA đã nghiệm thu. [Đầu vào, đầu ra và quyết định sửa](./ai-tasks/04-ai-review-and-release-verification.md)

## Kiểm chứng dữ liệu và phạm vi

[Workflow CI](../.github/workflows/ci.yml) chạy [kịch bản SQL](../supabase/test/draft-visibility.sql) trên một PostgreSQL 16 riêng, nạp `supabase/schema.sql` và mô phỏng hợp đồng định danh tối thiểu của Supabase Auth. Kết quả chứng minh các chính sách và trigger trong schema. Các bước đăng nhập OAuth và tích hợp với Supabase được quản lý nằm ngoài lần chạy này.

Lần này chưa xác minh lại trên Gemini và Supabase có dữ liệu thật. [Kết quả Gemini 5/5 ở `f484d02`](./AI_USAGE.md#53-kết-quả-kiểm-thử-gemini-thật-08122026) và các kiểm tra Supabase ở `e115321`, `a56c2bc` là minh chứng lịch sử, gắn với các phiên bản tương ứng.
