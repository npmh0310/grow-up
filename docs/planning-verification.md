# Năm của mình và Một đời đáng nhớ — 2026-11-24

Năm mục dưới cùng: Trang chủ / Hôm nay / Thêm việc / Năm của mình / Một đời đáng nhớ. Hai tên cuối do người dùng giao đặt tên. Avatar cạnh chuông tiếp tục mở menu. Thói quen vẫn thuộc Hôm nay, không còn mục riêng trên thanh dưới.

- `/preview/year`: mục tiêu trong năm, năm hiện tại tính theo Asia/Ho_Chi_Minh tại request time; hiển thị mục tiêu mẫu, tiến độ từ các việc liên quan và bước tiếp theo dẫn tới Hôm nay. Chưa có tạo/sửa mục tiêu thật.
- `/preview/life`: danh sách trải nghiệm bắt đầu trống, nhập 2–160 ký tự, thêm, đánh dấu đã trải nghiệm/bỏ đánh dấu, xóa và trả focus về ô nhập. Có trạng thái rỗng, lỗi giữ bản nhập, thông báo kết quả và cảnh báo dữ liệu tạm. “100” là ý tưởng của danh sách, không phải giới hạn cứng.
- Dock vẫn 72px, label area 26px cho phép hai dòng, icon backing cao 30px để cả tên dài nằm gọn ở 320px.

Kiểm tra: lint, typecheck, 30 test/8 file và production build đạt; detector `[]`. Hai route trả trang trong production local. Đã xem ảnh annual mobile 390px/desktop 1440px, life mobile 390px và 320px (`.impeccable/review/year-*`, `life-*`). Reviewer không tìm thấy lỗi thị giác; chỉ yêu cầu đồng bộ tài liệu tên/geometry với UI mới.

Giới hạn: dữ liệu mục tiêu năm là mẫu; danh sách trải nghiệm chỉ ở bộ nhớ trang, mất khi rời hoặc tải lại. Không backend/lưu trữ thật. Chưa thử thiết bị thật, Safari/Firefox, screen reader; tương tác đã kiểm tra bằng Testing Library. Không thêm dependency hoặc migration.
