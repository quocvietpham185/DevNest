# TASK-05 · Kiểm chứng lịch sử và CI trên `main`

## Yêu cầu và giới hạn

Giữ từng commit trên `main`, chuyển các ngày tác giả hoặc người ghi commit thuộc tháng 12/2026 về tháng 11/2026, rồi chạy lại bộ kiểm thử theo `AGENTS.md` và ghi kết quả theo SHA. Giữ nguyên nội dung từng commit, thứ tự cha của merge commit và các mốc ngày ngoài tháng 12.

## Quyết định và đối chiếu

- Tạo bản sao lưu local `backup/main-before-november-2ea87ad` cho đầu nhánh trước khi đổi. Dùng lại các SHA đã đổi trên nhánh governance khi commit chung có cùng nội dung và cha. Chỉ cập nhật ref `main` trên GitHub nếu nó vẫn ở SHA cũ đã kiểm tra.
- Có 152 commit trên cả hai snapshot mã và 91 commit đổi ngày. Đối chiếu cây thư mục, nội dung commit và thứ tự cha từng commit. Một chữ ký cũ thuộc commit đã đổi SHA nên được giữ ở bản sao lưu gốc.
- Ngày Git sau khi sắp lại là 30/11/2026. Nhật ký chạy test và GitHub Actions vẫn ghi ngày kiểm thử thực tế.

[Kết quả kiểm thử và các SHA đối chiếu](../VERIFICATION.md).
