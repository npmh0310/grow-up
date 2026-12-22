# Grow Up — Báo cáo thực thi Orca (đợt UI common)

Coordinator: Claude (account Hoàng, `claude-opus-5-5`), terminal handle của chính phiên này. Không mượn handle khác. Không ghi token/credential.

## Thiết lập

- Orca CLI `1.4.259`. Skill `orchestration` đọc bằng `orca skills get orchestration` (+ `references/coordinator-loop.md`).
- Workspace: `7657c03a-b6ad-45ae-a7c0-c8eedf973b68::/Users/nguyenphuocminhhieu/workspace/personal/grow-up` (`--worktree current`).
- Account Claude mặc định trước khi đổi: `804aeef1-3c14-4587-9272-22101b6cac89`. Mỗi lần launch: `orca account select` → `worker-start` → chọn lại `804aeef1…`.
- Model: `--model` của `worker-start` hỗ trợ id provider Claude; dùng id có trong môi trường Claude Code (`claude-opus-5-5`, `claude-sonnet-5-5`, `claude-haiku-5-5`). Model thực tế được xác nhận bằng `launch.effective` trong receipt và argv của process.
- Bằng chứng account: biến `CLAUDE_CONFIG_DIR` của process worker (đọc bằng `ps eww`) trỏ tới thư mục profile của account; receipt Orca không ghi account.

Run: `run_a9c0ed239ecf`

## Task

| Task | ID | Account | Model / effort | Dispatch | Trạng thái |
|---|---|---|---|---|---|
| A — Nền tảng, component, AppShell | `task_eb80c27625f6` | Hoàng (`291105e2…`, xác nhận qua env process 80885) | `claude-opus-5-5` / high (receipt + argv) | `ctx_6fbfd4f7d97d` | xong (`succeeded`) |
| B — Trang Hôm nay | `task_de823144b3cf` | Hoàng (env process 90216) | `claude-sonnet-5-5` / medium (receipt + argv) | `ctx_d8efc12b8fe8` | xong (`succeeded`) |
| C — Màn hình tài khoản | `task_689fbc5674a6` | Hoàng (env process 91043) | `claude-sonnet-5-5` / medium (receipt + argv) | `ctx_c85f775dddd1` | xong (`succeeded`) |
| D — Review ngắn | `task_b0480b36cbb0` | Hà (env process, xem nhật ký) | `claude-haiku-5-5` (receipt + argv, không đặt effort) | `ctx_dde5b5b4fb97` | xong (`succeeded`) |
| E — Tích hợp và kiểm tra | `task_e4154a6af865` | Hoàng (env process 1108) | `claude-opus-5-5` / high (receipt + argv) | `ctx_99a480749f72` | xong (`succeeded`) |

## Nhật ký

- Tạo Run và 5 Task với phụ thuộc A → (B ∥ C) → D → E.
- Launch A: receipt `state=ready`, `launch.effective = claude / claude-opus-5-5 / high`. Đã khôi phục account mặc định `804aeef1…` ngay sau launch.

### Kết quả A (`worker_done`, outcome `succeeded`)

- Next.js 16.4.6 App Router, React 19.3.1, TypeScript ~6.0.3, ESLint 9, Vitest 4.1.12 + Testing Library + jsdom; Radix Dialog/DropdownMenu; lucide-react. `package-lock.json` đã lưu.
- File: cấu hình root, `src/app/{layout,page,globals}`, `src/app/preview/components/*`, `src/components/ui/*`, `src/components/layout/*` (AppShell, Topbar, PageHeader, Breadcrumb, AuthLayout, Logo…), `public/brand/*-v2.svg`, README mục "Component dùng chung".
- Kiểm tra worker báo: lint 0, typecheck 0, test 0 (10/10), build 0; Chrome headless CDP 21/21 PASS (dialog/menu focus, drawer focus trap + nền aria-hidden ở 820px, thanh dưới + không tràn ngang ở 390px); inspector `--app`: `/` 0 FAIL, `/preview/components` 0 FAIL + 2 WARN không áp dụng cho gallery.
- Còn lại theo A: zoom 200%/reduced motion để E; README có câu cũ lỗi thời.

### Quyết định của coordinator sau A

- Font: Host Grotesk trên Google Fonts chỉ có latin/latin-ext, thiếu glyph tiếng Việt (ệ, ạ, ữ rơi về system-ui từng ký tự). Đổi sang Be Vietnam Pro (subset `vietnamese`, weight 400/500/600 đúng các weight CSS đang dùng) trong `src/app/layout.tsx`, biến `--font-sans-face` trong `globals.css`; ghi chú tại README và `docs/ui-common.md`. typecheck 0, build thành công sau khi đổi.
- Launch B và C song song (vùng file tách biệt), Hoàng, `claude-sonnet-5-5` / medium; account mặc định đã khôi phục `804aeef1…`.

### Kết quả C (`worker_done`, outcome `succeeded`)

- File: `src/components/auth/AuthForm.tsx`, `AuthForm.test.tsx`, `src/app/preview/auth/{login,register,forgot-password,reset-password,verify-email}/page.tsx`. Không sửa file dùng chung.
- Worker báo: test/lint/typecheck exit 0 (12 test), 5 route trả 200 trên cổng 3107 (đã tắt). Test: lỗi email gắn trường + giữ giá trị + focus; xác nhận mật khẩu không khớp; hiện/ẩn không mất nội dung; submit hợp lệ chỉ báo "chưa nối dịch vụ" và xoá mật khẩu.
- Luồng link: login↔register, login→forgot, forgot/reset/verify→login, verify→register, mọi trang về `/`. Tab/Enter kiểm bằng test, chưa trên trình duyệt thật.
- Giới hạn: reset-password không có token; verify-email chỉ giải thích, không có nút gửi lại (tránh giả email).

### Kết quả B (`worker_done`, outcome `succeeded`)

- File: `src/app/preview/today/{page,TodayView,TodayView.test}.tsx`, `Today.module.css`, `src/components/tasks/{TaskRow,todayState}`, `src/components/goals/GoalSummary`, `src/fixtures/today.ts`.
- Worker báo: test exit 0 (14 test, gồm 2 test tương tác mới cho giới hạn 3 trọng tâm và số liệu), lint 0, typecheck 0. Chưa chạy build/trình duyệt (để E).
- Giới hạn: thói quen chỉ ghi nhận cho hôm nay; việc trọng tâm đã hoàn thành vẫn chiếm slot.

### Kiểm tra gộp của coordinator sau B + C

B/C kiểm tra riêng lẻ khi chạy song song, nên chạy lại một lượt trên code gộp: `npm run lint` 0, `typecheck` 0, `test` 0, `build` 0 (9 route tĩnh gồm `/preview/today` và 5 route `/preview/auth/*`).

### Launch D

- Chọn account Hà `b1d51265…` → `worker-start --model claude-haiku-5-5` (không đặt effort) → khôi phục mặc định `804aeef1…`.
- Receipt: `state=ready`, dispatch `ctx_dde5b5b4fb97`, `launch.effective = claude / claude-haiku-5-5`. Process 96317 có `CLAUDE_CONFIG_DIR` trỏ profile Hà `b1d51265…`, argv `--model claude-haiku-5-5`.

### Kết quả D (`worker_done`, outcome `succeeded`, account Hà, `claude-haiku-5-5`)

Một lượt review, chỉ đọc tĩnh, không sửa file, không chạy lệnh. 5 findings (chưa xác minh trên trình duyệt; E xác minh trước khi sửa):

1. `src/components/tasks/TaskRow.tsx:33-45` + `src/app/preview/today/TodayView.tsx:121-123, 156-158` — sau "Đặt làm việc trọng tâm", hàng remount sang danh sách khác nên focus rơi về `body`.
2. `TodayView.tsx:66-67, 141` — lỗi giới hạn 3 trọng tâm bị gắn vào ô "Công việc mới" dù tên hợp lệ.
3. `TodayView.tsx:32, 44-50` — dòng "Đã thêm…" còn sót khi chuyển sang trạng thái Rỗng.
4. `src/components/auth/AuthForm.tsx:149-152` — thông báo "biểu mẫu hợp lệ" không reset khi người dùng sửa thành sai.
5. `TodayView.tsx:199` — tiêu đề dialog thành rỗng trong lúc đóng.

D không thấy lỗi mất dữ liệu nhập hay giả đăng nhập/lưu thật.

### Launch E

- Chọn account Hoàng → `worker-start --model claude-opus-5-5 --effort high` → khôi phục mặc định `804aeef1…`. Receipt `state=ready`, dispatch `ctx_99a480749f72`; process 1108 có `CLAUDE_CONFIG_DIR` trỏ profile Hoàng `291105e2…`.
- E xin quyền chạy `rm -rf $OUT/$n` (biến có thể rỗng) khi dọn thư mục ảnh inspect. Coordinator từ chối (`apr_30940a69aeb70668`), yêu cầu viết lại thành `rm -rf -- "${OUT:?}/${n:?}"`; Orca xác nhận lý do đã chuyển tới worker.

### Kết quả E (`worker_done`, outcome `succeeded`)

- Xác minh và sửa đủ 5 finding của D (finding 1 tái hiện bằng test). Kiểm tra trên production build tìm thêm 4 lỗi, đã sửa: focus về `body` khi đóng dialog chi tiết việc; reset-password/verify-email không có link dẫn tới (đã thêm trên `/`); badge tràn ngang 14px ở 320px; nút "Đã ghi nhận" xuống dòng.
- File: `src/app/preview/today/{TodayView.tsx,TodayView.test.tsx,Today.module.css}`, `src/components/tasks/TaskRow.tsx`, `src/components/auth/{AuthForm.tsx,AuthForm.test.tsx}`, `src/components/ui/Status.module.css`, `src/app/{page.tsx,page.module.css}`, `README.md`, `docs/ui-verification.md`, `docs/screenshots/ui-verification/**`. Không thêm dependency.
- Kiểm tra: lint/typecheck/test (18)/build exit 0; inspector `--app` 5 route × 1440/1024/820/768/390 exit 0, 0 FAIL, 4 WARN quy tắc marketing/dashboard (đã giải thích); `verify.mjs` 10/10 PASS (link nội bộ, tràn ngang, zoom 200% mô phỏng, bàn phím, reduced motion, font tiếng Việt). Chi tiết: `docs/ui-verification.md`.

## Tổng kết của coordinator

- Kiểm tra lại sau E (chỉ để chốt, không chạy lại inspector): `npm run lint` 0, `typecheck` 0, `test` 0 (18/18), `build` 0; không còn tiến trình nghe cổng 3000/3100/3107/3108. Đã xem ảnh `today/desktop-fold.jpg`, `today/mobile-page-01.jpg`, `auth-login/mobile-fold.jpg`: dấu tiếng Việt đúng, thanh dưới không che nội dung, form auth có nhãn "Bản xem thử — chưa nối dịch vụ xác thực".
- Model đã dùng (theo receipt + argv): `claude-opus-5-5` (A, E, coordinator), `claude-sonnet-5-5` (B, C), `claude-haiku-5-5` (D).
- Account: Hoàng cho coordinator, A, B, C, E; Hà chỉ cho D (một lượt, không hết hạn mức). Account mặc định `804aeef1…` được khôi phục sau mỗi lần launch.
- Không commit/push/deploy, không dịch vụ trả phí, không backend/đăng nhập/email giả.

### Blocker / chưa làm

- Không có blocker mở.
- Chưa chạy: thiết bị thật, Safari/Firefox, trình đọc màn hình, phím zoom thật (chỉ mô phỏng viewport).
- Preview chưa nối auth/database thật; chưa kiểm tra bảo mật/auth backend.
- Font đổi từ Host Grotesk (đề xuất) sang Be Vietnam Pro vì thiếu glyph tiếng Việt — cần người dùng xác nhận.
- Giới hạn demo: thói quen chỉ ghi nhận hôm nay; việc trọng tâm đã xong vẫn chiếm slot; reset-password không token; verify-email không có nút gửi lại.
