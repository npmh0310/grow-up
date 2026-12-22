Kind: software — giao diện ứng dụng phát triển bản thân.
Thiết kế cập nhật 2026-11-24 theo kit tham chiếu người dùng: trắng ấm / xanh rừng / Be Vietnam Pro / bo nhỏ. Thay thế deal màu cũ; ứng dụng dùng CSS Modules hiện có, không dùng hero hoặc section marketing.

# Grow Up — Định hướng UI và bộ giao diện chung

## 1. Cảm giác sử dụng

Một nơi sáng, yên và dễ bắt đầu một việc. Nội dung cá nhân là trọng tâm: điều muốn làm, việc cần làm và suy nghĩ đã viết. Mỗi màn hình có một thao tác chính rõ ràng.

- Phần lớn diện tích là màu trung tính; xanh rừng dành cho hành động chính, trạng thái chọn và tiến độ.
- Dùng khoảng trống, cỡ chữ và đường phân cách để tạo thứ bậc. Không bọc mọi đoạn nội dung trong card.
- Danh sách việc cần quét nhanh; mục tiêu cần thấy kết quả và bước kế tiếp; nhật ký cần không gian viết.
- Số liệu xuất hiện khi giúp quyết định. Trang chính không mở đầu bằng hàng loạt ô thống kê.
- Văn bản ngắn, tiếng Việt tự nhiên: “Thêm công việc”, “Tạo mục tiêu”, “Lưu nhật ký”, “Xem đề xuất”.
- Không dùng lời nhắc gây áp lực như “Bạn đã thất bại” hoặc coi ngày nghỉ là lỗi.

Hướng trắng ấm–xanh rừng và thanh dưới chìm đã được người dùng chốt.

## 2. Hệ thống thị giác

### Logo

- Bản hiện tại: [grow-up-logo-v2.svg](../assets/brand/grow-up-logo-v2.svg), vector nền trong suốt; bản PNG AI cũ đã bị loại khỏi hướng sử dụng.
- Biểu tượng nét chữ u với nhánh phải vươn cao, wordmark “grow up” viết thường; màu phẳng teal/slate.
- Dùng bản ngang cho sidebar và màn hình tài khoản trên nền sáng. Có [symbol riêng](../assets/brand/grow-up-symbol-v2.svg) cho không gian nhỏ; chưa xuất bộ favicon. Wordmark còn dùng font hệ thống, chưa chuyển thành outline.
- Prompt và giới hạn của tài sản nằm trong [ghi chú logo](../assets/brand/README.md).

### Màu sắc

Bộ màu theo kit tham chiếu người dùng; chưa thêm theme tối ở đợt UI common.

| Vai trò | Giá trị | Cách dùng |
|---|---|---|
| Nền chính | `#fafaf7` | Canvas của app |
| Bề mặt phụ | `#f0f1eb` | Vùng nền phụ, skeleton |
| Chữ chính | `#242820` | Tiêu đề và nội dung |
| Chữ phụ | `#62675e` | Ngày, metadata, hướng dẫn ngắn |
| Nhấn/hành động | `#243d28` | Nút chính, focus, mục điều hướng đang chọn |
| Chữ trên nút chính | `#ffffff` | Nhãn nút |

Đường viền dùng màu chữ chính ở độ đậm thấp. Màu ngữ nghĩa cho lỗi/cảnh báo/thành công được tách khỏi màu lĩnh vực và phải kiểm tra tương phản trước khi code. Trạng thái luôn có nhãn hoặc biểu tượng; không chỉ dựa vào màu.

### Chữ

- Be Vietnam Pro cho cả tiêu đề và nội dung; fallback `system-ui, sans-serif`, hỗ trợ đầy đủ dấu tiếng Việt.
- JetBrains Mono chỉ khi cần hiển thị mã; số tiến độ dùng chữ số thẳng hàng của font chính.
- Tiêu đề trang: 24px desktop, 21px mobile, weight 500.
- Tiêu đề nhóm nội dung: 16px; nội dung: 14px; input: 14px desktop, 16px mobile, line-height khoảng 1.5.
- Nhãn/nút: 13px; ngày, metadata và nhãn thanh dưới: 12px.
- Kiểm tra dấu tiếng Việt, chữ đậm và xuống dòng trước khi chốt font triển khai.

### Khoảng cách, bo góc và kích thước

- Thang khoảng cách: 4, 8, 12, 16, 24, 32, 48, 64px.
- Bo góc: control 6px, panel 10px, dialog 14px; badge dùng pill nếu là nhãn ngắn.
- Button tối thiểu cao 44px; input 44px; vùng chạm icon tối thiểu 44 × 44px.
- Viền mảnh, bóng chỉ dành cho lớp nổi như menu và dialog.
- Icon chức năng lấy từ một bộ icon nhất quán; nếu có logo bên thứ ba thì dùng tài sản chính thức, giữ màu gốc.

## 3. Điều hướng chung

### Desktop

Sidebar 208px, gồm tên app, các nhóm điều hướng và tài khoản ở cuối. Thanh trên 52px chứa breadcrumb, thông báo và nút thêm theo ngữ cảnh.

| Nhóm | Mục điều hướng |
|---|---|
| Hằng ngày | Hôm nay, Công việc, Thói quen |
| Hướng đi | Mục tiêu, Danh sách cuộc đời |
| Ghi chép | Kho ý tưởng, Nhật ký, Nhìn lại |
| Cùng nhau | Nhóm |

- “Hôm nay” là trang tổng quan mặc định của module Nhìn lại & tổng quan.
- AI nằm trong chi tiết mục tiêu với nút “Lập kế hoạch với AI”; không cần thêm một mục sidebar thứ mười.
- Nhóm chỉ liệt kê các nhóm sau khi mở mục Nhóm; không kéo dài sidebar bằng mọi nhóm đang tham gia.
- Tài khoản mở menu Hồ sơ, Cài đặt, Đăng xuất.
- Không gian nhóm có breadcrumb tên nhóm và nhãn “Nhóm” rõ ràng; luôn có đường quay lại không gian cá nhân.
- Badge số lượng chỉ dùng cho thông báo chưa đọc hoặc dữ liệu có ý nghĩa, không gắn trên mọi mục.

### Tablet và mobile

- Từ khoảng 1024px dùng sidebar đầy đủ; 768–1023px dùng menu mở sidebar dạng drawer.
- Dưới 768px dùng một cột, padding hai bên 16px; không cho trang tràn ngang.
- Thanh dưới cao 72px + safe area, năm vị trí: Trang chủ, Hôm nay, Thêm việc ở giữa, Mục tiêu và Thói quen; nền trắng nổi cách cạnh 12px, bo 22px, bóng nhẹ; trạng thái chọn có nền xanh đặc và icon trắng. Nút giữa nằm cùng hàng, không viền trắng hoặc nhô cao. Header mobile cao 48px.
- “Ghi nhanh” mở lựa chọn Công việc (dẫn tới form thêm việc thật trong Hôm nay), Ý tưởng và Nhật ký (chưa triển khai). Avatar cạnh chuông mở menu điều hướng; module chưa làm gom trong mục thu gọn “Sắp có”.
- Trang con có nút quay lại, tiêu đề và hành động liên quan; thanh dưới không che nội dung hoặc bàn phím.
- Hộp thoại dài chuyển thành sheet toàn màn hình; khôi phục focus khi đóng.

## 4. Bốn bố cục dùng chung

### A. Màn hình làm việc

Dùng cho Hôm nay, Công việc, Mục tiêu, Thói quen, Kho ý tưởng và Nhóm.

1. Tiêu đề trang và một nút chính.
2. Bộ lọc hoặc chuyển chế độ xem, nếu màn hình cần.
3. Danh sách, lưới hoặc nội dung chính.
4. Thông tin phụ ở cột phải khi có ích; chuyển xuống dưới trên mobile.

Vùng nội dung tối đa khoảng 1200px, căn giữa với lề trái/phải cân nhau. Các khối cùng căn theo một lưới.

### B. Trang chi tiết

Dùng cho mục tiêu và mục trong danh sách cuộc đời: breadcrumb → tên/trạng thái → kết quả → nội dung và việc liên quan. Trên desktop có thể có cột metadata khoảng 280–320px. Các thao tác ít dùng nằm trong menu, không xếp thành hàng nút dài.

### C. Màn hình viết

Dùng cho Nhật ký và Nhìn lại. Nội dung rộng tối đa khoảng 720px; ngày, tiêu đề và nội dung đi theo một cột. Tâm trạng/năng lượng là lựa chọn phụ. Có trạng thái thay đổi chưa lưu, nút “Lưu nhật ký” hoặc “Lưu bản nhìn lại” và cảnh báo khi rời lúc chưa lưu.

### D. Màn hình tài khoản

Form rộng tối đa 380px, logo/tên app và tiêu đề rõ. Dùng nền chung, không cần ảnh trang trí. Đăng ký, đăng nhập, quên mật khẩu và xác thực email cùng một cấu trúc; liên kết chuyển luồng ở vị trí nhất quán. Chỉ hiển thị nút Google khi đăng nhập Google đã được triển khai.

## 5. Hình dung màn hình Hôm nay

```text
Sidebar          | Hôm nay                         Thêm công việc
                 | Ngày hiện tại
Hôm nay          |
Công việc        | 3 việc trọng tâm          | Mục tiêu đang tập trung
Thói quen        | [ ] Công việc đã chọn     | Kết quả và bước tiếp theo
                 | [ ] ...                   |
Mục tiêu         |                           | Thói quen đến lịch
Cuộc đời         | Các việc còn lại hôm nay  | Ghi nhận thực hiện
                 | Danh sách theo lịch       |
Kho ý tưởng      |                           |
Nhật ký          |                           |
Nhìn lại         |                           |
Nhóm             |                           |
                 |                           |
Tài khoản        |                           |
```

Đây là sơ đồ cấu trúc, không phải dữ liệu mẫu để đưa vào tài khoản thật. Người mới thấy lời giải thích ngắn và hành động tạo việc đầu tiên. Không điền số tiến độ, thành tựu hoặc công việc giả.

Trên mobile: việc trọng tâm → các việc hôm nay → thói quen → mục tiêu. Mỗi phần chỉ hiện lượng nội dung vừa đủ và có đường vào danh sách đầy đủ.

## 6. Bộ component common cần dựng

| Nhóm | Component | Quy tắc |
|---|---|---|
| Khung | AppShell, Sidebar, Topbar, MobileNav | Điều hướng thống nhất, có trạng thái đang chọn và skip link |
| Đầu trang | PageHeader, Breadcrumb | Tiêu đề, mô tả tùy chọn, một hành động chính |
| Hành động | Button, IconButton, TextLink | Một kiểu primary, một kiểu secondary; disabled/loading rõ ràng |
| Nhập liệu | Field, Input, Textarea, Select | Có label, mô tả/lỗi; hỗ trợ required và disabled |
| Lựa chọn | Checkbox, Switch, RadioGroup | Switch cho bật/tắt, checkbox cho ghi nhận/chọn nhiều |
| Ngày giờ | DateField, TimeField | Định dạng tiếng Việt; có thể nhập/chọn bằng bàn phím |
| Bộ lọc | SearchField, FilterBar, ViewSwitcher | Tìm trong trang hiện tại; bộ lọc có thể bỏ rõ ràng |
| Danh sách | ListRow, TaskRow, ChecklistRow | Một hàng có vùng bấm rõ; checkbox và menu không kích hoạt mở chi tiết |
| Tóm tắt | Card, GoalSummary, ProgressBar | Card chỉ khi nội dung cần một khối; tiến độ có số và nhãn |
| Trạng thái | Badge, Avatar, AvatarGroup | Badge có chữ; avatar thiếu ảnh dùng chữ cái |
| Lớp nổi | Dialog, Sheet, DropdownMenu, ConfirmDialog | Escape đóng khi an toàn; focus trap và trả focus; cảnh báo dữ liệu chưa lưu |
| Phản hồi | InlineAlert, Toast, EmptyState, Skeleton | Lỗi quan trọng đặt gần nội dung; toast không là nơi duy nhất thông báo lỗi |
| Nội dung | SectionHeader, Divider, WritingForm | Căn lề và khoảng cách nhất quán giữa các module |

Đây là danh mục để dùng lại theo nhu cầu, không yêu cầu tự viết thư viện component từ đầu. Khi chốt stack, ưu tiên component sẵn có đáp ứng accessibility và sửa style theo hệ thống này.

## 7. Áp dụng cho 9 module

| Module | Cách hiển thị chính | Hành động chính |
|---|---|---|
| Danh sách cuộc đời | Lưới nội dung; ảnh khi có kỷ niệm, không ép mọi mục phải có ảnh | Thêm điều muốn làm |
| Mục tiêu | Danh sách mục tiêu với kết quả, hạn và bước tiếp theo; chi tiết có cột mốc | Tạo mục tiêu |
| AI lập kế hoạch | Luồng từng bước: Hoàn cảnh → Lộ trình → Xem và áp dụng | Xem đề xuất / Áp dụng kế hoạch theo bước |
| Công việc | Danh sách mặc định; chuyển ngày/tuần và ma trận khi cần | Thêm công việc |
| Thói quen | Danh sách đến lịch hôm nay; chi tiết có lịch sử theo ngày | Thêm thói quen |
| Nhóm | Danh sách nhóm; vào nhóm xem mục tiêu, việc và thành viên | Tạo nhóm / Tạo mục tiêu theo trang |
| Nhìn lại & tổng quan | Hôm nay là trang mặc định; Nhìn lại có danh sách tuần/tháng và form viết | Tạo bản nhìn lại |
| Kho ý tưởng | Danh sách ghi chú gọn, tìm kiếm và nhãn; mở chi tiết để chuyển thành hành động | Ghi ý tưởng |
| Nhật ký | Dòng thời gian và form viết một cột | Viết nhật ký |

### Những chỗ cần xử lý riêng

- Ma trận Eisenhower: desktop có bốn ô; mobile xếp bốn nhóm với tiêu đề đầy đủ, không thu nhỏ bốn cột đến mức khó đọc. Đổi mức ưu tiên qua menu, không bắt buộc kéo thả.
- AI: dùng bước tiến trình và bản kế hoạch có thể sửa; hiển thị phạm vi dữ liệu dùng để lập kế hoạch. Không mở một cửa sổ chat chung thay cho luồng xem và chốt.
- Nhật ký: luôn có chỉ báo riêng tư bằng biểu tượng khóa và chữ, không có nút chia sẻ vào nhóm.
- Nhóm: tên nhóm và người phụ trách hiện rõ; quyền thao tác bám đúng đặc tả. Không đặt nút sửa/xóa cho người không có quyền.

## 8. Tương tác và trạng thái

- Hover/press nhẹ; linked card nâng tối đa 2px, focus luôn nhìn thấy bằng bàn phím.
- Không tự chạy animation trong màn hình làm việc; không dùng hiệu ứng theo cuộn. Tôn trọng reduced motion.
- Loading giữ cấu trúc nội dung bằng skeleton; thao tác lưu có trạng thái đang xử lý để ngăn gửi lặp.
- Empty state nói rõ chưa có gì và có một hành động bắt đầu.
- Không có kết quả tìm kiếm phải khác chưa từng có dữ liệu; có nút bỏ bộ lọc.
- Khi lỗi tải, giữ phần dữ liệu còn dùng được và có “Thử lại”.
- Khi lỗi biểu mẫu, giữ nội dung đã nhập, chỉ rõ trường lỗi; chỉ báo thành công sau khi lưu thật.
- Xóa có xác nhận và nội dung ảnh hưởng; không dùng toast “Hoàn tác” nếu hệ thống chưa thực sự hỗ trợ phục hồi.
- Nội dung dài được xuống dòng; số liệu và tiêu đề không bị cắt mất ý nghĩa. Menu thao tác có tên truy cập rõ.

## 9. Thứ tự dựng UI common

1. Token màu/chữ/khoảng cách, font tiếng Việt và các control cơ bản.
2. AppShell desktop/mobile, điều hướng và PageHeader.
3. Field/form, menu, dialog/sheet, xác nhận và trạng thái phản hồi.
4. TaskRow, GoalSummary, ProgressBar và WritingForm để kiểm chứng dùng chung.
5. Trang Hôm nay và màn hình Đăng nhập để kiểm tra hai loại layout chính.
6. Mở rộng lần lượt sang các module; chỉ thêm component đặc thù khi màn hình đó cần.

Không dựng đủ màn hình nghiệp vụ ở bước UI common. Giai đoạn này cần một trang trưng bày component phục vụ phát triển và hai màn hình thử bố cục; mọi dữ liệu demo phải được tách khỏi dữ liệu thật. Form preview chưa nối backend phải nói rõ giới hạn, không giả lập lưu/đăng nhập thành công.

## 10. Kiểm tra khi có bản UI chạy được

- Xem tại 1440, 1024, 820, 768 và 390px; không tràn ngang, không bị thanh điều hướng che.
- Đọc được dấu tiếng Việt, tương phản chữ/nút, zoom 200%, điều hướng bàn phím và focus khi mở/đóng dialog.
- Kiểm tra loading, rỗng, lỗi, nội dung dài, nút disabled và reduced motion.
- Chụp và nhìn từng kích thước bằng script của skill; kiểm tra layout và hiệu năng của trang thực tế.
- Các kiểm tra marketing như hero toàn màn hình, section cao một/hai màn hình và hiệu ứng trình diễn không dùng để quyết định bố cục app làm việc. Nếu checker áp quy tắc này vào app, ghi rõ điểm không phù hợp thay vì làm app khó dùng để vượt check.

Hiện chưa có trang chạy được nên chưa có kết quả kiểm tra trình duyệt, font thực tế hoặc hiệu năng.
