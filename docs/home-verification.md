# Trang chủ mục tiêu và điều hướng mới — 2026-11-24

Người dùng chốt giữ màu xanh hiện tại, dựng trực tiếp bằng code; thanh dưới lấy tinh thần MoMo với thao tác giữa nổi bật. Trang chủ `/` thay cho mục lục kỹ thuật; mục lục chuyển tới `/preview`. Liên kết từ auth và breadcrumb gallery đã chuyển theo.

## Phần đã dựng

- Trang chủ hiển thị mục tiêu đọc sách có thật trong fixture, tiến độ 1/3 công việc, bước tiếp theo và đường sang Hôm nay. Thói quen hiện có nằm bên dưới; không tạo thêm thành tích hay mục tiêu cá nhân giả.
- Hôm nay giữ nguyên tương tác công việc/thói quen. Chọn Công việc ở menu Ghi nhanh dẫn tới form thật `#new-task`; Ý tưởng/Nhật ký tiếp tục thông báo chưa khả dụng.
- Thanh dưới cao 72px + safe area, năm vị trí Trang chủ / Hôm nay / Ghi nhanh / Mục tiêu / Menu. Nút thêm xanh nổi giữa thanh, icon đang chọn có nền xanh nhẹ. Mục tiêu dẫn tới vùng mục tiêu trên Trang chủ, không giả có module quản lý mục tiêu đầy đủ.
- Câu tiếp năng lượng: lấy wikitext từ API Wikiquote phía server, cache 24 giờ, timeout 2.5 giây. Chỉ trích bộ chín tục ngữ tích cực đã xem xét; nội dung ngoài bộ chọn không được đưa lên UI. Có nguồn dẫn về trang gốc.
- Chọn câu bằng ngày Asia/Ho_Chi_Minh; cùng ngày giữ nguyên khi tải lại, đổi ở ngày kế tiếp. Lỗi HTTP, timeout, sai JSON hoặc thiếu câu dùng bộ dự phòng và có nhãn. Pool dự phòng giữ câu của ngày ổn định. Chu kỳ hiện tại chín ngày; có thể mở rộng tập chọn khi cần.
- Quote render tại request time bằng `connection()` trong Suspense, không đóng băng ngày lúc build. Trang đang mở lâu cần tải lại/điều hướng để nhận câu của ngày mới.

Nguồn: [Tục ngữ Việt Nam trên Wikiquote](https://vi.wikiquote.org/wiki/T%E1%BB%A5c_ng%E1%BB%AF_Vi%E1%BB%87t_Nam). Nội dung tục ngữ dân gian; giữ nguồn dẫn trong card. Không cài thư viện, không gửi dữ liệu người dùng tới nguồn.

## Kiểm chứng

- Lint, TypeScript, 24 test trong 6 file và production build đã đạt sau khi dựng. Test bao gồm điều hướng mới, form công việc, tiến độ mục tiêu, nguồn câu hợp lệ/sai/timeout, giữ câu cùng ngày và chuyển ngày lúc 00:00 giờ Việt Nam, cùng các tương tác cũ.
- Production `/` đã lấy được nguồn thật (không dùng dự phòng trong lần kiểm tra), có nội dung và nguồn trong HTML.
- Một batch ảnh: desktop 1440×900, mobile 390×844, hẹp 320×844 và Hôm nay 390×844. Đã mở xem mọi ảnh. Không cảnh báo tràn ngang từ script chụp. Ảnh ở `.impeccable/review/`; dùng các ảnh `*-tiles` để xem thanh dưới đúng viewport, vì full-page stitch bỏ thanh cố định ở các phần ảnh sau.
- Detector Impeccable chạy một lần trên UI thay đổi, trả `[]`.
- Finish reviewer độc lập: **ship**, không material fixes. Đã đánh giá đủ ảnh desktop/mobile/320px và thanh dưới của Trang chủ/Hôm nay. Không có ảnh comp được duyệt vì người dùng chọn code-first và pin tham chiếu MoMo.
- PRODUCT.md và direction contract lưu quyết định; DESIGN.md và `.impeccable/design.json` mô tả hệ giao diện thực tế sau khi dựng.

## Giới hạn

Chưa chạy thiết bị thật, Safari/Firefox hoặc screen reader. Ảnh mobile là viewport mô phỏng; focus và tương tác được kiểm tra bằng jsdom. Chưa đo lại performance trong đợt thêm Trang chủ này. Câu chỉ xoay trong chín tục ngữ đã chọn, không phải kho danh ngôn mới vô hạn. Mục tiêu/tiến độ vẫn là dữ liệu mẫu; chưa có backend/auth/lưu dữ liệu giữa các trang. Không có công bố deploy production công khai.

## Tinh chỉnh thanh dưới sau phản hồi tiếp theo

Thanh trắng hiện nổi cách hai bên và đáy safe area 12px, bo bốn góc 22px. Bỏ nút giữa nhô cao và viền trắng; nhãn/icon cùng hàng. Trạng thái đang chọn dùng nền xanh đặc và icon trắng; chuyển trạng thái 180ms và vẫn giữ focus rõ. Chỉ thay CSS điều hướng, không đổi luồng hoặc dữ liệu. Production build/TypeScript đạt; đã xem ảnh Trang chủ và Hôm nay ở 390px cùng desktop 1440px trong một batch (`.impeccable/review/nav-*`). Chưa thử thiết bị thật.

Reviewer mới cho thanh dưới: **ship**, không material fixes. Detector chỉ có advisory về cỡ nhãn 11px vốn đã dùng; đã ghi thành bước navigation-label trong DESIGN.md. Không chạy lại detector hoặc thêm vòng chỉnh hình.

## Năm thao tác trực tiếp và avatar menu

Theo yêu cầu tiếp theo, thanh dưới có đúng năm liên kết Trang chủ / Hôm nay / Thêm việc / Mục tiêu / Thói quen; không còn menu hoặc chọn tiếp thao tác. Nút avatar cạnh chuông mở drawer điều hướng/tài khoản từ bên phải ở mọi kích thước, đóng trả focus về avatar. Trạng thái chọn theo cả pathname và hash, gồm mục tiêu, form thêm việc và thói quen; nhảy anchor trong Hôm nay giữ dữ liệu đang thao tác.

Lint, TypeScript/production build và 26 test đạt. Detector trả `[]`. Đã xem ảnh mobile 390px và desktop 1440px (`.impeccable/review/five-actions-*`). Các test kiểm tra đủ năm đích trực tiếp, avatar mở/đóng và trả focus, cùng active khi đổi hash. Chưa kiểm tra trên thiết bị thật.
