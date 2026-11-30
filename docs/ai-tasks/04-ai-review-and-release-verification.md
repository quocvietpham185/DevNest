# TASK-04 · Kiểm chứng AI và nghiệm thu theo SHA

## Yêu cầu giao cho AI lập trình

> Hãy cải thiện nhánh feat/ai-governance-and-tests lên 9/10 theo rubric trong ảnh, ưu tiên D2, E3 và E4. Chạy lại toàn bộ kiểm thử trên đúng nhánh, ghi minh chứng theo SHA rồi commit và push lên GitHub.

- **Ngữ cảnh.** Nhánh ban đầu `39643e3` có hồ sơ nghiệm thu và test NewPost nhưng thiếu lệnh chạy. Dùng `f73aa9b` làm cơ sở kiểm chứng vì commit này đã tích hợp nhánh cũ vào `main` và sửa bộ chạy NewPost.
- **Phạm vi.** API AI, bộ đánh giá, Repo Share, kiểm thử API và Playwright, trigger CI cho nhánh, tài liệu nghiệm thu.
- **Giới hạn.** Dùng dữ liệu mẫu và phản hồi Gemini giả lập để tái lập lỗi. Không lấy bí mật hoặc dữ liệu trên môi trường thật. Báo riêng phần chưa xác minh trên Supabase/Gemini thật.
- **Tiêu chí đạt.** Có thất bại tái lập và đối chiếu đầu ra trước–sau. Tóm tắt có công nghệ được nhận diện nhưng không có trong nguồn phải chuyển sang bản trích đoạn. Dàn ý thiếu cấu trúc yêu cầu phải chuyển sang mẫu. Repo Share vẫn điền tay được sau khi hết thời gian tra cứu tối đa 3 giây. CI phải có kết quả cho đúng SHA.

Kết quả và phạm vi xác minh được lưu tại [hồ sơ nghiệm thu](../VERIFICATION.md).

## Phản biện đầu ra và quyết định sửa (D2)

| Ca | Đầu ra mô phỏng và quan sát trên `f73aa9b` | Quyết định và điều kiện kiểm lại |
|---|---|---|
| Tóm tắt README | README mô tả React và PostgreSQL. Phản hồi mô phỏng thêm “The API runs on TypeScript.” API trả `source: gemini`. | Đối chiếu các tên công nghệ trong danh sách hỗ trợ với tiêu đề và README. Khi không có căn cứ, trả `extractive-fallback`. Test xác nhận còn nội dung PostgreSQL và không có TypeScript. |
| Dàn ý Markdown | Phản hồi mô phỏng có một tiêu đề thật. Ba tiêu đề còn lại nằm trong khối mã. API vẫn trả `source: gemini`. | Yêu cầu tiêu đề theo đúng thứ tự và kiểm tra bên ngoài khối mã. Dàn ý không đạt dùng `template-fallback`. Test bổ sung xác nhận dàn ý tiếng Việt đủ mục vẫn giữ nhãn `gemini`. |
| Hạn mức nhà cung cấp | Nhiều lượt gọi liên tiếp trong một tiến trình cùng dùng khóa Gemini của server. Mã cơ sở chưa giới hạn số lượt chuyển tới nhà cung cấp. | Giới hạn 30 lượt gọi/phút/tiến trình. Test với đồng hồ giả lập chứng minh lượt tiếp theo dùng fallback và chuyển lại Gemini sau khi cửa sổ hết hạn. |

Hai test hồi quy đầu tiên được chạy lại với cùng fixture trên bản cơ sở `f73aa9b` và thất bại đúng ở nhãn nguồn. Các assertion tương ứng đạt sau bản sửa `8c440b0`, hiện là [`1312a76` trên nhánh](https://github.com/quocvietpham185/DevNest/commit/1312a76de469ceb28287db92c405addba649aa02). [Fixture và assertion](../../server/test/api.test.ts)

Kiểm tra tên công nghệ có phạm vi hữu hạn. Nó xác minh những thuật ngữ đã định nghĩa, còn độ chính xác của các nhận định khác cần được đối chiếu với README gốc.

## Kiểm chứng hành vi (E3)

- **Repo Share.** Đối chiếu PRD với giao diện và rút giới hạn chờ phía người dùng xuống 3 giây. Kịch bản Chromium giữ request GitHub chờ, kiểm tra thông báo, nhập ghi chú và xác nhận trang chi tiết. Kịch bản trùng repo kiểm tra request xóa bản ghi cha đã tạo sau khi lần ghi chi tiết thất bại.
- **Bài nháp.** Chạy schema thật trên PostgreSQL 16. Tác giả đọc được bài nháp. Một tài khoản khác không thể đọc hoặc xuất bản. Khách không đọc được bài nháp nhưng đọc được sau khi tác giả xuất bản. Fixture Auth chỉ cung cấp định danh cho PostgreSQL. Kịch bản Chromium riêng kiểm tra UI với phản hồi Supabase mô phỏng.
