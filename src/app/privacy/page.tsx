import type { Metadata } from "next";
import Link from "next/link";
import styles from "./privacy.module.css";

export const metadata: Metadata = { title: "Chính sách quyền riêng tư", description: "Grow Up lưu gì, ở đâu, chia sẻ với ai và xóa thế nào." };

/** Must stay true to the code: update it whenever what is stored, shared or deleted changes. */
export default function Page() {
  return <main className={styles.page}>
    <Link href="/" className={styles.back}>Về Grow Up</Link>
    <h1>Chính sách quyền riêng tư</h1>
    <p className={styles.date}>Cập nhật ngày 25/12/2026</p>
    <p>Grow Up là ứng dụng giúp bạn ghi việc, thói quen, mục tiêu và những điều muốn làm. Bạn dùng được mà không cần tài khoản. Khi đó dữ liệu nằm trên máy bạn, trừ những gì bạn chủ động gửi đi: góp ý, mục tiêu làm cùng bạn bè, chuỗi giữ cùng bạn và dữ liệu bật đồng bộ.</p>

    <h2>Khi bạn đăng nhập bằng Google</h2>
    <ul>
      <li>Grow Up chỉ nhận mã tài khoản Google và địa chỉ email. Ứng dụng không xin quyền xem Gmail, Drive, danh bạ hay lịch.</li>
      <li>Mã tài khoản dùng để nhận ra bạn ở lần đăng nhập sau. Máy chủ chỉ lưu mã này ở dạng băm một chiều, cùng mã đồng bộ đã mã hóa và ngày tạo.</li>
      <li>Email chỉ để hiện cho bạn biết đang dùng tài khoản nào. Email được giữ trên máy bạn đến khi đăng xuất, không lưu trong cơ sở dữ liệu.</li>
      <li>Một cookie chứa mã tài khoản và email giúp hoàn tất đăng nhập, tự hết hạn sau 10 phút.</li>
    </ul>

    <h2>Khi bạn bật đồng bộ</h2>
    <p>Đăng nhập cũng bật đồng bộ. Nội dung bạn ghi, ảnh kỷ niệm và số bước bạn chọn gửi từ iPhone được lưu trên máy chủ để các máy của bạn dùng chung. Ai có mã đồng bộ đều xem và sửa được dữ liệu này, nên hãy giữ kín mã. Nếu lộ, vào <b>Cá nhân → Đồng bộ các máy</b> để đổi mã mới.</p>

    <h2>Các dữ liệu khác</h2>
    <ul>
      <li><b>Mục tiêu làm cùng bạn bè:</b> người có lời mời thấy tên bạn đặt, mục tiêu và tiến độ của bạn.</li>
      <li><b>Giữ chuỗi cùng bạn:</b> người bạn đã kết nối thấy tên bạn đặt, tên các thói quen hôm nay, thói quen nào đã xong, số việc và số việc đã xong. Tên việc không được gửi đi. Máy chủ cũng lưu ngày nào hai người cùng xong và những lần hối nhau.</li>
      <li><b>Góp ý:</b> lưu nội dung bạn gửi, trang đang mở và loại trình duyệt.</li>
      <li><b>Gợi ý việc bằng AI:</b> khi tính năng này được bật và bạn bấm dùng, tên và lý do của mục tiêu đó được gửi cho Anthropic để tạo gợi ý.</li>
      <li><b>Chống lạm dụng:</b> địa chỉ mạng được băm và lưu tạm để giới hạn số lần gọi.</li>
    </ul>

    <h2>Ai giữ dữ liệu</h2>
    <p>Grow Up chạy trên Vercel và lưu cơ sở dữ liệu tại Neon, máy chủ đặt ở Mỹ. Hai bên này xử lý dữ liệu để ứng dụng hoạt động. Trang quản trị chỉ hiện góp ý và số liệu như số người dùng, dung lượng, lần đồng bộ cuối, không hiện nội dung bạn ghi. Grow Up không bán dữ liệu, không có quảng cáo và không dùng dữ liệu Google của bạn vào việc nào khác ngoài đăng nhập.</p>

    <h2>Lưu bao lâu và xóa thế nào</h2>
    <ul>
      <li>Dữ liệu đồng bộ và tài khoản được giữ đến khi bạn xóa.</li>
      <li>Để xóa, vào <b>Cá nhân → Xóa tài khoản</b>. Nếu chỉ dùng mã đồng bộ thì mục này tên là <b>Xóa dữ liệu trên máy chủ</b>. Tài khoản, nội dung, ảnh và số bước trên máy chủ bị xóa ngay và không lấy lại được. Dữ liệu trên máy bạn vẫn còn; muốn xóa cả phần đó thì chọn <b>Xóa hết, bắt đầu lại</b>.</li>
      <li>Mục tiêu làm cùng bạn bè được xóa riêng: rời hoặc xóa mục tiêu đó trong ứng dụng.</li>
      <li>Chuỗi giữ cùng bạn cũng được xóa riêng: mở người bạn đó rồi chọn <b>Hủy kết bạn</b>. Phần của bạn bị xóa trên máy chủ và chuỗi kết thúc.</li>
      <li>Vercel và Neon có thể giữ nhật ký kỹ thuật và bản sao lưu thêm một thời gian theo quy định của họ.</li>
      <li>Bạn cũng có thể gỡ quyền của Grow Up trong phần bảo mật của tài khoản Google.</li>
    </ul>

    <h2>Liên hệ</h2>
    <p>Gửi câu hỏi hoặc yêu cầu xóa góp ý qua <b>Cá nhân → Góp ý</b>, hoặc email hỗ trợ hiện trên màn hình đăng nhập của Google khi bạn bấm vào tên Grow Up. Khi chính sách thay đổi, ngày cập nhật ở đầu trang sẽ đổi theo.</p>
  </main>;
}
