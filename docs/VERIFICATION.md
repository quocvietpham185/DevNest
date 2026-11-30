# Báo cáo Kiểm thử & Nghiệm thu theo Phiên bản (E4)

## Nghiệm thu nhánh `feat/ai-governance-and-tests`

Snapshot đã chạy lại kiểm thử là [`4603c4c2252180e2150fe424b57097cc69cd5ca1`](https://github.com/quocvietpham185/DevNest/tree/4603c4c2252180e2150fe424b57097cc69cd5ca1), có cùng cây thư mục với snapshot trước khi đổi ngày `7e51773`. Lần kiểm thử này thực hiện ngày **14/12/2026** theo giờ Việt Nam. Đây là ngày chạy thực tế. Các mốc ngày tháng 12 trong lịch sử Git của nhánh đã được chuyển về **30/11/2026**.

| Mốc trong lịch sử | SHA trước khi đổi ngày | SHA sau khi đổi ngày |
|---|---|---|
| Bản cơ sở của hồ sơ D2 | `f73aa9b` | [`ffc41a9`](https://github.com/quocvietpham185/DevNest/commit/ffc41a99d1a7825c219aa568d53bbc89722fdaaa) |
| Bản sửa AI và test hồi quy | `8c440b0` | [`1312a76`](https://github.com/quocvietpham185/DevNest/commit/1312a76de469ceb28287db92c405addba649aa02) |
| Bản thêm workflow kiểm chứng | `563ffcc` | [`00312ec`](https://github.com/quocvietpham185/DevNest/commit/00312ecaa008cc5b8d7f787460cbda7d808e5151) |

| Kiểm tra | Kết quả trên snapshot |
|---|---|
| `npm run lint` | Pass trên Windows Node 26.13.0 và CI Node 22, 24. |
| `npm test` | 14/14 API test. Bao gồm metadata thừa trong tóm tắt, dàn ý thiếu mục, dàn ý tiếng Việt hợp lệ và hết hạn mức Gemini. Express chạy thật, Gemini được mô phỏng. |
| `npm run eval:ai` | 5/5 ca fallback. Ba bộ dữ liệu README, gợi ý tag và dàn ý. |
| `npm run build` | Pass cho cả client và server. |
| `npm run test:e2e` | 11/11 kịch bản Chromium. Có NewPost, README, lỗi và thử lại, Repo Share không cần tra cứu, trùng repo, xóa bù, và tra cứu quá thời gian. Trình duyệt và Express chạy thật, Supabase REST/Auth dùng fixture. |
| PostgreSQL 16 RLS | 4/4 kiểm tra với schema thật. Tác giả đọc được nháp, tài khoản khác không đọc hoặc xuất bản được, khách không đọc được nháp, khách đọc được sau khi tác giả xuất bản. |
| GitHub Actions | [Run 49280789752](https://github.com/quocvietpham185/DevNest/actions/runs/49280789752) pass 4/4 job trên đúng SHA `4603c4c`. Node 24 chạy thêm `npm audit --audit-level=high`. |

## Tái lập lỗi AI trước và sau khi sửa

Minh chứng gốc chạy hai fixture hồi quy từ `8c440b0` trên checkout tạm của `f73aa9b`, chỉ thay `server/test/api.test.ts` bằng bản có test mới. Các SHA tương ứng trên nhánh hiện tại là `1312a76` và `ffc41a9`, với cây thư mục khớp từng bản cũ. Dùng lệnh sau để tái lập:

```sh
npm exec -w server -- tsx --test '--test-name-pattern=absent from the README|missing or fenced sections' test/api.test.ts
```

Kết quả trước sửa là **2/2 test thất bại**. Cả hai endpoint trả nguồn `gemini` dù fixture yêu cầu `extractive-fallback` hoặc `template-fallback`. Cùng các trường hợp đó đều pass trong bộ 14 test trên SHA đã nghiệm thu. [Đầu vào, đầu ra và quyết định sửa](./ai-tasks/04-ai-review-and-release-verification.md)

## Kiểm chứng dữ liệu và phạm vi

[Workflow CI](../.github/workflows/ci.yml) chạy [kịch bản SQL](../supabase/test/draft-visibility.sql) trên một PostgreSQL 16 riêng, nạp `supabase/schema.sql` và mô phỏng hợp đồng định danh tối thiểu của Supabase Auth. Kết quả chứng minh các chính sách và trigger trong schema. Các bước đăng nhập OAuth và tích hợp với Supabase được quản lý nằm ngoài lần chạy này.

Lần này chưa xác minh lại trên Gemini và Supabase có dữ liệu thật. [Kết quả Gemini 5/5 ở `f484d02`](./AI_USAGE.md#53-kết-quả-kiểm-thử-gemini-thật-08122026) và các kiểm tra Supabase ở `e115321`, `a56c2bc` là minh chứng lịch sử, gắn với các phiên bản tương ứng.
