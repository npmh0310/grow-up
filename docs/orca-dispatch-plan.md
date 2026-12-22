# Grow Up — Phân công triển khai qua Orca

## Trạng thái thực tế

- Người dùng yêu cầu dùng hai account Claude Hoàng và Hà, chia task và sử dụng nhiều model.
- Đã đọc skill orchestration và hướng dẫn từ CLI Orca đang cài.
- Đã tìm thấy account Hoàng và Hà trong danh sách account; chưa chọn hoặc đổi account mặc định.
- Đã đăng ký workspace và launch coordinator Claude sau khi chọn account Hoàng. Receipt: `term_d04961f8-6165-4278-bd2e-9f9cf95b9890`, operation `1795451042612-e81c2099eb38443aaaac2515cbf5e585`, prompt `handed-to-terminal`.
- Đã khôi phục account mặc định trước đó sau khi launch. Chưa có bằng chứng các worker con hoặc kiểm tra ứng dụng đã hoàn thành; coordinator tiếp nhận trách nhiệm thực thi và báo cáo.
- Kết nối Orca đã hoạt động lại. Grow Up đã được đăng ký dạng folder với repo ID `7657c03a-b6ad-45ae-a7c0-c8eedf973b68`.
- Phiên Codex hiện tại thiếu `ORCA_TERMINAL_HANDLE`, nên không tạo Run trực tiếp được. Khởi chạy coordinator Claude Hoàng trong đúng workspace để tự điều phối qua Orca; không mượn handle của phiên khác.
- Phải kiểm tra model ID thực tế trước khi khởi chạy; không ghi nhận đã dùng nhiều model khi chưa có launch receipt.
- Cập nhật theo yêu cầu cuối: Hoàng làm toàn bộ triển khai; Hà chỉ một lượt review ngắn, không giao thêm vòng sửa cho Hà.

## Phạm vi triển khai

Thực hiện đợt UI common trong [kế hoạch UI](ui-implementation-plan.md), không tự mở rộng thành cả 9 module backend. Workspace đích chính xác: `/Users/nguyenphuocminhhieu/workspace/personal/grow-up`.

Lưu ý: `orca worktree current` hiện trả workspace thư mục home, không phải Grow Up. Trước khi dispatch, đăng ký Grow Up dạng folder nếu chưa có, rồi dùng selector chính xác của Grow Up; không dispatch với `current` khi còn trỏ sai.

## Phân công và phụ thuộc

| Task | Account | Phạm vi | Phụ thuộc |
|---|---|---|---|
| A — Nền tảng, component và AppShell | Claude Hoàng | Scaffold, token, primitive, điều hướng responsive, component gallery | Không |
| B — Trang Hôm nay | Claude Hoàng | Fixture, TaskRow, GoalSummary và tương tác Hôm nay | A |
| C — Bộ màn hình tài khoản | Claude Hoàng | AuthLayout, các form tài khoản preview và validation | A |
| D — Review ngắn | Claude Hà | Chỉ đọc diff và báo lỗi quan trọng; giới hạn ngữ cảnh | B và C |
| E — Tích hợp và sửa lỗi | Claude Hoàng | Sửa findings, kiểm tra, báo cáo và lệnh chạy | D |

B và C có thể chạy đồng thời vì sở hữu các vùng tệp khác nhau. Không sửa primitive chung trong hai task này; gửi đề nghị sửa qua coordinator. D chỉ chạy sau khi cả hai đã báo hoàn thành; E do Hoàng thực hiện. Không commit/push/deploy hoặc tạo dịch vụ trả phí trong đợt này.

### Model

Mục đích phân tầng: model mạnh cho A/tích hợp; model nhẹ hơn cho B/C và lượt review ngắn D. Tên model/launch selector chưa được kiểm chứng nên chưa chốt. Tuân thủ hướng dẫn Orca về chọn model; xác nhận model cụ thể nếu CLI/skill yêu cầu, không giả định tên model hỗ trợ.

## Spec A — Nền tảng, component và AppShell

Đọc `docs/ui-common.md`, `docs/ui-implementation-plan.md`, `docs/product-spec.md` và skill design-taste-frontend/ponytail trước khi sửa. Dựng UI-1 đến UI-3: Next.js App Router + TypeScript, CSS variables/CSS Modules, Radix chỉ khi cần cho dialog/menu. Giữ nguyên tài liệu và asset hiện có. Repo chưa có package manifest; chỉ worker này được cài dependency và sửa lockfile ở giai đoạn song song.

Được sửa cấu hình root, `src/app/layout.tsx`, `src/app/page.tsx`, style toàn cục, `src/components/ui`, `src/components/layout`, `src/app/preview/components`, `public/brand` và README phần chạy local. Dùng SVG v2, không dùng PNG logo cũ. Hoàn thành shell responsive và component gallery, để trang Hôm nay và auth cho task sau. Không tạo route rỗng để giả hoàn thành module chưa xây.

Bằng chứng: lệnh dev/build/lint/typecheck thực tế; danh sách export/props của primitive để B/C dùng; cách chạy và URL preview; kết quả kiểm tra focus/dialog/mobile; lỗi còn lại. Exit code khác 0 của kiểm tra bắt buộc là chưa đạt, không được báo pass.

## Spec B — Trang Hôm nay

Sau A, đọc interface primitive và shell đã có, `docs/ui-common.md` và UI-4 trong `docs/ui-implementation-plan.md`. Chỉ sửa `src/app/preview/today`, `src/components/tasks`, `src/components/goals`, `src/fixtures/today*` và test liên quan. Dùng lại component; không đổi package/lockfile/layout/primitive chung. Thiếu primitive thì gửi coordinator, không tự tạo bản sao.

Dựng trang Hôm nay có việc trọng tâm tối đa 3, danh sách việc, mục tiêu, thói quen đến lịch và nhãn rõ dữ liệu demo mất sau reload. Hỗ trợ hoàn thành/mở lại, chọn trọng tâm, ghi nhận thói quen và số liệu đồng bộ; thêm việc nếu có form phải phản hồi đúng danh sách. Các trạng thái rỗng/loading/lỗi/dài phải xem được. Không dùng localStorage hoặc backend giả.

Bằng chứng: một test tương tác có ý nghĩa cho giới hạn 3 việc và cập nhật số liệu; lint/typecheck phần liên quan; URL và các luồng có thể thử. Báo `worker_done` bằng cơ chế Orca.

## Spec C — Bộ màn hình tài khoản

Sau A, đọc component và UI-5 trong `docs/ui-implementation-plan.md`. Chỉ sửa `src/app/preview/auth`, `src/components/auth` và test liên quan. Nếu cần sửa AuthLayout trong vùng layout dùng chung, đề nghị coordinator trước để giữ quyền sở hữu tệp rõ ràng. Không sửa package/lockfile/fixture/layout app hoặc primitive chung.

Dựng login/register/forgot-password/reset-password/verify-email với một bố cục auth, validation và liên kết đúng. Có label, autocomplete và hiện/ẩn mật khẩu. Đây là preview: không lưu/log/gửi mật khẩu, không giả gửi email/đăng nhập thành công, không tạo phiên. Nội dung đã nhập không mất khi báo lỗi. Không có Google login khi chưa tích hợp.

Bằng chứng: luồng chuyển form, test lỗi email/xác nhận mật khẩu, bàn phím và kết quả lint/typecheck. Báo những file dùng chung cần thay đổi, không tự ghi đè task khác.

## Spec D — Review ngắn, account Hà

Chỉ đọc và báo findings, không sửa file, không chạy lại bộ kiểm tra lớn. Giới hạn prompt/ngữ cảnh vào diff và kết quả của Hoàng, tránh đọc toàn bộ tài liệu. Tập trung lỗi chức năng, mất dữ liệu nhập, bàn phím/dialog và sự nhầm lẫn demo/auth thật. Trả tối đa 5 findings có vị trí file, tác động và cách tái hiện; nếu không có thì nói rõ. Một lượt duy nhất; nếu hết hạn mức thì báo blocker, không thử lại liên tục.

## Spec E — Tích hợp và kiểm tra, account Hoàng

Chỉ chạy sau khi B và C đã kết thúc. Đọc báo cáo A/B/C, kiểm tra khác biệt hoặc khoảng trống trước khi lặp lại kiểm tra. Được sửa các phần cần tích hợp, cấu hình test và `docs/ui-verification.md`; không xây backend hoặc module mới.

Hoàn thiện đường dẫn giữa gallery, Hôm nay và auth, bảo đảm không có link chết. Chạy lint/typecheck/build và test tương tác. Dùng script skill thiết kế chụp/kiểm tra tuần tự tại 1440/1024/820/768/390; nhìn ảnh, kiểm tra tiếng Việt, bàn phím, zoom, reduced motion và vùng cuộn. Lưu báo cáo thực tế, phân biệt pass/fail/chưa chạy và viewport mô phỏng/thiết bị thật. Lỗi checker dành riêng cho marketing phải giải thích thay vì ép layout app theo landing page.

Bằng chứng: kết quả command, screenshot, URL chạy local, phạm vi demo và các hạn chế. Chỉ báo hoàn thành khi mọi lỗi bắt buộc đã sửa hoặc có blocker được nêu rõ. Không khẳng định đã kiểm tra auth/bảo mật backend khi chưa tích hợp backend.

## Quy trình coordinator sau khi có quyền kết nối

1. Kiểm tra workspace Grow Up, account và model/agent selector thực tế.
2. Ghi lại account mặc định; chọn account cho từng launch theo khả năng CLI, khôi phục mặc định sau launch. Chọn/launch phải tuần tự vì account selection áp dụng chung cho các launch mới trên host.
3. Tạo Run và Task có phụ thuộc đúng bảng; A trước, B/C sau, D cuối.
4. Dùng launch receipt xác nhận placement/account/model; không coi terminal tồn tại là task đã thành công.
5. Theo cơ chế wake/mail của Orca, không polling hoặc gửi prompt qua terminal worker.
6. Khi worker hỏi, trả lời trong phạm vi đã được người dùng cho phép. Khi báo lỗi, xử lý qua send/recovery theo guide; không launch lại mù.
7. Báo cáo kết quả theo từng task, kèm bằng chứng và phần chưa kiểm tra.
