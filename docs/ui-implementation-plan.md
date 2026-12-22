# Grow Up — Kế hoạch triển khai UI common

## 1. Đích của đợt đầu

Dựng một ứng dụng chạy local để xem và dùng thử hệ thống giao diện, gồm khung điều hướng, component chung, trang Hôm nay và các form tài khoản. Chưa nối dữ liệu thật trong đợt này.

Đây là kế hoạch triển khai, chưa phải thông báo đã hoàn thành. Các bước thực hiện tuần tự; chỉ chuyển bước khi đầu ra hiện tại đã kiểm tra được. Phạm vi 9 module vẫn giữ theo [đặc tả](product-spec.md).

## 2. Công nghệ đề xuất

| Phần | Lựa chọn | Lý do |
|---|---|---|
| Ứng dụng | Next.js App Router + TypeScript | Cùng một ứng dụng cho UI, trang tài khoản và xử lý phía server sau này |
| Style | CSS variables + CSS Modules | Một bộ token, style theo component; không cần thêm hệ thống theme |
| Component cơ bản | HTML semantic và control native | Tránh thêm dependency cho những thành phần đơn giản |
| Dialog/menu | Radix primitives, chỉ thêm phần thực sự dùng | Tận dụng xử lý focus và bàn phím, tự style theo UI đã đề xuất |
| Logo | SVG v2 hiện có | Không tạo lại logo hoặc dùng bản PNG đã bị loại |
| Dữ liệu đợt UI | Fixture TypeScript và state cục bộ | Thử trạng thái màn hình, không tạo backend giả |
| Dữ liệu thật ở đợt sau | Đề xuất Supabase Auth + Postgres + Storage | Tập trung tài khoản, dữ liệu và ảnh trong một dịch vụ; chưa tạo tài khoản dịch vụ ở đợt UI |

Lựa chọn kỹ thuật là đề xuất của kế hoạch, chưa phải yêu cầu người dùng đã chốt. Khi bắt đầu cài đặt, kiểm tra phiên bản tương thích và runtime cần thiết, lưu lockfile; không đoán version trong tài liệu này.

Tài liệu chính thức đã đối chiếu: [Next.js App Router](https://nextjs.org/docs/app/getting-started), [Radix Primitives](https://www.radix-ui.com/primitives), [Supabase với Next.js](https://supabase.com/docs/guides/getting-started/quickstarts/nextjs). Không dùng template có sẵn rồi mang theo toàn bộ tính năng không cần.

## 3. Phạm vi phải chạm tới

- Cấu hình ứng dụng: package manifest, lockfile, TypeScript, lint, build và script chạy local.
- Style toàn cục: reset, màu, font, khoảng cách, bo góc, focus và reduced motion theo [UI common](ui-common.md).
- Asset: chép logo/symbol v2 vào thư mục public để ứng dụng phục vụ được; giữ nguồn thiết kế ở `assets/brand`.
- Route/layout: trang giới thiệu preview, trang Hôm nay demo, component gallery và các màn hình tài khoản.
- Component: khung điều hướng, button, form, dialog/menu và các hàng/card dùng trên trang Hôm nay.
- Fixture: dữ liệu mẫu chỉ nhập trong route preview, không đưa vào đường truy cập dữ liệu sản phẩm sau này.
- Kiểm tra: luồng tương tác, bàn phím, responsive, build và tính nhất quán trạng thái.
- Tài liệu: lệnh chạy, URL preview, giới hạn demo và báo cáo kiểm tra.

Chưa có caller, API, test hay dữ liệu người dùng cũ để di chuyển. Không ghi đè tài liệu hoặc xóa tài sản hiện có trong lúc scaffold.

## 4. Bước UI-1 — Khởi tạo và token

### Công việc

- Khởi tạo ứng dụng trong repo hiện tại, giữ nguyên `docs/` và `assets/`.
- Thêm script dev/build/lint/typecheck; cấu hình được lưu trong repo.
- Tạo token đúng bảng màu teal/slate đã đề xuất, thang khoảng cách và họ bo góc.
- Load font có fallback; kiểm tra dấu tiếng Việt và độ đậm thực tế.
- Dùng logo v2 cho khung app, symbol cho không gian nhỏ. Favicon SVG có thể dùng symbol hiện có.
- Trang `/` chỉ dẫn tới preview có thật; không giả định đã có phiên đăng nhập.

### Đầu ra và kiểm tra

- Chạy local và build được; README có lệnh chính xác.
- Không xuất hiện giao diện mặc định của framework, font lỗi hoặc ảnh bị thiếu.
- Chữ/nút chính đạt tương phản, input có nhãn, focus nhìn thấy.

## 5. Bước UI-2 — Control và trạng thái chung

### Công việc

- Dựng Button/IconButton, Field/Input/Textarea/Select và Checkbox.
- Dựng Badge, ProgressBar, EmptyState, Skeleton và InlineAlert.
- Dựng Dialog/Sheet và DropdownMenu khi bắt đầu cần trong khung app.
- Trang `/preview/components` hiển thị default, hover/focus, disabled, loading, lỗi và nội dung dài.
- Nút và control có thao tác thật ở mức demo; tránh đặt nút trang trí không phản hồi.

### Đầu ra và kiểm tra

- Cùng một control dùng cùng kích thước, màu và tên trạng thái trên mọi preview.
- Keyboard mở/đóng menu, Escape đóng dialog khi an toàn, focus được giữ và trả đúng vị trí.
- Loading/disabled ngăn gửi lặp; lỗi form không xóa nội dung đã nhập.

Chưa dựng AvatarGroup, lịch tùy biến, date picker riêng hoặc mọi component trong danh mục nếu màn hình đầu chưa cần. Những phần đó được bổ sung ở module dùng tới.

## 6. Bước UI-3 — AppShell responsive

### Công việc

- Sidebar desktop, Topbar, PageHeader, breadcrumb và menu tài khoản demo.
- Tablet dùng drawer; mobile dùng thanh dưới theo tài liệu UI common.
- “Ghi nhanh” mở các lựa chọn; form demo cập nhật fixture trong phiên nếu được hỗ trợ và phải ghi rõ giới hạn.
- Điều hướng preview chỉ trỏ tới trang đã dựng. Mục module chưa triển khai được đánh dấu chưa khả dụng, không có link chết hoặc route rỗng giả hoàn thành.
- Thông báo demo có trạng thái rỗng; chưa hiển thị số lượng giả.
- Bố cục có lề đều, safe area và vùng cuộn không bị thanh điều hướng che.

### Đầu ra và kiểm tra

- Chuyển giữa trang preview, mở/đóng drawer và ghi nhanh được bằng chuột, chạm, bàn phím.
- Active navigation đúng route, drawer đóng sau khi chọn đường dẫn.
- Không có focus đi vào phần nền phía sau drawer đang mở.

## 7. Bước UI-4 — Trang Hôm nay để kiểm chứng hệ thống

### Công việc

- Route `/preview/today`, đặt nhãn rõ “Bản xem thử — dữ liệu không được lưu khi tải lại”.
- Việc trọng tâm, các việc hôm nay, mục tiêu đang tập trung và thói quen đến lịch.
- TaskRow dùng checkbox/menu tách vùng mở chi tiết; GoalSummary và ProgressBar có nhãn.
- Có thể hoàn thành/mở lại việc, chọn tối đa 3 việc trọng tâm và ghi nhận thói quen trong phiên demo.
- Số liệu phụ thuộc cập nhật cùng state, không giữ phần trăm hoặc tổng số cố định sau thao tác.
- Tạo trạng thái rỗng, lỗi tải, loading và danh sách dài qua control dành riêng cho preview.
- Nếu có form thêm việc demo thì kiểm tra đầu vào tối thiểu và đưa việc mới vào đúng danh sách.

### Đầu ra và kiểm tra

- Một luồng hoàn chỉnh: thêm việc demo → chọn trọng tâm → hoàn thành → mở lại.
- Check giới hạn 3 trọng tâm và đồng bộ số liệu bằng một test nhỏ.
- Không có thông báo “đã lưu” hay đăng nhập thành công trong khi chưa có backend.

## 8. Bước UI-5 — Bộ màn hình tài khoản

### Công việc

- Các route preview: `/preview/auth/login`, `/preview/auth/register`, `/preview/auth/forgot-password`, `/preview/auth/reset-password`, `/preview/auth/verify-email`.
- Dùng chung AuthLayout, Field và Button; thêm hiện/ẩn mật khẩu và liên kết chuyển luồng.
- Kiểm tra email, trường bắt buộc, xác nhận mật khẩu và trạng thái xử lý/lỗi.
- Khi submit hợp lệ, nói rõ form chưa nối dịch vụ xác thực; không tạo phiên, không gửi email giả và không chuyển thẳng vào app như đã xác thực.
- Không lưu/log/gửi mật khẩu từ form preview; reset dữ liệu nhạy cảm khi rời màn hình.
- Chưa hiển thị Google login vì chưa có tích hợp thật.

### Đầu ra và kiểm tra

- Chuyển qua các form được, nhãn/autocomplete/type phù hợp, lỗi gắn đúng trường.
- Bàn phím Enter submit và Tab đi đúng thứ tự; hiển thị mật khẩu không làm mất nội dung.
- Một smoke test cho lỗi email và mật khẩu xác nhận không khớp; không viết test chỉ kiểm tra class CSS.

## 9. Bước UI-6 — Kiểm tra và bàn giao đợt UI

- Chạy lint, typecheck, build và các test tương tác đã thêm.
- Chụp và nhìn UI ở 1440, 1024, 820, 768, 390px bằng script của skill thiết kế, lần lượt từng browser process.
- Kiểm tra dấu tiếng Việt, zoom 200%, reduced motion, bàn phím, văn bản dài và nội dung rỗng.
- Kiểm tra ảnh/logo, không tràn ngang, không che form bởi nav hoặc bàn phím mobile; ghi rõ nếu chỉ mô phỏng viewport, chưa có thiết bị thật.
- Ghi báo cáo tại `docs/ui-verification.md` khi có kết quả thực; phân biệt pass/fail/chưa chạy.
- Checker dành cho landing page nếu báo lỗi hero/section toàn màn hình phải ghi rõ không áp dụng cho app, không đổi app để chiều quy tắc marketing.

**Đợt UI hoàn thành khi:** app chạy được, control hoạt động đúng mức demo, shell responsive, Hôm nay và bộ form tài khoản dùng chung style, kiểm tra đã chạy có kết quả rõ và không có hành vi giả lưu/đăng nhập.

## 10. Cấu trúc dự kiến

```text
src/
  app/
    layout.tsx
    page.tsx
    globals.css
    preview/
      components/page.tsx
      today/page.tsx
      auth/...
  components/
    ui/                # Chỉ primitive thực sự dùng
    layout/            # AppShell và AuthLayout
    tasks/             # TaskRow
    goals/             # GoalSummary
  fixtures/            # Chỉ route preview được import
public/
  brand/               # Logo và symbol SVG v2
docs/
assets/brand/          # Nguồn thiết kế đã có
```

Không tạo sẵn service/repository/store cho từng module. State đặt tại nơi dùng; chỉ đưa lên shared state khi đã có nhu cầu thật. Khi nối dữ liệu thật, tái sử dụng component, không đưa fixture vào route sản phẩm.

## 11. Sau đợt UI

Theo [roadmap tổng thể](implementation-plan.md): tài khoản và quyền riêng tư → mục tiêu/công việc → các module cá nhân còn lại → nhắc việc → AI → nhóm → hoàn thiện sử dụng thật.

Chọn nhà cung cấp AI và lịch tác vụ ở đợt cần tích hợp; không cần khóa API, database cloud hay email production để dựng UI common. Việc chọn hosting không chặn preview local.

## 12. Chưa làm ở đợt này và rủi ro

- Chưa có đăng nhập thật, dữ liệu bền vững, email, AI, phân quyền nhóm hay deploy production.
- Không thêm dark mode, kéo thả, rich-text editor, Storybook, state library hoặc thư viện biểu đồ khi chưa cần.
- Logo v2 được dùng làm tài sản hiện tại, chưa xem như người dùng đã duyệt thương hiệu cuối cùng; wordmark còn phụ thuộc font hệ thống.
- Demo mất thay đổi khi reload; giới hạn phải xuất hiện trong UI. Kiểm tra backend/bảo mật bắt buộc trước khi đổi sang dữ liệu thật.
