# Grow Up — Thứ tự triển khai

Đây là thứ tự xây dựng đề xuất, không phải cam kết thời gian. Phạm vi chức năng nằm trong [đặc tả](product-spec.md), quy tắc nằm trong [dữ liệu](data-and-rules.md). Cập nhật theo yêu cầu dựng UI common trước; chi tiết đợt đầu tại [kế hoạch UI](ui-implementation-plan.md).

## Bước 0 — Dựng UI common trước

- Đề xuất Next.js + TypeScript, CSS variables/CSS Modules, Radix cho dialog/menu khi cần; chưa thêm backend ở đợt UI.
- UI-1: khởi tạo app, token, font tiếng Việt và logo SVG v2.
- UI-2: control, form và trạng thái loading/rỗng/lỗi.
- UI-3: AppShell, sidebar, drawer và thanh điều hướng mobile.
- UI-4: Hôm nay với dữ liệu demo riêng, tương tác trong phiên.
- UI-5: bộ form tài khoản preview, không giả đăng nhập/gửi email thành công.
- UI-6: kiểm tra responsive, bàn phím, tương tác, lint/typecheck/build và ghi kết quả.

**Đầu ra:** app preview chạy local, component dùng chung và hai loại bố cục chính đã kiểm tra. Chưa phải sản phẩm có tài khoản hoặc lưu dữ liệu thật.

## Bước 1 — Tài khoản và dữ liệu cá nhân

- Chốt và cấu hình dịch vụ xác thực/email, cơ sở dữ liệu và môi trường; đề xuất Supabase, chưa tự tạo dịch vụ hoặc phát sinh chi phí.
- Đăng ký, xác thực, đăng nhập/đăng xuất, khôi phục mật khẩu và hồ sơ.
- Tái sử dụng UI common; nối phiên thật, route sản phẩm và kiểm tra quyền tại máy chủ/cơ sở dữ liệu. Route preview không được dùng làm cách bỏ qua bảo vệ dữ liệu thật.
- Bắt đầu bằng Kho ý tưởng và Nhật ký để có luồng tạo/sửa/xóa riêng tư hoàn chỉnh.

**Kiểm tra:** hai tài khoản không đọc/sửa được dữ liệu của nhau; phiên hết hạn được xử lý; lỗi lưu không làm mất bản đang nhập.

## Bước 2 — Mục tiêu và công việc

- Mục tiêu, cột mốc, công việc, checklist và hai cách đo tiến độ.
- Hôm nay/tuần này, ma trận Eisenhower và 3 việc trọng tâm.
- Chuyển ý tưởng thành mục tiêu/công việc.

**Kiểm tra:** luồng mục tiêu → việc → tiến độ, mục tiêu tăng/giảm chỉ số, không có việc, việc hủy, xóa liên kết và không tạo trùng khi gửi lại.

## Bước 3 — Cuộc đời, thói quen và nhìn lại

- Chốt giới hạn ảnh, lưu trữ riêng tư và cách dọn tệp khi xóa.
- Danh sách cuộc đời, liên kết mục tiêu và kỷ niệm có ảnh riêng tư.
- Thói quen theo lịch, ghi nhận và thống kê.
- Tổng quan, nhìn lại tuần/tháng và liên kết nhật ký với mục tiêu.

**Kiểm tra:** ảnh không bị truy cập chéo tài khoản; lịch thói quen không tính ngày nghỉ; thống kê và kỳ nhìn lại đúng múi giờ.

## Bước 4 — Lặp lại và nhắc việc

- Chọn và cấu hình tác vụ định kỳ với khóa chống chạy trùng trước khi bật nhắc việc.
- Công việc lặp ngày/tuần và chỉnh sửa một lần/các lần tương lai.
- Thông báo trong app, nhắc việc và cài đặt bật/tắt.

**Kiểm tra:** chạy tác vụ nhiều lần không sinh trùng; lần đã hoàn thành không đổi; việc hủy/hoàn thành không còn gửi nhắc; đổi lịch/múi giờ có hành vi đúng đặc tả.

## Bước 5 — AI lập kế hoạch

- Chọn nhà cung cấp, schema đầu ra, hạn mức sử dụng và ngân sách; khóa API chỉ ở server.
- Thu thập hoàn cảnh → tạo bản nháp → chỉnh sửa → xem trước → áp dụng.
- Đề xuất điều chỉnh dựa trên tiến độ, giữ lịch sử đã làm.
- Giới hạn sử dụng, lỗi/timeout và kiểm soát ngữ cảnh riêng tư.

**Kiểm tra:** dữ liệu AI phải qua kiểm tra cấu trúc; chưa chấp nhận thì không ghi dữ liệu; áp dụng lại không trùng; đề xuất cũ không ghi đè thay đổi mới; không tự gửi nhật ký.

## Bước 6 — Nhóm

- Nhóm, lời mời, vai trò, chuyển chủ và rời nhóm.
- Mục tiêu chung, phân công, bình luận và thông báo.
- Sao chép mục tiêu cá nhân có xem trước; AI cho chủ nhóm.

**Kiểm tra:** ít nhất ba tài khoản (chủ nhóm, thành viên, người ngoài); kiểm tra quyền qua API trực tiếp, lời mời hết hạn/thu hồi, mất quyền ngay khi rời nhóm, bỏ phân công và không lộ dữ liệu cá nhân.

## Bước 7 — Hoàn thiện trước sử dụng thật

- Xuất/xóa tài khoản, xóa nhóm và dọn tệp liên quan.
- Kiểm tra lại toàn bộ luồng xuyên suốt trong đặc tả, giao diện di động và bàn phím.
- Kiểm tra bản sao lưu/khôi phục, lỗi dịch vụ email/AI và giới hạn sử dụng thực tế.
- Công bố rõ dữ liệu gửi tới AI và chính sách lưu giữ/xóa.

**Điều kiện hoàn thành:** cả 9 module có luồng hoạt động, các kiểm tra quyền và toàn vẹn dữ liệu đã đạt, không còn chức năng giả hoặc nút chưa hoạt động trong phạm vi đã triển khai.

## Chưa đưa vào phạm vi

- Module Dự án riêng, cây WBS nhiều cấp.
- Học tập & kỹ năng hoặc Phiên tập trung thành module riêng.
- Chat thời gian thực, bảng xếp hạng, mạng xã hội và chia sẻ nhật ký công khai.
- AI tự hành sửa kế hoạch, tư vấn chuyên môn hoặc truy cập toàn bộ dữ liệu mặc định.
- Đăng nhập Google ở bước đầu, push trình duyệt, email nhắc việc và app native.
- Dự đoán thời gian/chi phí khi chưa chốt công nghệ và phạm vi từng đợt.
