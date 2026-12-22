# Coordinator brief — triển khai ngay đợt UI common Grow Up

Bạn là coordinator Orca được giao thực thi, không chỉ lập plan. Workspace duy nhất được sửa là `/Users/nguyenphuocminhhieu/workspace/personal/grow-up`. Đã được đăng ký dạng folder, repo ID `7657c03a-b6ad-45ae-a7c0-c8eedf973b68`. Không dùng thư mục home làm workspace triển khai.

## Yêu cầu người dùng

- Triển khai đợt UI common đã mô tả trong `docs/ui-implementation-plan.md`.
- Dùng Orca chia task, dùng nhiều model phù hợp và hai account Claude Hoàng/Hà.
- Cập nhật cuối: ưu tiên toàn bộ phần triển khai cho Hoàng, Hà gần hết token nên chỉ review rất ngắn cuối đợt. Không giao vòng sửa lỗi cho Hà.
- Không dừng ở tài liệu hoặc đề xuất. Triển khai, kiểm tra và báo kết quả thực.

## Hướng dẫn bắt buộc

1. Đọc skill orchestration từ Orca bằng `orca skills get orchestration`, ponytail và design-taste-frontend tại các đường dẫn đã có trong môi trường. Dùng đúng hướng dẫn của executable đang chạy.
2. Đọc `docs/orca-dispatch-plan.md` cho spec A/B/C/D/E, `docs/ui-implementation-plan.md`, `docs/ui-common.md`; đọc thêm đặc tả khi cần. Giữ thay đổi tối thiểu, dùng component chung và kiểm tra có ý nghĩa.
3. Tạo Run/Task trong phiên của chính bạn. Phiên Codex gửi brief thiếu `ORCA_TERMINAL_HANDLE`, vì vậy không được mượn handle của agent khác. Bạn được khởi chạy trong Orca để có identity điều phối đúng.
4. Account Hoàng ID `291105e2-6e65-44ea-bc04-b3b33c1a70db`; account Hà ID `b1d51265-b21f-4b29-94da-525e2bae8c52`. Ghi lại account mặc định trước khi thay, chọn account và launch tuần tự, rồi khôi phục account mặc định. Đảm bảo receipt chứng minh account/placement thực tế; không suy đoán từ tên terminal.
5. Người dùng muốn nhiều model. Kiểm tra model/agent selector thực sự khả dụng và tuân thủ skill chọn model; không đoán model ID. Dùng cấu hình mạnh cho nền tảng/tích hợp và nhẹ cho màn hình đơn giản/review nếu được hỗ trợ. Ghi lại model thực tế trong báo cáo, không khẳng định đã dùng nhiều model khi không có bằng chứng.
6. A trước; B và C có thể song song khi tệp không chồng nhau; D review một lượt bằng Hà sau B/C, tối đa 5 findings, không đọc toàn bộ repo nếu không cần; E do Hoàng sửa và kiểm tra. Nếu quota Hà chặn thì ghi rõ và để Hoàng kiểm tra, không lặp lại launch mù.
7. Dùng cơ chế mail/wake của Orca; không polling. B/C không sửa primitive hoặc lockfile của A. Coordinator giải quyết thiếu component. Không dùng subagent khác thay cho Orca.
8. Không tạo backend giả, đăng nhập giả, email giả hoặc dữ liệu demo lẫn dữ liệu thật. Không deploy/push hoặc mở dịch vụ trả phí. Không sửa file ngoài workspace này.

## Đầu ra cần có

- Next.js + TypeScript, CSS token/CSS Modules, component cần dùng, AppShell responsive, gallery, Hôm nay có tương tác demo và bộ form tài khoản preview.
- Logo SVG v2 hiện có; nền sáng teal/slate; nội dung tiếng Việt.
- README có lệnh dev/build/check và URL thật.
- `docs/ui-verification.md` ghi kết quả lint/typecheck/build, test tương tác, kiểm tra màn hình bằng script của skill, cùng phần chưa chạy hoặc lỗi chưa xử lý.
- `docs/orca-execution-report.md` ghi Task/worker/account/model đã chạy, kết quả, file, kiểm tra và blocker. Không ghi token/credential.
- Báo người dùng bằng tiếng Việt khi hoàn thành, nêu rõ preview chưa nối auth/database thật.

Nếu có blocker cần thông tin, sử dụng kênh coordinator/Orca phù hợp và tiếp tục các phần độc lập. Khi worker kết thúc, xử lý các bước tiếp theo cho đến khi đợt UI đạt tiêu chí, không dừng sau A.
