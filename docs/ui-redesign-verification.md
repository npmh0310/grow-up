# Grow Up — Kiểm tra thiết kế lại UI, 2026-11-24

Kind: software — ứng dụng lập kế hoạch cá nhân. Thiết kế theo kit tham chiếu người dùng: trắng ấm / xanh rừng / Be Vietnam Pro / bo control 6px, panel 10px, dialog 14px. Giữ logo SVG. Không dùng hero, ground, shader, scene, moment hoặc ảnh trang trí; đây là màn hình ứng dụng. Bảng màu và mật độ do người dùng chốt thay cho deal marketing ngẫu nhiên của skill.

## Thay đổi

- Hệ chữ 12/13/14/16/21/24px; ô nhập mobile 16px. Nền `#fafaf7`, chữ `#242820`, chữ phụ `#62675e`, accent `#243d28`.
- Sidebar 208px; topbar 52px (mobile 48px), bỏ blur. Thanh dưới 56px + safe area, ba mục Hôm nay / Ghi nhanh / Menu; không mục chưa hoạt động hoặc dòng phụ. Module tương lai nằm trong details “Sắp có”.
- Hôm nay: tiến độ ở đầu trang, menu Xem thử thay toolbar trạng thái, thông báo demo bằng chữ nhỏ, bỏ badge trọng tâm lặp lại, form thêm việc ở cuối danh sách. Cột phụ 280px từ 1100px; dưới mức này mục tiêu và thói quen theo sau công việc.
- Đồng bộ control, gallery, mục lục, form tài khoản và overlay qua token/CSS Modules. Form auth tối đa 380px, bỏ panel bao lớn.
- Không đổi route, API, props công khai, fixture hoặc quy tắc dữ liệu. Không thêm dependency.

## Kết quả đã chạy

| Kiểm tra | Kết quả |
|---|---|
| ESLint | PASS |
| TypeScript | PASS |
| Vitest | PASS — 4 file, 20 test |
| Production build | PASS — 10 route tĩnh |
| HTTP 8 route preview/mục lục | Tất cả 200 |
| Hôm nay, ảnh 1440/1024/820/768/390/320 | Đã chụp và xem; không có cảnh báo tràn ngang từ shoot.mjs |
| Viewport 640×400 | Đã chụp và xem, mô phỏng diện tích CSS khi zoom 200%; chưa thử phím zoom thật |
| Login và gallery ở 390px | Đã chụp và xem, không cảnh báo tràn ngang |
| Thanh dưới | Đã xem trên ảnh viewport mobile trước khi stitch, nhãn một dòng, icon đồng hàng |
| Tương phản token | Chữ/canvas 14.35:1; chữ phụ/canvas 5.55:1; chữ phụ/trắng 5.80:1; trắng/accent 11.84:1; viền input/trắng 3.50:1 |

Test tương tác bảo vệ thêm/hoàn thành việc, giới hạn ba trọng tâm, lỗi validation không mất nội dung, focus sau khi chuyển danh sách và đóng dialog, ghi nhận/bỏ ghi nhận thói quen, menu trạng thái tải/dài/bình thường/rỗng/lỗi, drawer giữ và trả focus, cùng ghi nhanh không giả lưu dữ liệu. Các kiểm tra focus là jsdom, chưa chạy lại bằng bàn phím trình duyệt thật.

## Công cụ và ngoại lệ

Dùng script `shoot.mjs` và `perf.mjs` của design-taste-frontend, từng Chrome headless riêng theo thứ tự. Bản kiểm tra: production tại http://127.0.0.1:3100. Không dùng browser tool hoặc sửa file của skill.

- `assets/layout/check.mjs` không chạy được: “Chrome did not start”. `consistency.mjs` không chạy được: “Chrome exited early (null)”. Log gốc lưu cùng ảnh. Không coi đây là PASS; chưa có kết luận tự động về layout/consistency. Các quy tắc hero toàn màn hình, section 1–2 màn hình và chữ marketing của skill không áp dụng cho app này.
- `perf.mjs` chạy đủ ba lượt ở 1440 và 390, host CPU 15–17%. Không request hỏng, layout shift 0, long task 0, blocking time 0. Tổng tải khoảng 284–298 KiB; FCP/LCP median 44–60ms trong môi trường local CPU, không phải số đo mạng thực tế.
- Perf có **FAIL về số file font**: 8 file, tổng 69.4 KiB. Be Vietnam Pro 400/500/600 được next/font chia theo Unicode cho tiếng Việt và Latin. Giữ ngoại lệ này để giữ đủ nét chữ và glyph tiếng Việt; chưa bổ sung công đoạn gộp font riêng. Không báo toàn bộ perf PASS.
- Perf có **WARN về JS parsed**: khoảng 601–622 KiB chưa nén, JS truyền khoảng 186–194 KiB. Giữ stack Next/React/Radix hiện có; không thay thư viện trong đợt đổi UI.

## Bằng chứng và giới hạn

Ảnh và log tại [screenshots/ui-redesign](screenshots/ui-redesign/). Ảnh full-page là ảnh stitch: thanh cố định có thể bị bỏ hoặc nằm giữa ảnh, không dùng ảnh đó để đánh giá che khuất khi cuộn. [mobile-navigation.jpg](screenshots/ui-redesign/mobile-navigation.jpg) là ảnh viewport riêng có thanh dưới.

Chưa chạy thiết bị thật, Safari/Firefox, screen reader, bàn phím ảo, zoom bằng phím và đo tự động nội dung cuối trang với safe area thật. Chưa chụp riêng mọi trạng thái demo ở mọi viewport; chúng có test tương tác. Các auth preview dùng chung form/layout nhưng chỉ login được xem lại trực quan trong đợt này.

Dữ liệu vẫn là demo trong bộ nhớ, mất khi tải lại; chưa có backend/auth thật. Không phát sinh ảnh thay thế, giá/giờ/địa chỉ giả định, tài sản bên thứ ba hoặc dịch vụ mới.
