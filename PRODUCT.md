# Grow Up

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Người dùng cá nhân theo đuổi mục tiêu, công việc và thói quen hằng ngày; sản phẩm cũng có định hướng làm cùng bạn bè.

## Product Purpose

Giúp người dùng nhìn thấy điều đang hướng tới, có động lực và biết việc nên làm tiếp. Trang chủ nhắc thói quen, việc hôm nay và mục tiêu năm; màn Hôm nay để sắp xếp cả ngày.

## Capabilities and Constraints

Next.js App Router, TypeScript, CSS Modules, Radix và Lucide. Chưa có tài khoản/backend: dữ liệu lưu trong trình duyệt của máy đang dùng (localStorage `growup:v1`), xuất/mở lại bằng file JSON, chưa đồng bộ thiết bị. Lần đầu mở có dữ liệu mẫu và nút xóa mẫu. Câu nói mỗi ngày lấy từ bộ tuyển chọn trong `src/lib/dailyQuote.ts` (2 câu nước ngoài rồi 1 câu Việt, có xuất xứ), không gọi mạng.

## Brand Commitments

Tên Grow Up, giữ logo SVG và màu xanh hiện tại. Người dùng yêu cầu thanh điều hướng hấp dẫn hơn theo tinh thần MoMo, chữ gọn, thao tác dễ tìm. Đã chọn dựng trực tiếp bằng code.

## Evidence on Hand

Đặc tả trong docs/product-spec.md; fixture công việc/mục tiêu/thói quen trong src/fixtures/today.ts. Ảnh người dùng là bằng chứng thanh dưới hiện tại chưa đạt yêu cầu. Không có dữ liệu cá nhân thật hoặc thành tích người dùng để công bố.

## Product Principles

- Mở vào thấy mục tiêu trước, sau đó là việc cần làm.
- Tách tổng quan lấy động lực khỏi danh sách xử lý công việc.
- Hành động chính luôn dễ nhận biết và có kết quả thật trong phạm vi demo.
- Không báo đã đồng bộ hoặc đã đăng nhập khi chưa có dịch vụ thật; nói rõ dữ liệu nằm trên máy này.

## Core Navigation

Thanh dưới dạng viên nổi, chỉ có icon: Trang chủ, Hôm nay, Thêm, Năm nay, 100 điều. Nút Thêm mở một form duy nhất cho việc: không lặp thì là Việc, có lặp thì là Thói quen. Mục tiêu tạo ở Năm nay. Chi tiết mục tiêu (`/preview/year/[id]`) mở từ Năm nay và Trang chủ; Nhìn lại tuần (`/preview/review`) mở từ Trang chủ và menu ở avatar. Menu avatar còn có góp ý và phần Dữ liệu (lưu ra file, mở từ file, bắt đầu trống).

## Ba danh sách và thuật ngữ (chỉ dùng đúng các từ này trên giao diện)

| Màn | Câu hỏi | Mỗi dòng |
|---|---|---|
| **100 điều** | Trước khi chết tôi muốn làm gì? | **Điều** |
| **Năm nay** | Năm nay tôi làm được gì? | **Mục tiêu** |
| **Hôm nay** | Hôm nay tôi cần làm gì? | **Việc** |

- Ba danh sách **tách riêng, không liên kết**: xong một việc không đổi mục tiêu, xong mục tiêu không đổi 100 điều. Trang chủ nhắc thói quen, việc hôm nay và mục tiêu năm.
- **Thói quen**: việc lặp lại theo lịch, nằm trong Hôm nay.
- **Số đo**: con số bạn ghi để tính tiến độ mục tiêu đo bằng số (tùy chọn).
- **Quan trọng** (sao): tối đa 3 việc mỗi ngày, và một mục tiêu để Trang chủ nhắc đầu tiên.
- Trạng thái: Đang làm, Tạm dừng, Xong. Không dùng: bước, việc nhỏ, chặng, cột mốc, hoàn thành, theo đuổi, trọng tâm, ưu tiên.

## Core loop and rules

Lý do từng lựa chọn: docs/redesign-decisions.md.

- **Trang chủ** chỉ để nhắc: header có lời chào, dải ngày, số việc và thói quen đã xong; dưới đó là câu nói (chạm một ngày thì mở Hôm nay ở ngày đó); Chủ nhật và Thứ hai có thêm lối vào Nhìn lại tuần, mở một lần thì ẩn; Thói quen cần làm hôm nay; Việc (cùng một danh sách với màn Hôm nay, xong thì xuống cuối); rồi Năm nay (mục tiêu quá 7 ngày chưa ghi số đo có nút thước dây; chưa có mục tiêu thì có nút thêm). Mỗi danh sách tối đa 8 dòng, tick tại chỗ. Không có 100 điều (cờ `SHOW_LIFE`). Biểu đồ tuần nằm ở Nhìn lại tuần.
- **Giao diện** Sáng, Tối hoặc Theo máy, chọn trong menu cá nhân.
- **Việc** có ngày dự định; chưa xong thì tự ở lại Hôm nay với nhãn ngày cũ, không tự đổi ngày. Tối đa 3 việc quan trọng mỗi ngày.
- **Thói quen** ghi theo ngày, sửa được ngày đã qua; ngày ngoài lịch và thời gian tạm dừng không làm đứt chuỗi, không tính vào tỷ lệ.
- **Mục tiêu** đo bằng số (giá trị hiện tại là bản ghi mới nhất), hoặc chỉ cần đánh dấu xong. App không tự kết luận là đã xong.
- **Xóa** mục tiêu thì xóa số đo. Mọi thao tác xóa có Hoàn tác.
- **Liên kết** và **Chặng** đang ẩn (cờ `SHOW_LINKS`, `SHOW_MILESTONES` trong `src/store/model.ts`), dữ liệu cũ giữ nguyên.
- Chưa có: nhóm, AI lập kế hoạch, đăng nhập, ma trận Eisenhower, việc lặp, kho ý tưởng.

## Shared illustration system

Minh họa tối giản theo vai trò dùng chung trong dự án: câu tiếp năng lượng, kế hoạch ngày, chặng ngắn, kế hoạch năm, cuộc đời và trạng thái trống. Chỉ xanh rừng, sắc xanh nhạt và trắng ngà; không gán hình theo từng nội dung mục tiêu như chạy bộ hay đọc sách. Bộ cũ theo chủ đề đã được thay thế.

Tổng kết năm: số ngày có tiến bộ, chuỗi thói quen dài nhất, tháng sôi nổi nhất, mục tiêu và những điều đã làm; tự tính từ dữ liệu, tháng 1 vẫn xem năm vừa qua.

Đồng bộ: tạo mã 24 ký tự ở một máy, nhập ở máy kia (Cá nhân → Đồng bộ các máy). Không cần tài khoản; ai có mã thì xem và sửa được dữ liệu. Chưa nối thì dữ liệu chỉ nằm trên máy.

Mất mạng: sau lần mở đầu tiên, các màn chính và trang mục tiêu vẫn mở, tick và thêm được; có mạng lại thì tự đồng bộ nếu đã nối mã.

Một dòng mỗi ngày: một câu và một ảnh tuỳ chọn, viết ở Trang chủ, xem lại và sửa được; có dòng cùng ngày các năm trước thì hiện lại. Ngày cũ viết bù ở Hôm nay.

Bản đồ đời mình (100 điều → Bản đồ): mỗi hàng một năm tuổi, mỗi ô một tuần. Điều đã làm và dòng đã viết sáng lên đúng tuần. Số năm chỉ để vẽ lưới, không phải dự đoán.

Thư gửi tương lai (dưới bản đồ): khóa tới ngày mở, trước đó chỉ xem được ngày hoặc xóa. Tới ngày thì Trang chủ có một dòng mời mở. Khóa ở giao diện, không mã hóa: file sao lưu vẫn đọc được.

Nhắc bật đồng bộ: một dòng ở Trang chủ khi đã có kỷ niệm mà chưa có mã, tắt là thôi. Có bản mới thì hiện toast "Tải lại" (so `/api/version`).

Ảnh kỷ niệm: mỗi điều đã làm gắn được một ảnh, xem ở mục "Đã làm" và trong Tổng kết năm. Chỉ máy có mã đồng bộ mới mở được; file sao lưu không kèm ảnh.

Số bước từ iPhone: thói quen tự tick khi đủ bước, mục tiêu km có thể cộng dồn hoặc lấy ngày dài nhất (gồm cả đi bộ). Chi tiết thói quen có lịch 5 tuần và cả năm.

Gợi ý việc: khi tạo mục tiêu, AI đưa 3–5 việc đầu tiên, tick việc nào thì chỉ thêm việc đó.

Cùng làm: mời bạn bè vào một mục tiêu bằng liên kết. Mọi người chỉ thấy tên và tiến độ của nhau; lý do, ghi chú, việc, thói quen và 100 điều vẫn riêng.
