# Grow Up — Dữ liệu và quy tắc nghiệp vụ

Tài liệu ở mức logic, chưa chốt schema vật lý hay thư viện. Áp dụng cùng [đặc tả sản phẩm](product-spec.md).

## 1. Các đối tượng chính

| Đối tượng | Dữ liệu chính và quan hệ |
|---|---|
| Tài khoản | ID, email xác thực, tên hiển thị, múi giờ, thiết lập; thông tin xác thực được quản lý riêng |
| Lĩnh vực | Chủ sở hữu, tên; dùng để phân loại dữ liệu cá nhân |
| Điều muốn làm | Chủ sở hữu, tên, lý do, lĩnh vực, thời điểm mong muốn, trạng thái, kỷ niệm/ảnh |
| Mục tiêu | Chủ sở hữu hoặc nhóm, tên, lý do, khoảng ngày, trạng thái, cách đo, điều muốn làm liên quan nếu là cá nhân |
| Cột mốc | Mục tiêu, tên, khoảng ngày, thứ tự, trạng thái |
| Cập nhật chỉ số | Mục tiêu, giá trị, thời điểm, người cập nhật, ghi chú |
| Công việc | Phạm vi cá nhân/nhóm, mục tiêu/cột mốc tùy chọn, tên, trạng thái, ngày làm, hạn chót, quan trọng/khẩn cấp, người phụ trách |
| Checklist | Công việc cha, nội dung, thứ tự, đã hoàn thành; chỉ một cấp |
| Chuỗi lặp | Lịch lặp của công việc, múi giờ, ngày bắt đầu/kết thúc; mỗi lần có định danh riêng |
| Thói quen | Chủ sở hữu, tên, lịch, giai đoạn tạm dừng, mục tiêu cá nhân tùy chọn |
| Ghi nhận thói quen | Thói quen, ngày địa phương, đã thực hiện; duy nhất theo thói quen và ngày |
| Nhóm | Tên, mô tả, chủ nhóm |
| Thành viên | Nhóm, tài khoản, vai trò; duy nhất theo nhóm và tài khoản |
| Lời mời | Nhóm, mã ngẫu nhiên được bảo vệ, thời hạn, trạng thái thu hồi |
| Bình luận | Mục tiêu hoặc công việc nhóm, tác giả, nội dung, thời điểm sửa |
| Bản nhìn lại | Chủ sở hữu, loại tuần/tháng, ngày bắt đầu kỳ, nội dung, mục tiêu liên quan; duy nhất theo chủ sở hữu và kỳ |
| Ý tưởng | Chủ sở hữu, tiêu đề, nội dung, link, nhãn, trạng thái, liên kết đích đã tạo |
| Nhật ký | Chủ sở hữu, ngày ghi nhận, tiêu đề, nội dung, tâm trạng/năng lượng tùy chọn, mục tiêu cá nhân liên quan |
| Đề xuất AI | Người yêu cầu, mục tiêu, ngữ cảnh được chọn, bản đề xuất, trạng thái, thời điểm áp dụng |
| Thông báo | Người nhận, loại, đối tượng liên quan, trạng thái đã đọc; không sao chép nội dung nhạy cảm |

Các bản ghi cần có định danh ổn định, thời điểm tạo/sửa. Không tạo một đối tượng Dự án trung gian.

## 2. Quan hệ và ranh giới dữ liệu

- Một điều muốn làm có nhiều mục tiêu cá nhân; mục tiêu có nhiều cột mốc và công việc.
- Công việc có thể không thuộc mục tiêu; nếu có cột mốc thì cột mốc phải thuộc đúng mục tiêu đó.
- Một mục tiêu/công việc thuộc đúng một phạm vi: cá nhân hoặc một nhóm. Không đồng thời cả hai.
- Việc cá nhân thuộc tài khoản; việc nhóm có người phụ trách tùy chọn là thành viên nhóm hiện tại.
- Thói quen, ý tưởng, nhật ký và nhìn lại chỉ thuộc cá nhân ở bản đầu.
- Sao chép mục tiêu cá nhân sang nhóm tạo ID mới và chỉ sao chép nội dung được xem trước; không sao chép nhật ký, chỉ số riêng tư hay lịch sử AI.
- Liên kết không tự cấp quyền: thành viên nhóm không đọc được nội dung cá nhân chỉ vì biết ID hoặc có một đường dẫn.

## 3. Quyền truy cập

| Hành động | Chủ dữ liệu cá nhân | Chủ nhóm | Thành viên nhóm |
|---|---|---|---|
| Đọc/sửa dữ liệu cá nhân | Có, của mình | Không có quyền bổ sung | Không có quyền bổ sung |
| Xem mục tiêu, việc, bình luận nhóm | Nếu là thành viên | Có | Có |
| Tạo/sửa/xóa mục tiêu, cột mốc và việc nhóm | Không theo quyền cá nhân | Có | Không |
| Phân công, áp dụng kế hoạch AI cho nhóm | Không theo quyền cá nhân | Có | Không |
| Cập nhật trạng thái/checklist việc nhóm | Nếu được giao | Có | Chỉ việc được giao |
| Bình luận | Nếu là thành viên | Có | Có |
| Sửa/xóa bình luận | Chỉ bình luận của mình | Của mình; được xóa nội dung trong nhóm | Chỉ của mình |
| Mời/xóa thành viên, chuyển chủ, xóa nhóm | Không theo quyền cá nhân | Có | Không |

Máy chủ kiểm tra quyền trên mọi thao tác và tệp đính kèm. Không dựa vào việc ẩn nút ở giao diện. Khi rời nhóm, các URL cũ không còn cấp quyền truy cập.

## 4. Cách tính tiến độ

- Theo công việc: số việc đã hoàn thành / số việc chưa hủy thuộc mục tiêu. Không đếm checklist như các việc độc lập.
- Chưa có việc thì hiển thị “Chưa có công việc”, không dùng phép chia cho 0.
- Theo chỉ số: `(hiện tại - bắt đầu) / (đích - bắt đầu)`, hiển thị phần trăm trong khoảng 0–100%; giữ giá trị gốc để biết khi vượt đích.
- Giá trị bắt đầu và đích phải khác nhau; ví dụ giảm cân vẫn dùng cùng công thức.
- Mỗi mục tiêu chỉ chọn một cách đo chính. Tiến độ chỉ số và số việc đã làm được hiển thị với nhãn riêng.
- Việc lặp chỉ tính các lần đã đến ngày dự định làm, bao gồm lần đã đến ngày nhưng chưa được sinh bản ghi; không tính vô hạn các lần tương lai.
- Trạng thái hoàn thành mục tiêu do người dùng xác nhận; cột mốc cũng được đánh dấu riêng.
- Tỷ lệ thói quen = số ngày đã thực hiện trong lịch / số ngày đến hạn trong lịch, loại thời gian tạm dừng; chưa có ngày đến hạn thì hiển thị “Chưa có dữ liệu”.
- Thay đổi lịch thói quen áp dụng từ ngày thay đổi trở đi, giữ lịch trước đó để thống kê lịch sử đúng.

## 5. Ngày giờ, nhắc việc và chuỗi lặp

- Lưu thời điểm tuyệt đối theo UTC; lưu ngày thuần như ngày nhật ký/ngày làm theo dạng ngày, không ép thành nửa đêm UTC.
- “Hôm nay”, tuần và giờ nhắc được tính theo múi giờ tài khoản. Đổi múi giờ không chuyển ngày của bài nhật ký/ghi nhận đã lưu.
- Ngày kết thúc không được trước ngày bắt đầu; ngày cột mốc phải nằm trong khoảng của mục tiêu. Khi đổi hạn mục tiêu, yêu cầu xử lý các cột mốc nằm ngoài khoảng trước khi lưu.
- Hạn chỉ có ngày sẽ quá hạn sau khi kết thúc ngày đó ở múi giờ đã chọn; hạn có giờ dùng thời điểm cụ thể.
- Mỗi lần lặp có khóa duy nhất theo chuỗi và ngày lịch; chạy lại tác vụ sinh việc không tạo bản trùng.
- Sửa chuỗi không làm mất lần hoàn thành trước đó; nhắc việc được hủy/cập nhật tương ứng khi lịch thay đổi.
- Mỗi nhắc việc có khóa chống trùng. Kiểm tra quyền và trạng thái hiện tại trước khi tạo thông báo.
- Múi giờ của chuỗi lặp được lưu riêng để lịch không âm thầm đổi khi người dùng đi du lịch; đổi múi giờ chuỗi phải là thao tác rõ ràng.

## 6. Lưu trữ và xóa

- Lưu trữ chỉ ẩn khỏi danh sách mặc định, vẫn xem lại được; không đồng nghĩa xóa.
- Xóa cần xác nhận khi có nội dung liên quan; giao diện nói rõ dữ liệu nào bị ảnh hưởng.
- Xóa điều muốn làm: giữ mục tiêu, bỏ liên kết; xóa ảnh/kỷ niệm thuộc điều đó.
- Xóa mục tiêu: xóa cột mốc và lịch sử chỉ số/kế hoạch AI thuộc mục tiêu; giữ công việc nhưng bỏ liên kết mục tiêu/cột mốc. Thói quen, nhật ký và ý tưởng giữ lại, bỏ liên kết tương ứng.
- Xóa cột mốc: giữ việc và mục tiêu, bỏ liên kết tới cột mốc.
- Xóa công việc: xóa checklist và bình luận/nhắc việc thuộc công việc. Xóa cả chuỗi phải là lựa chọn riêng với phạm vi rõ ràng.
- Xóa thói quen: xóa lịch và ghi nhận của thói quen đó sau khi xác nhận.
- Rời nhóm: bỏ phân công các việc chưa hoàn thành; giữ lịch sử việc đã hoàn thành. Không xóa đóng góp chung.
- Xóa nhóm: xóa mục tiêu/việc/cột mốc/bình luận/lời mời và thông báo nhóm tương ứng sau khi chủ nhóm xác nhận; không đụng dữ liệu cá nhân.
- Xóa tài khoản: xóa dữ liệu riêng tư, tệp và phiên; rời các nhóm, bỏ phân công chưa xong; đóng góp nhóm còn lại được ẩn danh. Phải chuyển chủ hoặc xóa nhóm đang sở hữu trước.
- Thông báo hoặc ý tưởng liên kết tới đối tượng đã xóa hiển thị “Nội dung không còn tồn tại”, không để lỗi trang hoặc giữ nội dung nhạy cảm cũ.
- Cần nêu chính sách lưu giữ bản sao lưu và dữ liệu tại nhà cung cấp AI trước khi mở sử dụng thật; không hứa xóa tức thời ở các hệ thống chưa kiểm soát được.

## 7. An toàn và tính toàn vẹn

- Kiểm tra dữ liệu đầu vào tại máy chủ; escape nội dung người dùng, không render HTML tùy ý.
- Chỉ cho mở đường dẫn với giao thức an toàn; không chấp nhận link chạy mã từ ghi chú hoặc AI.
- Tệp ảnh phải được kiểm tra loại và kích thước thật; lưu riêng tư, truy cập có kiểm tra quyền.
- Giới hạn tần suất đăng nhập, gửi email, tạo lời mời và gọi AI; không ghi mật khẩu/token/nhật ký vào log.
- Việc áp dụng AI và chuyển ý tưởng cần giao dịch hoặc cơ chế tương đương để tránh tạo dữ liệu dở dang/trùng khi gửi lại.
- Kiểm tra phiên bản đề xuất trước khi áp dụng; nếu dữ liệu mục tiêu đã đổi thì yêu cầu xem lại, không ghi đè âm thầm.
- Có kiểm tra tự động cho quyền sở hữu, quyền nhóm, tiến độ, chuỗi lặp và áp dụng AI trước khi mở cho người dùng thật.
