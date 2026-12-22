> Báo cáo của đợt UI đầu tiên. Sau thiết kế lại ngày 2026-11-24, xem [báo cáo mới](ui-redesign-verification.md); kết quả và ảnh bên dưới không đại diện bản UI mới.

# Kiểm tra đợt UI common (UI-6)

Task E (`task_e4154a6af865`), chạy ngày 2026-11-23/24 trên macOS, Node 25.2.1, Chrome cài sẵn do script của skill design-taste-frontend điều khiển qua CDP. Bản kiểm tra là **production build** (`npm run build` rồi `npm run start -- -p 3100`, URL local `http://localhost:3100`). Server đã tắt sau khi chạy xong (cổng 3100 trống).

**Mọi viewport là mô phỏng trong Chrome (Emulation.setDeviceMetricsOverride), không phải thiết bị thật.** Chưa thử trên điện thoại/máy tính bảng thật, Safari/Firefox, trình đọc màn hình hay bàn phím ảo của điện thoại.

## Tóm tắt

| Kiểm tra | Kết quả |
|---|---|
| `npm run lint` | PASS — exit 0 |
| `npm run typecheck` | PASS — exit 0 |
| `npm test` (Vitest, 4 file, 18 test) | PASS — exit 0 |
| `npm run build` (10 route tĩnh) | PASS — exit 0 |
| Inspector `--app` × 5 route × 5 viewport | PASS — exit 0 cả 5, 0 FAIL; 4 WARN giải thích bên dưới |
| Link nội bộ (crawl từ `/`) | PASS — 8/8 route tới được, mọi href trả 200 |
| Không tràn ngang | PASS — 1440/1024/820/768/390, zoom 200%, 320px |
| Thanh dưới không che nội dung (390px) | PASS |
| Bàn phím (skip link, menu, dialog, form) | PASS |
| Reduced motion | PASS |
| Font tiếng Việt | PASS |
| Thiết bị thật, trình đọc màn hình, Safari/Firefox | CHƯA CHẠY |

Kiểm tra trình duyệt: `node docs/screenshots/ui-verification/verify.mjs <skill>/scripts/lib/cdp.mjs http://localhost:3100 docs/screenshots/ui-verification/checks` → 10/10 PASS, exit 0. Kết quả in ra lưu tại `docs/screenshots/ui-verification/checks.txt`. Lần chạy đầu: 4 FAIL (2 lỗi thật, 1 regex của chính script, 1 tràn ngang ở 320px); đã sửa rồi chạy lại, xem phần "Lỗi tìm thấy khi kiểm tra".

## Findings của D: xác minh và sửa

Cả 5 finding đều xác minh là đúng khi đọc code; finding 1 còn được tái hiện bằng test (test mới fail khi gỡ bản sửa).

| # | Finding | Xác minh | Sửa |
|---|---|---|---|
| 1 | Sau "Đặt làm việc trọng tâm" focus rơi về `body` | Đúng: hàng có cùng `key` nhưng chuyển sang `<ul>` khác nên remount, Radix không còn trigger để trả focus | `TodayView.toggleFocus` đặt focus vào nút menu mới (`data-task-menu`) sau khi render. Test `giữ focus trên menu khi việc chuyển danh sách`; trình duyệt thật: PASS, ảnh `checks/kbd-today-focus-moved.jpg` |
| 2 | Lỗi giới hạn 3 trọng tâm gắn vào ô "Công việc mới" | Đúng | Lỗi chuyển sang ô "Thêm vào" (`destError`), xoá khi đổi lựa chọn; tên việc giữ nguyên. Test mới kiểm tra `aria-invalid` ở đúng ô |
| 3 | Dòng "Đã thêm…" còn khi đổi sang Rỗng | Đúng | `chooseView` xoá `added`, lỗi tên việc và lỗi ô "Thêm vào". Có test |
| 4 | Thông báo "Biểu mẫu hợp lệ" không mất khi sửa lại | Đúng | `AuthForm`: mọi lần sửa trường đặt `done = false`. Test `drops the valid notice once the user edits again` |
| 5 | Tiêu đề dialog thành rỗng lúc đóng | Đúng trong code (`openId` về null ngay khi đóng) | Tách `dialogOpen` khỏi `openId` nên tiêu đề giữ nguyên tới khi đóng xong. Trong trình duyệt dialog bị gỡ trước lần đọc sau 120ms nên không quan sát được khung hình rỗng |

## Lỗi tìm thấy khi kiểm tra (đã sửa)

1. **Đóng dialog chi tiết việc thì focus về `body`** (`/preview/today`). Dialog không có Radix trigger nên không biết trả focus về đâu. Đã sửa: `TodayView` truyền `finalFocusRef` (prop có sẵn của `Dialog`) trỏ tới nút tên việc đã mở (`data-task-open`). Có test jsdom, và trình duyệt thật cho PASS.
2. **`/preview/auth/reset-password` và `/preview/auth/verify-email` không có link nào dẫn tới** (trang mồ côi, không phải link hỏng). Đã thêm dòng "Màn hình tài khoản khác" vào `/` với link tới Đăng ký, Quên mật khẩu, Đặt lại mật khẩu và Xác minh email.
3. **Tràn ngang 14px ở 320px trên `/preview/today`** (tương đương zoom 400% trên cửa sổ 1280px). Badge "Bản xem thử — dữ liệu không được lưu khi tải lại" có `white-space: nowrap`. Đã sửa `Badge`: bỏ `nowrap`, thêm `max-width: 100%`. Badge ngắn vẫn một dòng vì giữ `flex: none`.
4. **Nút "Đã ghi nhận" xuống 2 dòng** ở 1440 và 390px (thấy khi xem ảnh). Đã sửa: nút trong hàng thói quen dùng `nowrap` và `flex-shrink: 0`, phần chữ của thói quen xuống dòng thay cho nút.

## Đường dẫn giữa các màn hình

Script mở từng trang ở 1440px (sidebar) và 390px (thanh dưới), đọc mọi `a[href]`, đi theo mọi href nội bộ và `fetch` lại để kiểm mã trạng thái. Kết quả: 8 route tới được từ `/`, 27 cặp link khác nhau, không có href trả khác 200 và không có link ngoài. Luồng chính: `/` ↔ gallery / Hôm nay / login (sidebar có "Hôm nay", "Thành phần giao diện", "Màn hình tài khoản"; logo về `/`). Login ↔ register ↔ forgot, reset/verify → login, mọi trang auth có link "Về danh sách bản xem thử". Mục điều hướng chưa có route hiện "Chưa khả dụng", không phải link.

## Inspector (design-taste-frontend, `--app`)

Lệnh, chạy tuần tự, mỗi route một process Chrome:

```
node <skill>/scripts/inspect.mjs http://localhost:3100<route> --app --widths 1440,1024,820,768,390 --out docs/screenshots/ui-verification/<tên>
```

| Route | Exit | Kết quả | Ảnh |
|---|---|---|---|
| `/` | 0 | 0 FAIL, 0 WARN | `docs/screenshots/ui-verification/home/` |
| `/preview/components` | 0 | 0 FAIL, 2 WARN | `docs/screenshots/ui-verification/components/` |
| `/preview/today` | 0 | 0 FAIL, 0 WARN | `docs/screenshots/ui-verification/today/` |
| `/preview/auth/login` | 0 | 0 FAIL, 1 WARN | `docs/screenshots/ui-verification/auth-login/` |
| `/preview/auth/register` | 0 | 0 FAIL, 1 WARN | `docs/screenshots/ui-verification/auth-register/` |

Mỗi thư mục có `desktop-*` (1440), `tablet-1024-*`, `tablet-820-*`, `tablet-768-*`, `mobile-*` (390) và `report.json`. Bản in ra ở `<tên>.txt`. Ảnh hiện tại là lần chạy trên build cuối, sau mọi sửa đổi.

WARN không sửa, vì đó là quy tắc cho trang marketing hoặc dashboard, không áp dụng:

- `hero-void` @1440 (login, register): khoảng trống hai bên là bố cục auth đã chọn (khung ~420px ở giữa, không sidebar, theo `docs/ui-common.md`). Đây không phải hero của landing page; lấp khoảng trống sẽ làm form rối hơn.
- `below-fold` @1440 (gallery): gallery cố ý liệt kê mọi trạng thái của từng control và dài 3,2 màn hình. Quy tắc "mọi khối hiện ở màn hình đầu" dành cho dashboard.
- `panel-void` @1440 (gallery, ô "Trường nhập"): khoảng 62px do ô lưới cùng hàng với ô "Lỗi" cao hơn (ô này có thêm thông báo lỗi và nút Kiểm tra). Chỉ có trong gallery xem thử, không ảnh hưởng màn hình sản phẩm.

Những gì đã xem trên ảnh: chữ tiếng Việt có dấu hiển thị đúng ở mọi ảnh (ệ, ạ, ữ, ổ…). Logo SVG rõ nét. Sidebar ở 1440/1024, drawer + topbar ở 820/768, topbar + thanh dưới ở 390. Bố cục Hôm nay chuyển từ 2 cột (≥1024) sang 1 cột. Form auth không bị nav che. Ở 390px, tên việc dài xuống 2–3 dòng cạnh badge "Trọng tâm"; vẫn đọc được, không tràn.

## Kiểm tra trình duyệt chi tiết (`verify.mjs`)

| Kiểm tra | Cách làm | Kết quả |
|---|---|---|
| Không tràn ngang | Đo `scrollWidth ≤ clientWidth` trên 8 route ở 1440, 1024, 820, 768, 390, 640 (zoom 200%: cửa sổ 1280×800, DPR 2) và 320 | PASS. Ảnh zoom: `checks/zoom200_home.jpg`, `checks/zoom200_preview_today.jpg`, `checks/zoom200_preview_auth_login.jpg` |
| Zoom 200% | Mô phỏng bằng viewport 640×400 CSS px, DPR 2 (tương đương Ctrl + đến 200% trên cửa sổ 1280×800); chưa thử phím zoom thật | PASS: ở 640px app dùng bố cục điện thoại (thanh dưới), chữ và control không bị cắt |
| Thanh dưới không che nội dung | 390×844: cuộn tới cuối `/preview/today` và `/preview/components`, so đáy phần tử cuối trong `<main>` với đỉnh thanh dưới | PASS. Ảnh `checks/mobile-bottom-components.jpg` |
| Skip link | Tab đầu tiên ở `/preview/today` vào "Bỏ qua điều hướng", Enter chuyển focus tới `#main` | PASS |
| Menu việc (D1) | Tab tới "Tùy chọn cho Gọi điện hỏi thăm ba mẹ" (có viền focus), Enter, Enter "Đặt làm việc trọng tâm" → focus ở nút menu của hàng đó trong "Việc trọng tâm" | PASS |
| Dialog chi tiết (D5) | Shift+Tab về nút tên việc, Enter mở dialog (tiêu đề đúng), Escape đóng, focus quay lại nút tên việc | PASS (lần đầu FAIL, đã sửa). Ảnh `checks/kbd-today-dialog.jpg` |
| Form đăng nhập | 390px: thứ tự Tab là logo → email → mật khẩu → Hiện mật khẩu → Đăng nhập → Quên mật khẩu? → Đăng ký → Về danh sách; Enter khi trống thì lỗi gắn vào email, focus ở email, không chuyển trang | PASS. Ảnh `checks/kbd-login-error-390.jpg` |
| Reduced motion | Bật `prefers-reduced-motion: reduce`, mở dialog trên gallery, đếm phần tử có transition/animation > 10ms | PASS (0 phần tử) |
| Font tiếng Việt | Kiểm `document.fonts` có Be Vietnam Pro với dải U+1EA0… đã tải | PASS |

Test tương tác (jsdom) đã có từ A/B/C cộng thêm 4 test mới: focus menu sau khi chuyển danh sách, lỗi giới hạn trọng tâm gắn đúng ô + xoá thông báo khi đổi trạng thái, focus trở lại sau khi đóng dialog, bỏ thông báo hợp lệ khi sửa form.

Văn bản dài và nội dung rỗng: gallery có mẫu nhãn, ô chọn, thông báo và tiến độ với nội dung dài, cùng trạng thái rỗng. Hôm nay có các nút "Rỗng" và "Danh sách dài". Các trạng thái này hiện đúng trong ảnh và test; chưa chụp riêng trạng thái "Danh sách dài" ở từng viewport.

## Chưa chạy / giới hạn

- **Chưa chạy:** thiết bị thật (iOS/Android, iPad), bàn phím ảo của điện thoại che form, Safari và Firefox, VoiceOver/NVDA, phím zoom thật của trình duyệt (chỉ mô phỏng bằng viewport), chế độ tương phản cao.
- **Phạm vi demo:** chưa có auth, backend hay database thật. Form tài khoản chỉ kiểm tra dữ liệu ở client, rồi báo "chưa nối dịch vụ xác thực". Không tạo phiên, không gửi email, không ghi localStorage. Dữ liệu Hôm nay là fixture, mất khi tải lại. **Không có kiểm tra bảo mật hay auth backend nào được thực hiện.**
- Reset-password không có token; verify-email không có nút gửi lại (cố ý để không giả gửi email).
- Trong Hôm nay, thói quen chỉ ghi nhận cho hôm nay; việc trọng tâm đã xong vẫn chiếm 1 trong 3 slot (giới hạn đã ghi ở B).
- Ảnh screenshot (~3,5 MB) nằm trong `docs/screenshots/ui-verification/` làm bằng chứng; có thể xoá khi không cần.

## File đã sửa trong task E

- `src/app/preview/today/TodayView.tsx`, `TodayView.test.tsx`, `Today.module.css`
- `src/components/tasks/TaskRow.tsx` (thêm `data-task-menu`, `data-task-open`)
- `src/components/auth/AuthForm.tsx`, `AuthForm.test.tsx`
- `src/components/ui/Status.module.css` (Badge xuống dòng thay vì tràn)
- `src/app/page.tsx`, `src/app/page.module.css` (link tới các màn hình tài khoản)
- `README.md` (lệnh chạy, cổng production, URL preview, bỏ câu cũ "chưa bắt đầu code")
- Mới: `docs/ui-verification.md`, `docs/screenshots/ui-verification/**` (ảnh, report, `verify.mjs`, `checks.txt`)

Không thêm dependency.
