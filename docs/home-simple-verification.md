# Home ba phần — 2026-11-24

Cấu trúc người dùng chốt: câu tiếp năng lượng ở đầu, chặng ngắn gắn mục tiêu năm, một checklist gồm việc hôm nay và thói quen đến lịch. Đã bỏ thẻ mục tiêu xanh lớn, khung quote lớn, khối thói quen riêng và CTA Hôm nay lặp lại. Điều hướng vẫn Trang chủ / Hôm nay / Thêm việc / Năm nay / Cuộc đời.

## Hành vi

- Hai chặng mẫu: chạy liên tục 5km (kết quả ghi nhận mẫu 3/5km) thuộc mục tiêu năm chạy10km pace6; đọc cuốn sách hiện tại (120/240 trang) thuộc mục tiêu năm đọc12cuốn (kết quả mẫu3/12cuốn).
- Thanh kết quả dùng km/trang/cuốn đã ghi nhận, không suy ra hoàn thành mục tiêu từ checkbox. Checklist có bộ đếm thực hiện riêng.
- Thói quen đọc30phút và đi bộ hiện hằng ngày; nhật ký chỉ thứ Hai/Tư/Sáu. Không có thêm khối thói quen trên Home.
- DailyActivityProvider ở root giữ dấu tích công việc và thói quen giữa Home/Hôm nay/Năm nay qua điều hướng client; link Thêm việc giữ phiên. Root nhận ngày Asia/Ho_Chi_Minh tại request time, nên các route dùng dynamic rendering. Provider làm mới hoạt động lúc qua nửa đêm theo giờ Việt Nam.
- Năm nay xem cùng mục tiêu và bước chưa hoàn thành tiếp theo. TaskRow có anchor riêng để đường dẫn đến đúng công việc.
- Nguồn quote/caching/collection dự phòng giữ nguyên; trình bày thành câu chữ nhỏ kèm nguồn, không card. Quote đang mở cần navigation/refresh để nhận câu server của ngày mới.

## Kiểm chứng

Lint, TypeScript qua production build và **33 test / 9 file** đạt. Có test thứ tự energy trước chặng, liên kết chặng–năm, một checklist, kiểm tra chéo Home→Hôm nay→Home, kết quả3/12cuốn và120/240trang không đổi theo checkbox, lọc lịch đọc sách/nhật ký, đổi ngày lúc 00:00 Việt Nam và các tương tác cũ. Detector lần này trả `[]`.

Một batch ảnh Home ở 1440px, 390px và320px, đã mở xem; không có cảnh báo tràn ngang. Ảnh trong `.impeccable/review/home-simple-*`. Bản desktop chụp viewport1440×950 để tránh lỗi stitch của công cụ làm ẩn sidebar cố định khi trang dài hơn viewport900px vài pixel. Dùng viewport tiles mobile để xem thanh dưới; full-page stitch bỏ thanh cố định ở phần ảnh sau.

## Giới hạn

Chặng, kế hoạch và các kết quả là dữ liệu minh họa; chưa nối nhà cung cấp AI, chưa có hỏi hoàn cảnh/tạo nháp/chấp nhận/áp dụng kế hoạch AI thật hoặc form nhập kết quả đo. Không có chương trình tập cá nhân được kê cho người dùng. Trạng thái chỉ ở bộ nhớ phiên, mất khi tải lại; chưa có lịch sử, database hoặc auth. Chưa thử thiết bị thật, Safari/Firefox hoặc screen reader. Không thêm dependency hay khóa API.

Finish reviewer độc lập: **ship**, không material fixes; đã kiểm tra đủ desktop/mobile/320px và viewport dock. Tài liệu DESIGN.md/sidecar đã đồng bộ với cấu trúc mới.
