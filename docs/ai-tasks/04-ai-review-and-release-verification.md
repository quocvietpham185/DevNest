# TASK-04 · Kiểm chứng AI và nghiệm thu theo SHA

## Yêu cầu giao cho AI lập trình

> Cải thiện nhánh feat/ai-governance-and-tests, ưu tiên D2, E3 và E4. Chạy lại toàn bộ kiểm thử trên đúng nhánh, ghi minh chứng theo SHA rồi commit và push lên GitHub.

- **Ngữ cảnh.** Nhánh ban đầu `39643e3` có hồ sơ nghiệm thu và test NewPost nhưng thiếu lệnh chạy. Dùng `f73aa9b` làm cơ sở kiểm chứng vì commit này đã tích hợp nhánh cũ vào `main` và sửa bộ chạy NewPost.
- **Phạm vi.** API AI, bộ đánh giá, Repo Share, kiểm thử API và Playwright, trigger CI cho nhánh, tài liệu nghiệm thu.
- **Giới hạn.** Dùng dữ liệu mẫu và phản hồi Gemini giả lập để tái lập lỗi. Không lấy bí mật hoặc dữ liệu trên môi trường thật. Báo riêng phần chưa xác minh trên Supabase/Gemini thật.
- **Tiêu chí đạt.** Có thất bại tái lập và đối chiếu đầu ra trước–sau. Tóm tắt có công nghệ được nhận diện nhưng không có trong nguồn phải chuyển sang bản trích đoạn. Dàn ý thiếu cấu trúc yêu cầu phải chuyển sang mẫu. Repo Share vẫn điền tay được sau khi hết thời gian tra cứu tối đa 3 giây. CI phải có kết quả cho đúng SHA.

Kết quả và phạm vi xác minh được lưu tại [hồ sơ nghiệm thu](../VERIFICATION.md).
