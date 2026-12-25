# Chốt sau tranh luận hieu · vu · hoang (23/12/2026)

Vòng lặp: Cuộc đời → Mục tiêu → Chặng → Việc/Thói quen → Nhìn lại.

| Điểm | Chốt | Phiếu |
|---|---|---|
| Lưu dữ liệu | localStorage `growup:v1`, có kiểm tra khi đọc, xuất/nhập file, có mẫu + "Bắt đầu trống" | cả ba |
| Trang chủ | Một thẻ cam "Bước kế", nút Xong / Để mai; ~~không lặp danh sách việc~~ (đổi 23/12, xem cuối trang) | cả ba |
| Header | 56px ở mọi màn, bỏ khối teal; mascot dùng cho chào, rỗng, hoàn thành | cả ba |
| Thanh dưới | Sát đáy, có nhãn chữ, icon khác nhau; giữ nút + có mèo | hoang nêu, hai bên đồng ý |
| Thói quen | Chạm để tích, có Hoàn tác; hiện cả ở Trang chủ vì là thao tác nhiều nhất | hoang, hieu |
| Mục tiêu trên Trang chủ | Danh sách dọc tối đa 3 dòng (không cuộn ngang) | vu, hoang |
| Dải 7 ngày ở Hôm nay | Chọn được ngày; ngày tương lai chỉ xem kế hoạch | hieu, vu |
| Chi tiết mục tiêu | Trang riêng `/preview/year/[id]`; Năm nay chỉ là danh sách gọn | cả ba |
| Số đo | Giá trị hiện tại = bản ghi mới nhất, thay logic riêng chạy/đọc | vu, hoang |
| Cuộc đời | Danh sách, không lưới (tên tiếng Việt dài) | vu, hoang |
| Nhìn lại | Theo tuần, trang riêng, mở từ Trang chủ/menu; không nhật ký tâm trạng | vu, hoang |
| Chưa làm | Nhóm, AI, đăng nhập thật, Eisenhower, việc lặp, kho ý tưởng, điểm/xu | cả ba |

Bản đầy đủ của từng bên: `.ai-tmp/debate/` (không track).

## Sửa theo góp ý (23/12/2026)

- Header teal cũ được giữ lại trên mọi màn, thay cho thanh 56px phẳng (bác dòng "header 56px, không khối teal" ở trên).
- Bỏ dòng kẻ hai đầu kiểu "Còn 4 việc hôm nay": số việc nằm cạnh tiêu đề "Hôm nay" dưới dạng liên kết nhỏ.
- Danh sách không khung, không đường kẻ. Trang chủ chỉ còn một thẻ là Bước kế.
- Thanh dưới trở lại dạng viên nổi chỉ có icon như bản cũ.
- Câu nói mỗi ngày: bỏ gọi Wikiquote (trước chỉ để đối chiếu 9 câu có sẵn), dùng 30 câu tuyển chọn, 2 nước ngoài rồi 1 Việt.

## Trang chủ kiểu B (23/12/2026)

- Người dùng chọn kiểu B: thẻ Bước kế gối lên header, mèo đứng trên thẻ, "Xong" là nút tròn lớn.
- Tiến độ trên thẻ theo từng việc nhỏ của chặng, xong hay chưa; không vẽ phần trăm của một việc.
- Trang chủ hiện việc hôm nay để tick tại chỗ, thay cho luật "không lặp danh sách việc".
- Thêm biểu đồ "Tuần này"; link nhìn lại tuần chuyển vào đó.

## Thuật ngữ và form Thêm (23/12/2026)

- Chốt bộ từ ở PRODUCT.md, mục Thuật ngữ. "Bước kế" đổi thành "Việc tiếp theo".
- Bỏ ba tab Việc / Thói quen / Mục tiêu. Một form, có dòng "Lặp lại"; lặp thì lưu thành thói quen. Mục tiêu tạo ở Năm nay.
- Sao chỉ cho việc trọng tâm; mục tiêu ưu tiên dùng cờ.

## Ba danh sách (23/12/2026, thay phần trên khi khác nhau)

- Khung của cả app là 100 điều → Năm nay → Hôm nay, nối bằng "Đưa vào" và "Xong". Chi tiết ở PRODUCT.md.
- Ẩn Chặng: là tầng thứ tư, không có trong ý tưởng của người dùng. Trọng tâm và Ưu tiên gộp thành "Quan trọng", cùng dùng sao.
- Sau đó người dùng chốt: ba danh sách tách riêng, bỏ mọi liên kết ("mắc công"), Trang chủ chỉ nhắc. Ẩn bằng cờ `SHOW_LINKS`, dữ liệu nối cũ giữ nguyên.

## Trang chủ phương án B (23/12/2026)

- Người dùng đưa ảnh mẫu, chọn B: header xanh có dải ngày, một thẻ nhắc, danh sách hôm nay kiểu dòng thời gian không thẻ. Thay thẻ cam "Việc tiếp theo" (kiểu B cũ).
- Biểu đồ tuần chuyển sang Nhìn lại tuần.
- Sau đó: bỏ 100 điều khỏi Trang chủ, tách Thói quen và Việc hôm nay thành hai danh sách.
- Font đổi sang Nunito. Lời nhắc thu thành một dòng, tắt được theo tuần. Toast lên trên, kiểu thông báo iPhone.

## Header tranh, bộ icon riêng (24/12/2026)

- Codex vẽ 16 icon (`public/icons`) và tranh header (`public/brand/home-scene.webp`). Dữ liệu vẫn lưu emoji, `ItemIcon` đổi sang hình.
- Bỏ khối nhắc: ghi số đo nằm ngay tại mục tiêu, nhìn lại tuần nằm trong dải ngày.
- Cùng ngày: bỏ tranh và icon 3D vì "nhìn AI quá". Chọn mẫu B (mảng màu phẳng) với hàng thói quen và mép cong của mẫu C; icon nét mảnh, chữ nhỏ lại.
- Header Trang chủ có vân gỗ (vòng tuổi cây) toả ra từ avatar, nền màu loang (bản có hạt là hiểu nhầm, đã bỏ). Sao quan trọng gắn vào góc vòng tick. Hoàn tác trên toast là icon.
- Cùng ngày: header một tông xanh có sóng nhẹ (bỏ vân gỗ và cam/chàm vì đục). Mọi màn dùng chung header, hàng và thanh của Trang chủ; bỏ mèo trên header. Nút sao cuối hàng ở Hôm nay bỏ, đánh dấu quan trọng trong chi tiết việc. Thêm dark mode màu nhẹ.
- Cùng ngày: nền header đổi sang tranh mầm cây và lá phẳng (Codex vẽ, bỏ sóng). Lỗi chỉ báo bằng toast, không còn chữ dưới ô. Form thêm việc có dải 7 ngày mở được thành lịch tháng. Ô thêm của 100 điều chuyển lên đầu trang. "Đã xong" ở Hôm nay mở sẵn, trông như các mục khác.
- Cùng ngày: thay tranh lá bằng núi có cờ đích và đường chấm qua từng chặng, vì lá không nói gì về mục tiêu.
- Cùng ngày: menu sau avatar đổi từ ngăn kéo bên phải sang bảng "Cá nhân" kéo từ dưới lên, hàng gom nhóm như màn Cài đặt; bỏ các link đã có ở thanh dưới (tablet vẫn giữ vì không có thanh dưới). Mọi bảng trên điện thoại có thanh nắm, kéo xuống để đóng.
- 2026-12-24: thêm Tổng kết năm (`/preview/recap`), dạng tấm chạm qua, tấm cuối là ảnh lưu/chia sẻ chỉ có số liệu. Vào từ bảng Cá nhân; Năm nay chỉ mời vào tháng 12 và tháng 1. Không làm nhắc việc vì đã có app nhắc riêng. Thêm manifest và icon nền đặc để cài lên điện thoại.
- Cùng ngày: đồng bộ bằng mã chung (`/api/sync`, bảng `sync_state` trong Neon, chỉ lưu bản băm của mã). Mỗi máy vẫn chạy từ dữ liệu trên máy; khi hai máy cùng sửa thì gộp theo từng mục, cùng một ô thì máy đang gộp thắng, sửa thắng xoá. Không làm QR vì quét sẽ mở trình duyệt, không mở app ở màn hình chính, mà hai nơi đó lưu dữ liệu riêng.
- Cùng ngày: mở được khi mất mạng nhờ `public/sw.js` tự viết. Trang lấy từ mạng trước, quá 4 giây hoặc mất mạng thì dùng bản lưu; mỗi commit có kho lưu riêng nên không kẹt bản cũ. Chỉ chạy ở bản build, dev thì tự gỡ.
- 2026-12-24: ảnh kỷ niệm, mỗi điều một ảnh. Thu nhỏ trên máy (cạnh dài 1280, tối đa 600 KB), giữ trong IndexedDB, có mã đồng bộ thì gửi lên bảng `sync_photo` trong Neon vì kho S3 trong cấu hình không dùng được. Ảnh đã bỏ được giữ 7 ngày trên server. Mục "Đã làm" là album.
- 2026-12-24: số bước từ iPhone qua Phím tắt gọi `/api/health/send` bằng mã riêng chỉ ghi. Mỗi ngày giữ số lớn nhất, `healthAt` nhớ phần đã dùng nên bỏ tick tay không bị tick lại. Phím tắt không tách được chạy với đi bộ nên km là số gộp, mặc định tắt.
- Cùng ngày: lịch thói quen cả năm là 12 hàng tháng, mỗi ngày một ô, nằm chung chỗ với lịch 5 tuần.
- 2026-12-24: gợi ý việc đầu tiên khi tạo mục tiêu (`/api/suggest`, Claude Opus 5.6, effort low, chỉ gửi tên và lý do). Nút ẩn khi máy chủ chưa có `ANTHROPIC_API_KEY` hoặc máy chưa đồng bộ. Trần 10 lượt mỗi mã, 30 lượt cả app mỗi ngày.
- 2026-12-24: làm mục tiêu cùng bạn bè, người dùng chọn mẫu A (danh sách thanh tiến độ). Mời bằng liên kết `#moi=<mã>` hoặc mã, không tài khoản, tối đa 12 người. Bạn bè chỉ thấy tên và tiến độ. Mỗi người chỉ sửa được dòng của mình. API: 300 lượt mỗi phút, 30 lượt tạo mới mỗi giờ cho một địa chỉ mạng.
- 2026-12-24: người dùng chọn layout A cho Hôm nay, áp cho mọi màn: một danh sách Việc (`DayTasks`, quan trọng trước, đã xong gạch ngang ở cuối), dấu tick luôn ở bên phải, "Thêm" cạnh tiêu đề. Bỏ mèo chúc mừng và mục "Đã xong" riêng.
- 2026-12-24: thêm "Một dòng mỗi ngày" và "Bản đồ đời mình". Bản đồ chọn kiểu A (mỗi ô một tuần, cả đời trên một màn), chạm một hàng thì mở năm đó. Ngày đã làm của 100 điều sửa được để đặt đúng chỗ trên bản đồ.
- 2026-12-24: thêm Thư gửi tương lai, nhắc bật đồng bộ một lần, toast báo bản mới. Ẩn "Các màn hình xem thử" khỏi menu (cờ `SHOW_PREVIEW`).
- 2026-12-24: màn chờ dùng chung `Runner`, phủ cả màn hình, không chữ: cảnh núi của header, Ginger chạy về phía lá cờ (Codex vẽ 8 khung cùng kiểu mascot, `ginger-run.webp`). Bản đầu mèo có viền kiểu tranh dán bị chê chưa đẹp, chưa đúng vibe. Thay cả thanh xám lúc mở dữ liệu.
- 2026-12-24: icon ngoài màn hình chính (và trong toast): Ginger to, nền xanh ngọc có đồi như header, lá sáng hơn; thay nền kem nhạt mèo nhỏ. Ghi đè đúng tên file cũ.
- 2026-12-24: vùng an toàn: iPhone mở từ icon dùng `black-translucent`, header tràn sau Dynamic Island; `body::after` giữ dải xanh sau đồng hồ khi cuộn. Bảng trượt dừng dưới dải đó, xoay ngang chừa hai bên. Android: thanh trạng thái và màn mở app màu xanh.
- 2026-12-25: màn chờ chỉ hiện khi mở hoặc tải lại app. Bỏ `loading.tsx`; các tab tải trước trọn trang (`prefetch`) và giữ 1 giờ (`staleTimes`), vì dữ liệu nằm trong store chứ không ở máy chủ.
- 2026-12-25: thanh tab hạ thấp: iPhone cách mép 22px (trước 46px), Android 8px trên hàng nút hệ thống. Biến `--mobile-nav-bottom`.
- 2026-12-25: màn đăng nhập: Ginger bước lên bậc thang, lựa chọn nằm trong drawer dưới. Google là tuỳ chọn, chỉ mời người mới một lần, ẩn hết khi thiếu khoá. Tài khoản chỉ giữ mã đồng bộ (mã hoá bằng `ACCOUNT_SECRET`), nên mã cũ vẫn dùng được và không có phiên đăng nhập trên máy chủ.
- 2026-12-25: thêm trang `/privacy` (Google đòi để Publish) và nút xoá tài khoản/dữ liệu máy chủ trong Cá nhân. Đổi dữ liệu lưu, chia sẻ hay xoá thì phải sửa trang này theo. Máy khác gặp 404 với mã cũ thì tự ngừng đồng bộ, giữ dữ liệu.
- 2026-12-25: trang `/admin` (shadcn + Tailwind, chỉ nạp ở trang này, dùng token của app). Vào bằng Google, chỉ nhận email trong biến `ADMIN_EMAIL`; chưa đặt biến thì trang trả 404. Chỉ hiện góp ý và số liệu, không hiện nội dung người dùng ghi. Service worker không giữ trang này.
- 2026-12-25: mọi danh sách ở Hôm nay, Năm nay, 100 điều có tiêu đề và cùng một nút "+ Thêm" (`AddButton`) mở form dạng sheet; bỏ cặp nút lớn ở Năm nay và ô nhập của 100 điều. `/admin` làm lại cho máy tính (thanh icon bên trái, chữ 12–13px, nút chỉ có icon kèm tên khi rê chuột), điện thoại chỉ hiện lời nhắc. `useSettle` nhích trang sau khi đóng bàn phím trên iOS để thanh tab về chỗ; chưa kiểm trên iPhone thật.
- 2026-12-25: icon app: bỏ cảnh vẽ, nền xanh ngọc sâu sáng từ trên, Ginger trọn đầu có bóng nhẹ. Android dùng bản riêng `grow-up-icon-maskable.png` (mèo nhỏ hơn) để icon tròn không cắt tai.
