# Grow Up

Webapp quản lý mục tiêu và phát triển bản thân, hỗ trợ làm cùng bạn bè.

## Tài liệu trước khi triển khai

- [Đặc tả sản phẩm và tính năng](docs/product-spec.md): 9 module, đăng nhập, màn hình, luồng sử dụng và tiêu chí hoàn thành.
- [Dữ liệu và quy tắc nghiệp vụ](docs/data-and-rules.md): quan hệ dữ liệu, quyền truy cập, tiến độ, ngày giờ và hành vi khi xóa.
- [Thứ tự triển khai](docs/implementation-plan.md): các bước xây dựng và kiểm tra trước khi chuyển bước.
- [Định hướng UI common](docs/ui-common.md): màu sắc, chữ, điều hướng, bố cục và component dùng chung cho 9 module.
- [Kế hoạch triển khai UI common](docs/ui-implementation-plan.md): đợt đầu cần dựng gì, thứ tự thực hiện, màn hình preview và điều kiện hoàn thành.

Các chi tiết chưa được người dùng quyết định được ghi là **đề xuất mặc định**. Đợt UI common đã dựng (Next.js App Router, chỉ có màn hình xem thử); kết quả kiểm tra ở [docs/ui-verification.md](docs/ui-verification.md). Tài sản logo và trang xem logo là tài liệu thiết kế.

## Chạy local

Cần Node ≥ 20.9 (đã thử với Node 25.2, npm 11.6).

```bash
npm install          # cài theo package-lock.json
npm run dev          # http://localhost:3000 (dùng -- -p <cổng> để đổi cổng)
npm run build && npm run start -- -p 3100   # bản production: http://localhost:3100
npm run lint         # ESLint (next/core-web-vitals + typescript)
npm run typecheck    # tsc --noEmit
npm run migrate      # tạo/nâng cấp bảng theo db/*.sql cho cơ sở dữ liệu ở biến DATABASE_URL (Vercel tự chạy khi build bản production)
npm test             # Vitest + Testing Library (jsdom), file *.test.tsx trong src/
```

Màn hình (thay cổng nếu chạy khác): http://localhost:3000/ (Trang chủ), `/preview/today` (Hôm nay), `/preview/year` và `/preview/year/[id]` (Năm nay, chi tiết mục tiêu), `/preview/life` (100 điều), `/preview/review` (Nhìn lại tuần), `/preview` (mục lục), `/preview/components` (thành phần giao diện), `/preview/auth/*` (bản dựng màn hình tài khoản).

Dữ liệu nằm trong `src/store`: `model.ts` (kiểu và luật tính), `reducer.ts` (thay đổi), `storage.ts` (kiểm tra dữ liệu đọc vào), `StoreProvider.tsx` (đọc/ghi localStorage `growup:v1`, toast, hoàn tác, sheet). Chưa có đăng nhập hay backend. Lý do thiết kế: [docs/redesign-decisions.md](docs/redesign-decisions.md).

Font: Nunito (nét tròn, có bộ chữ tiếng Việt); đổi tại `src/app/layout.tsx`.

## Component dùng chung

Import từ `@/components/ui` và `@/components/layout`. Token màu/khoảng cách/bo góc là biến CSS trong `src/app/globals.css` (`--color-*`, `--space-1..8`, `--radius-control|panel|frame|pill`, `--control-height`, `--input-height`). Icon: `lucide-react`. Class tiện ích: `visually-hidden`.

| Export | Props chính |
|---|---|
| `Button` | `variant` primary/secondary/ghost/danger, `size` md/sm, `loading` (chặn bấm lặp, `aria-busy`), `loadingLabel`, `fullWidth`, `type` mặc định `button`, `ref` |
| `IconButton` | `label` (bắt buộc, là tên truy cập), `icon`, `variant` mặc định ghost, `size`, `loading` |
| `TextLink` | props của `next/link` |
| `buttonClassName()` | class của Button cho `<Link>` trông như nút |
| `Field` | `label`, `hint`, `error`, `required`, `id`; `children(controlProps)` cho control tự làm |
| `Input` | input gốc + `label`, `hint`, `error` (đặt `aria-invalid`, không xóa giá trị), `required`, `suffix` (ví dụ IconButton hiện/ẩn mật khẩu `size="sm"`), `ref` |
| `Textarea`, `Select` | như Input (Select nhận `<option>` con) |
| `Checkbox` | input gốc + `label`, `hint`, `hideLabel` (chỉ cho screen reader), `strikeWhenChecked` |
| `Badge` | `tone` neutral/accent/success/warning/danger, `icon` |
| `ProgressBar` | `label`, `value`, `max` (100), `valueText` (ví dụ "3/5 việc"), `hideLabel` |
| `EmptyState` | `title`, `description`, `action`, `icon`, `centered`, `headingLevel` |
| `Skeleton` | `lines`, `width`, `height`, `radius`, `label` (đọc "Đang tải…") |
| `InlineAlert` | `tone` info/success/warning/danger, `title`, `children`, `action`, `role` (danger → alert, còn lại → status, `none` cho nội dung tĩnh) |
| `Dialog` | `open`/`onOpenChange` hoặc `trigger`, `title`, `description`, `hideTitle`, `footer`, `size` md/wide, `dismissible` (false: Escape/bấm ngoài không đóng), `finalFocusRef`; trên điện thoại thành sheet dưới |
| `Sheet` | như Dialog + `side` left/right/bottom |
| `DialogClose` | bọc nút đóng: `<DialogClose asChild><Button/></DialogClose>` |
| `DropdownMenu`, `DropdownMenuTrigger` | Radix root/trigger (`asChild`) |
| `DropdownMenuContent` | `align` (end), `side`, `sideOffset` |
| `DropdownMenuItem` | `onSelect`, `icon`, `hint`, `tone` default/danger, `disabled`, `asChild` + `<Link>` để điều hướng |
| `DropdownMenuLabel`, `DropdownMenuSeparator` | — |
| `AppShell` | `breadcrumb` (`{label, href?}[]`), `children` (đặt `PageHeader` + nội dung). Sidebar ≥1024px, menu trong bảng Cá nhân 768–1023px, thanh dưới <768px, skip link, `<main id="main">` |
| `PageHeader` | `title` (h1 duy nhất), `description`, `actions` |
| `Breadcrumb` | `items` |
| `AuthLayout` | `title` (h1), `description`, `notice`, `children` (form), `footer` (liên kết chuyển luồng), `below`; khung ~420px, có logo, không sidebar |
| `Logo` | `variant` full/symbol, `height`, `href` (`null` = không link) |

Giao diện 2026-11-24 đã đổi theo kit tham chiếu: trắng ấm, xanh rừng, chữ nhỏ, thanh dưới năm vị trí với nút thêm nổi ở giữa. Đợt mới thêm Trang chủ và điều hướng theo tinh thần MoMo; chi tiết tại [docs/home-verification.md](docs/home-verification.md). Kiểm tra đợt UI trước: [docs/ui-redesign-verification.md](docs/ui-redesign-verification.md).

Mục điều hướng nằm trong `src/components/layout/nav.ts`; mục chỉ có `href` khi route đã tồn tại, còn lại hiện "Chưa khả dụng".

Home hiện theo ba phần energy → chặng ngắn gắn mục tiêu năm → một checklist. Dấu tích chia sẻ trong phiên giữa các màn hình; chi tiết và giới hạn ở [docs/home-simple-verification.md](docs/home-simple-verification.md). Kế hoạch AI hiện là dữ liệu mẫu, chưa nối nhà cung cấp AI.
