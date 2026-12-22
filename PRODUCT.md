# Grow Up

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Người dùng cá nhân theo đuổi mục tiêu, công việc và thói quen hằng ngày; sản phẩm cũng có định hướng làm cùng bạn bè.

## Product Purpose

Giúp người dùng nhìn thấy điều đang hướng tới, có động lực và biết bước nhỏ nên làm tiếp. Trang chủ ưu tiên mục tiêu; Hôm nay dành cho xử lý công việc.

## Capabilities and Constraints

Next.js App Router, TypeScript, CSS Modules, Radix và Lucide. Hiện là ứng dụng xem thử bằng dữ liệu mẫu, chưa có tài khoản/backend hoặc lưu dữ liệu thật. Giữ các tương tác công việc và thói quen đã có. Câu tiếp năng lượng bằng tiếng Việt được lấy từ nguồn công khai và thay đổi theo ngày, có dự phòng khi nguồn lỗi.

## Brand Commitments

Tên Grow Up, giữ logo SVG và màu xanh hiện tại. Người dùng yêu cầu thanh điều hướng hấp dẫn hơn theo tinh thần MoMo, chữ gọn, thao tác dễ tìm. Đã chọn dựng trực tiếp bằng code.

## Evidence on Hand

Đặc tả trong docs/product-spec.md; fixture công việc/mục tiêu/thói quen trong src/fixtures/today.ts. Ảnh người dùng là bằng chứng thanh dưới hiện tại chưa đạt yêu cầu. Không có dữ liệu cá nhân thật hoặc thành tích người dùng để công bố.

## Product Principles

- Mở vào thấy mục tiêu trước, sau đó là bước thực hiện.
- Tách tổng quan lấy động lực khỏi danh sách xử lý công việc.
- Hành động chính luôn dễ nhận biết và có kết quả thật trong phạm vi demo.
- Không báo đã lưu hoặc đã đăng nhập khi chưa có dịch vụ thật.

## Core Navigation

Năm lối vào theo yêu cầu mới: Trang chủ, Hôm nay, Thêm việc, mục tiêu trong năm và 100 điều muốn trải nghiệm trong đời. Tên triển khai cho hai mục cuối: “Năm nay” và “Cuộc đời”. Thói quen nằm trong Hôm nay; menu điều hướng/tài khoản nằm ở avatar cạnh chuông. Trang năm trình bày kết quả đã ghi nhận, chặng hiện tại và bước tiếp theo; cho chọn chặng ưu tiên trên Trang chủ và cập nhật kết quả. Danh sách cuộc đời cho thêm/đánh dấu/xóa và hoàn tác lần xóa gần nhất; dữ liệu chỉ nằm trên trang đang mở, mất khi rời trang hoặc tải lại. Liên kết Thêm việc trên desktop và thanh dưới mở thẳng form; các tiện ích xem thử nằm trong vùng thu gọn.

## Home hierarchy and activity

Home ưu tiên: câu tiếp năng lượng ở đầu, một chặng ưu tiên nổi bật gồm đích năm, chặng hiện tại, số đo và bước hôm nay. Các đích đang theo đuổi và checkbox thói quen đến lịch là phần phụ; không lặp lại toàn bộ danh sách Hôm nay. Người dùng chủ động đổi chặng ưu tiên từ Home hoặc Năm nay; lựa chọn ổn định khi chuyển trang trong phiên.

Hoàn thành việc chạy/đọc mẫu mở form ghi kết quả tùy chọn; có thể chọn “Để sau” mà không đổi số đo. Home và Năm nay cũng mở được form trực tiếp. Quãng đường và pace ghi buổi chạy gần nhất; chặng chạy dùng quãng chạy liên tục tốt nhất, không cộng các buổi hoặc dấu tích. Trang đọc là số nguyên 0–240 của một cuốn mẫu; chỉ khi ở trang 240 và xác nhận đọc xong mới đổi kết quả năm từ 3 lên 4/12 cuốn. Đây chưa phải hệ thống quản lý nhiều cuốn sách.

Hôm nay sắp việc trọng tâm, thói quen đến lịch, việc khác, việc đã xong trong vùng thu gọn rồi form thêm việc; mỗi việc liên quan có ngữ cảnh mục tiêu năm. Thói quen đi bộ và đọc sách 30 phút xuất hiện hằng ngày; nhật ký theo thứ Hai/Tư/Sáu. Bộ nhớ ở gốc chia sẻ dấu tích, lựa chọn ưu tiên và số đo giữa Home, Hôm nay và Năm nay. Sang ngày Việt Nam mới chỉ đặt lại dấu tích và lịch thói quen; số đo và ưu tiên vẫn giữ trong phiên. Tải lại đặt lại toàn bộ dữ liệu mẫu. Không có lịch sử, backend, tài khoản thật hoặc AI tạo kế hoạch.

## Shared illustration system

Minh họa tối giản theo vai trò dùng chung trong dự án: câu tiếp năng lượng, kế hoạch ngày, chặng ngắn, kế hoạch năm, cuộc đời và trạng thái trống. Chỉ xanh rừng, sắc xanh nhạt và trắng ngà; không gán hình theo từng nội dung mục tiêu như chạy bộ hay đọc sách. Bộ cũ theo chủ đề đã được thay thế.
