# Grow Up — Đặc tả sản phẩm

## 1. Mục đích và phạm vi

Giúp người dùng lưu điều muốn trải nghiệm, chọn mục tiêu, chia thành việc có thể làm, duy trì thói quen và nhìn lại quá trình phát triển. Có thể cùng bạn bè theo đuổi mục tiêu chung.

Đã chốt 9 module:

1. Danh sách cuộc đời.
2. Mục tiêu.
3. AI lập kế hoạch.
4. Công việc.
5. Thói quen.
6. Nhóm.
7. Nhìn lại & tổng quan.
8. Kho ý tưởng.
9. Nhật ký cá nhân.

Đăng nhập, tài khoản, thông báo và quyền riêng tư là chức năng dùng chung, không tính thành module thứ 10. Không có module Dự án riêng; chia nhỏ kế hoạch thuộc Mục tiêu, phối hợp thuộc Nhóm.

Các lựa chọn chi tiết dưới đây là **đề xuất mặc định để triển khai**, có thể điều chỉnh trước khi code. Không bao gồm ứng dụng native, quản lý tài chính, chat thời gian thực hay mạng xã hội công khai.

## 2. Đăng nhập, tài khoản và cài đặt

### AUTH-01 — Đăng ký bằng email

- Nhập tên hiển thị, email và mật khẩu; xác nhận mật khẩu.
- Xác thực email bằng liên kết có hạn sử dụng; cho phép gửi lại có giới hạn tần suất.
- Kiểm tra dữ liệu hợp lệ, xử lý tài khoản trùng và thông báo lỗi dễ hiểu.
- Mật khẩu do dịch vụ xác thực hoặc cơ chế băm an toàn quản lý; không lưu dạng đọc được.

### AUTH-02 — Đăng nhập và phiên làm việc

- Đăng nhập bằng email/mật khẩu; đăng xuất trên thiết bị hiện tại.
- Duy trì phiên khi tải lại trang; yêu cầu đăng nhập lại khi phiên hết hạn.
- Sau đăng nhập, quay lại trang trước đó nếu có quyền truy cập.
- Trang riêng tư và API đều kiểm tra phiên và quyền sở hữu dữ liệu.
- Đề xuất thêm Google sau khi luồng email hoạt động; không tự gộp tài khoản chỉ dựa trên email trùng.

### AUTH-03 — Quên và đổi mật khẩu

- Yêu cầu liên kết đặt lại mật khẩu qua email, có hạn sử dụng và chỉ dùng một lần.
- Trả thông báo chung để tránh tiết lộ email đã đăng ký hay chưa.
- Đổi mật khẩu trong cài đặt sau khi xác thực lại; thu hồi các phiên cũ sau khi đặt lại mật khẩu.

### ACCOUNT-01 — Hồ sơ và thiết lập

- Sửa tên hiển thị, múi giờ và các lĩnh vực quan tâm.
- Đề xuất giao diện tiếng Việt; ngày bắt đầu tuần là thứ Hai.
- Chọn bật/tắt thông báo trong app và giờ nhắc thói quen nếu sử dụng.
- Người mới chỉ cần hoàn thành hồ sơ tối thiểu; có thể bỏ qua bước tạo mục tiêu đầu tiên.

### ACCOUNT-02 — Xuất và xóa tài khoản

- Xuất dữ liệu cá nhân thành JSON; không xuất nhật ký hoặc dữ liệu riêng tư của người khác.
- Xóa tài khoản phải xác thực lại và xác nhận rõ dữ liệu bị xóa.
- Chủ nhóm phải chuyển quyền hoặc xóa nhóm trước khi xóa tài khoản.
- Quy tắc xử lý nội dung đã chia sẻ được mô tả trong tài liệu dữ liệu.

## 3. Module 1 — Danh sách cuộc đời

### LIFE-01 — Quản lý điều muốn trải nghiệm

- Thêm, xem, sửa, lưu trữ và xóa một điều muốn làm; không giới hạn đúng 100 mục.
- Trường: tên, mô tả/lý do, lĩnh vực, thời điểm mong muốn tùy chọn.
- Trạng thái: muốn làm, đang theo đuổi, đã hoàn thành.
- Tìm theo tên; lọc theo lĩnh vực và trạng thái.

### LIFE-02 — Kết nối với hành động

- Tạo mục tiêu từ một điều muốn làm; giữ liên kết để xem những mục tiêu liên quan.
- Một điều có thể có nhiều mục tiêu qua các năm.
- Hoàn thành mục tiêu không tự động đánh dấu hoàn thành điều trong danh sách cuộc đời.

### LIFE-03 — Lưu kỷ niệm

- Khi hoàn thành, ghi ngày hoàn thành, cảm nhận và ảnh tùy chọn.
- Có thể xem lại, chỉnh sửa kỷ niệm và mở lại điều đã hoàn thành.
- Ảnh tải lên có giới hạn dung lượng, loại tệp và quyền truy cập riêng tư.

**Tiêu chí hoàn thành:** tạo một điều, tạo mục tiêu liên quan, ghi kỷ niệm và tìm lại được sau khi đăng nhập lại.

## 4. Module 2 — Mục tiêu

### GOAL-01 — Tạo và quản lý mục tiêu

- Tạo mục tiêu cá nhân theo năm hoặc khoảng ngày tùy chọn.
- Trường: tên, lý do, lĩnh vực, ngày bắt đầu/kết thúc, tiêu chí đạt được.
- Trạng thái: nháp, đang theo đuổi, tạm dừng, hoàn thành, đã dừng.
- Lưu trữ mục tiêu không còn cần xuất hiện trên màn hình chính.
- Chọn mục tiêu đang tập trung; gợi ý 3–5 mục tiêu, không áp đặt giới hạn cứng.

### GOAL-02 — Cột mốc và chia nhỏ

- Thêm, sửa, sắp xếp và xóa cột mốc, ví dụ theo tháng.
- Gắn công việc vào mục tiêu và cột mốc tùy chọn.
- Chia việc thành danh sách việc con một cấp trong module Công việc.
- Xem toàn bộ lộ trình hoặc các việc sắp đến hạn của một mục tiêu.

### GOAL-03 — Theo dõi kết quả

- Mục tiêu chọn một cách đo: giá trị số hoặc tỷ lệ công việc hoàn thành.
- Đo bằng số có giá trị bắt đầu, giá trị đích, đơn vị và lịch sử cập nhật; hỗ trợ tăng hoặc giảm.
- Hiển thị kết quả đo và tiến độ công việc riêng để tránh nhầm hoàn thành việc với đạt kết quả.
- Người dùng xác nhận hoàn thành mục tiêu; app không tự kết luận chỉ từ số việc đã xong.

**Tiêu chí hoàn thành:** mục tiêu có cột mốc, việc liên quan, tiến độ đúng cách đo và có thể tạm dừng rồi tiếp tục.

## 5. Module 3 — AI lập kế hoạch

### AI-01 — Hiểu mục tiêu và hoàn cảnh

- Bắt đầu từ mục tiêu đã có hoặc mô tả mục tiêu mới.
- Thu thập kết quả mong muốn, hiện trạng, thời hạn, thời gian rảnh mỗi tuần và hạn chế.
- Hỏi thêm thông tin còn thiếu; cho phép người dùng sửa trước khi tạo kế hoạch.

### AI-02 — Đề xuất lộ trình

- Phác cột mốc đến hạn mục tiêu; chia theo tháng nếu phù hợp với độ dài kế hoạch.
- Chia chi tiết tháng gần nhất thành việc theo tuần, kèm kết quả cần đạt và thời lượng ước tính.
- Không tạo khối lượng vượt thời gian người dùng đã cung cấp mà không giải thích và đề xuất điều chỉnh.
- Hiển thị giả định, lý do chia kế hoạch và điểm chưa chắc chắn.
- Người dùng sửa, bỏ hoặc chấp nhận từng phần; chỉ tạo dữ liệu thật khi bấm áp dụng.

### AI-03 — Điều chỉnh theo thực tế

- Người dùng chủ động yêu cầu đánh giá lại sau khi cập nhật tiến độ hoặc nhìn lại tháng.
- AI đề xuất thay đổi khối lượng, cột mốc hoặc cách làm; hiển thị phần thêm/sửa/bỏ trước khi áp dụng.
- Giữ nguyên công việc đã hoàn thành và lịch sử; không tự xóa việc hoặc dời hạn mục tiêu.
- Áp dụng lại cùng một bản đề xuất không tạo trùng công việc.
- Lưu bản kế hoạch đã áp dụng để có thể xem lại nguồn gốc thay đổi.

### AI-04 — Kiểm soát dữ liệu và lỗi

- Hiển thị ngữ cảnh sẽ gửi tới AI; mặc định chỉ gồm mục tiêu đang lập kế hoạch và tiến độ liên quan.
- Không tự gửi nhật ký, kho ý tưởng hoặc nội dung nhóm khác; chỉ thêm nội dung người dùng chủ động chọn.
- Trong nhóm, chỉ chủ nhóm được áp dụng kế hoạch AI để tạo hoặc đổi việc chung.
- Khi AI lỗi, quá thời gian hoặc trả dữ liệu không hợp lệ: báo lỗi, giữ nội dung đã nhập, cho phép thử lại.
- Luôn có thể lập kế hoạch thủ công mà không cần AI.

**Tiêu chí hoàn thành:** xem và sửa bản nháp trước khi áp dụng; không có thay đổi dữ liệu khi chưa áp dụng; thử lại không tạo việc trùng.

## 6. Module 4 — Công việc

### TASK-01 — Quản lý công việc

- Thêm nhanh tên việc; bổ sung mô tả, hạn chót, ngày dự định làm, thời lượng ước tính và nhắc việc tùy chọn.
- Trạng thái: cần làm, đang làm, hoàn thành, đã hủy.
- Công việc có thể độc lập hoặc thuộc một mục tiêu; có thể có checklist con một cấp.
- Sửa, xóa, hoàn thành và mở lại việc; tìm kiếm và lọc theo trạng thái/mục tiêu.

### TASK-02 — Hôm nay và tuần này

- Xem việc theo ngày dự định làm; tách việc quá hạn và chưa lên lịch.
- Chọn tối đa 3 việc trọng tâm trong ngày.
- Dời ngày làm độc lập với hạn chót; việc quá hạn không tự bị đổi hạn.
- Có chế độ xem tuần để sắp lịch cho công việc.

### TASK-03 — Ma trận Eisenhower

- Đánh dấu quan trọng và khẩn cấp để phân vào bốn ô của ma trận.
- Cho phép sửa hai thuộc tính; không tự suy ra mức quan trọng từ hạn chót.
- Danh sách và ma trận dùng chung một công việc, thay đổi được đồng bộ.
- Công việc chưa phân loại có khu vực riêng.

### TASK-04 — Công việc lặp lại

- Lặp hằng ngày hoặc hằng tuần vào các thứ được chọn; có thể đặt ngày kết thúc.
- Mỗi lần thực hiện có trạng thái riêng; không làm mất lịch sử lần trước.
- Đề xuất cho phép sửa/hủy một lần hoặc lần đó và các lần tương lai.
- Việc lặp dùng cho đầu việc cần xử lý; thói quen dùng cho ghi nhận hành vi, không tự tạo hai bản ghi cho nhau.

**Tiêu chí hoàn thành:** cùng một việc xuất hiện nhất quán ở mục tiêu, hôm nay và ma trận; hoàn thành một lần lặp không hoàn thành cả chuỗi.

## 7. Module 5 — Thói quen

### HABIT-01 — Thiết lập

- Tạo tên, lĩnh vực, ngày bắt đầu và lịch theo các thứ trong tuần.
- Gắn mục tiêu cá nhân tùy chọn; có thể tạm dừng hoặc lưu trữ.
- Kiểu ghi nhận ban đầu: đã làm/chưa làm; chưa thêm đo số lượng.

### HABIT-02 — Ghi nhận và lịch sử

- Ghi nhận theo ngày và cho phép sửa những ngày trước; không ghi nhận ngày tương lai.
- Mỗi thói quen chỉ có một bản ghi cho một ngày theo múi giờ cá nhân.
- Xem lịch, tỷ lệ thực hiện trên số ngày đã lên lịch và chuỗi ngày theo lịch.
- Ngày không nằm trong lịch không làm đứt chuỗi; thời gian tạm dừng không tính vào tỷ lệ.

**Tiêu chí hoàn thành:** thói quen thứ Hai/Tư/Sáu chỉ tính ba ngày đó; sửa ghi nhận không tạo bản sao.

## 8. Module 6 — Nhóm

### GROUP-01 — Thành viên và quyền

- Tạo nhóm với tên và mô tả; người tạo là chủ nhóm.
- Mời bằng liên kết có hạn sử dụng; chủ nhóm có thể thu hồi lời mời.
- Người nhận đăng nhập và xác nhận trước khi tham gia.
- Hai vai trò ban đầu: chủ nhóm và thành viên.
- Chủ nhóm quản lý thành viên, chuyển quyền, cài đặt và xóa nhóm; thành viên được rời nhóm.

### GROUP-02 — Mục tiêu chung

- Tạo mục tiêu nhóm với cột mốc và công việc chung.
- Mỗi việc có tối đa một người phụ trách; người đó phải thuộc nhóm.
- Chủ nhóm tạo/sửa/xóa mục tiêu, cột mốc và công việc, phân công và áp dụng kế hoạch AI.
- Thành viên cập nhật trạng thái/checklist việc được giao, xem tiến độ và bình luận.
- Bản đầu dùng mục tiêu có kết quả chung; theo dõi chỉ tiêu độc lập cho từng thành viên để sau.

### GROUP-03 — Phối hợp

- Bình luận dưới mục tiêu và công việc; được sửa/xóa bình luận của mình.
- Xem ai hoàn thành việc và các cập nhật gần đây.
- Thông báo khi được giao việc, có bình luận trong việc đang phụ trách hoặc có lời mời.
- Không có chat riêng, bảng xếp hạng hoặc bảng tin công khai ở bản đầu.

### GROUP-04 — Ranh giới riêng tư

- Chỉ mục tiêu và công việc được tạo trong nhóm mới hiển thị cho nhóm.
- Không tự chia sẻ mục tiêu cá nhân, nhật ký, ý tưởng và nhìn lại.
- Có thể sao chép mục tiêu cá nhân thành mục tiêu nhóm sau khi xem trước nội dung; bản gốc vẫn riêng tư.
- Rời hoặc bị xóa khỏi nhóm sẽ mất quyền đọc/ghi dữ liệu nhóm ngay.

**Tiêu chí hoàn thành:** người ngoài không truy cập được qua URL/API; thành viên không tự nâng quyền; thay đổi người phụ trách tạo thông báo đúng người.

## 9. Module 7 — Nhìn lại & tổng quan

### REVIEW-01 — Tổng quan

- Trang chính hiển thị mục tiêu đang tập trung, việc hôm nay, việc quá hạn và thói quen đến lịch.
- Xem cột mốc sắp tới và thành tựu gần đây.
- Tách rõ việc cá nhân và việc nhóm được giao; không tính trùng cùng một công việc.
- Chỉ hiển thị số liệu được tính từ dữ liệu thật; người mới thấy hướng dẫn bắt đầu.

### REVIEW-02 — Nhìn lại tuần/tháng

- Tạo một bản nhìn lại cho mỗi tuần hoặc tháng.
- Gợi ý: đã làm được gì, khó khăn gì, bài học gì, điều muốn thay đổi kỳ tới.
- Hiển thị số liệu tương ứng kỳ và cho phép ghi nhận xét, chỉnh sửa sau khi lưu.
- Gắn mục tiêu liên quan và tạo việc tiếp theo từ một kết luận.
- Chủ động gửi phần đã chọn cho AI để đề xuất điều chỉnh, không tự áp dụng.

**Tiêu chí hoàn thành:** xem lại đúng kỳ, chỉnh sửa không tạo bản trùng và chỉ chủ sở hữu đọc được nội dung.

## 10. Module 8 — Kho ý tưởng

### IDEA-01 — Thu thập và tìm lại

- Ghi nhanh tiêu đề; thêm nội dung, đường dẫn và nhãn tùy chọn.
- Trạng thái: mới, đang cân nhắc, đã chuyển thành hành động, lưu trữ.
- Tìm theo tiêu đề/nội dung; lọc nhãn và trạng thái.
- Sửa, lưu trữ và xóa ý tưởng.

### IDEA-02 — Chuyển thành hành động

- Tạo một điều trong danh sách cuộc đời, mục tiêu hoặc công việc từ ý tưởng.
- Xem và sửa dữ liệu trước khi xác nhận; lưu liên kết tới đối tượng đã tạo.
- Giữ ý tưởng gốc; không âm thầm xóa ghi chú khi chuyển đổi.
- Nếu đã chuyển, hiển thị đích đã tạo; tạo thêm một đích khác phải là hành động chủ động.

**Tiêu chí hoàn thành:** lưu nhanh, tìm lại, chuyển thành việc và mở được việc từ ý tưởng gốc.

## 11. Module 9 — Nhật ký cá nhân

### JOURNAL-01 — Viết và quản lý

- Tạo nhiều bài trong một ngày, có ngày ghi nhận, tiêu đề tùy chọn và nội dung.
- Có thể viết cho ngày trước; sửa và xóa bài.
- Đề xuất bản đầu dùng văn bản thuần, chưa có trình soạn thảo phức tạp.
- Tâm trạng và năng lượng là trường tùy chọn, dùng thang 1–5 có nhãn dễ hiểu.

### JOURNAL-02 — Tìm lại và liên kết

- Xem theo dòng thời gian hoặc ngày; tìm theo nội dung; lọc tâm trạng tùy chọn.
- Gắn mục tiêu cá nhân liên quan để đọc lại trải nghiệm khi theo đuổi mục tiêu.
- Gợi ý câu hỏi viết tùy chọn, ví dụ điều biết ơn hoặc điều học được hôm nay.
- Nhật ký là ghi chép tự do; nhìn lại tuần/tháng là tổng kết theo kỳ, không tự sao chép nội dung giữa hai nơi.

### JOURNAL-03 — Riêng tư

- Nhật ký luôn riêng tư trong bản đầu; không có nút chia sẻ vào nhóm.
- Không tự gửi nội dung cho AI hoặc đưa vào thông báo.
- Người dùng chỉ gửi đoạn tự chọn khi chủ động yêu cầu AI hỗ trợ lập kế hoạch.

**Tiêu chí hoàn thành:** bài chỉ chủ sở hữu đọc được, tìm lại đúng ngày và nội dung không xuất hiện trong nhóm hoặc thông báo.

## 12. Chức năng dùng chung

- Lĩnh vực đề xuất: sức khỏe, học tập, công việc, tài chính, mối quan hệ, tinh thần, trải nghiệm; cho phép tự đặt tên.
- Thông báo trong app: danh sách đã đọc/chưa đọc, mở đúng nội dung còn được phép truy cập.
- Nhắc hạn công việc và thói quen theo cài đặt; chống gửi trùng, không gửi nhắc sau khi đã hoàn thành/hủy.
- Bản đầu chưa dùng push trình duyệt hoặc email nhắc việc; email dùng cho xác thực và khôi phục tài khoản.
- Nội dung chưa lưu cần được cảnh báo khi rời trang; chỉ báo lưu thành công sau khi máy chủ xác nhận.
- Có trạng thái đang tải, rỗng, lỗi và thử lại; lỗi không làm mất nội dung biểu mẫu.
- Giao diện dùng được trên điện thoại và máy tính; thao tác được bằng bàn phím, có nhãn trường nhập và độ tương phản phù hợp.

## 13. Danh sách màn hình

| Nhóm | Màn hình |
|---|---|
| Tài khoản | Đăng ký, xác thực email, đăng nhập, quên/đặt lại mật khẩu, cài đặt |
| Trang chính | Tổng quan, hôm nay, thông báo |
| Cuộc đời | Danh sách, chi tiết điều muốn làm, kỷ niệm |
| Mục tiêu | Danh sách, chi tiết/cột mốc/tiến độ, tạo/sửa |
| AI | Nhập hoàn cảnh, xem/sửa đề xuất, xác nhận áp dụng, lịch sử kế hoạch |
| Công việc | Danh sách ngày/tuần, ma trận, chi tiết việc |
| Thói quen | Danh sách hôm nay, thiết lập, lịch sử |
| Nhóm | Danh sách nhóm, nhận lời mời, mục tiêu/việc nhóm, thành viên và cài đặt |
| Nhìn lại | Danh sách kỳ, viết/xem bản nhìn lại |
| Ý tưởng | Danh sách, ghi nhanh/chi tiết, chuyển thành hành động |
| Nhật ký | Dòng thời gian, viết/xem bài, tìm kiếm |

Các màn hình tạo/sửa có thể là hộp thoại hoặc trang, không bắt buộc một route riêng cho từng thao tác.

## 14. Các luồng cần chạy xuyên suốt

1. Đăng ký → xác thực → tạo mục tiêu → thêm cột mốc → thêm việc → hoàn thành việc → xem tiến độ.
2. Ghi ý tưởng → chuyển thành điều muốn làm → tạo mục tiêu → AI đề xuất → sửa và áp dụng → xem việc tuần này.
3. Tạo nhóm → mời bạn → bạn tham gia → tạo mục tiêu chung → giao việc → bạn hoàn thành → nhóm thấy cập nhật.
4. Tạo thói quen → ghi nhận vài ngày → viết nhật ký → nhìn lại tuần → tạo việc điều chỉnh.
5. Hoãn tiến độ mục tiêu → yêu cầu AI điều chỉnh → xem thay đổi → áp dụng, giữ lịch sử đã làm.

## 15. Điều kiện trước khi bắt đầu code

- Chốt công nghệ frontend/backend, cơ sở dữ liệu, dịch vụ xác thực, lưu ảnh và môi trường chạy.
- Chọn nhà cung cấp AI, giới hạn sử dụng và cách xử lý chi phí; không đưa khóa API xuống trình duyệt.
- Xác nhận các đề xuất mặc định, đặc biệt quyền nhóm, cách đo tiến độ và đăng nhập email trước/Google sau.
- Dùng tài liệu dữ liệu và kế hoạch triển khai đi kèm để chia công việc; không cần triển khai cả 9 module một lượt.
