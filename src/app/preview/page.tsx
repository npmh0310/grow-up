import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/layout";
import { InlineAlert, TextLink } from "@/components/ui";
import styles from "./page.module.css";

const previews = [
  { href: "/preview/year", title: "Năm nay", text: "Mục tiêu và hướng đi trong năm." },
  { href: "/preview/review", title: "Nhìn lại tuần", text: "Số liệu tự tính và ba câu hỏi cho mỗi tuần." },
  { href: "/preview/life", title: "100 điều", text: "Những điều muốn làm trong đời, đưa dần vào Năm nay." },
  {
    href: "/preview/today",
    title: "Hôm nay",
    text: "Việc quan trọng, việc trong ngày, việc theo ngày và thói quen.",
  },
  {
    href: "/preview/auth/login",
    title: "Màn hình tài khoản",
    text: "Đăng nhập, đăng ký, quên và đặt lại mật khẩu, xác thực email.",
  },
  {
    href: "/preview/components",
    title: "Thành phần giao diện",
    text: "Nút, trường nhập, trạng thái, hộp thoại và menu ở mọi trạng thái.",
  },
];

// Reset and verify are normally reached from an email link; list them so every preview screen is reachable.
const authScreens = [
  { href: "/preview/auth/register", label: "Đăng ký" },
  { href: "/preview/auth/forgot-password", label: "Quên mật khẩu" },
  { href: "/preview/auth/reset-password", label: "Đặt lại mật khẩu" },
  { href: "/preview/auth/verify-email", label: "Xác minh email" },
];

export default function PreviewIndex() {
  return (
    <main className={styles.page}>
      <Logo height={40} href={null} className={styles.logo} />
      <h1 className={styles.title}>Bản xem thử giao diện</h1>
      <p className={styles.lead}>
        Grow Up giúp bạn đặt mục tiêu, chia thành việc mỗi ngày và cùng bạn bè theo đuổi. Đây là đợt dựng giao diện
        chung; chọn một màn hình để xem.
      </p>
      <ul className={styles.list} role="list">
        {previews.map((preview) => (
          <li key={preview.href} className={styles.item}>
            <Link href={preview.href} className={styles.link}>
              <span className={styles.linkTitle}>{preview.title}</span>
              <span className={styles.linkText}>
                {preview.text} <span className={styles.path}>{preview.href}</span>
              </span>
              <ArrowRight className={styles.arrow} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <nav aria-label="Màn hình tài khoản khác" className={styles.more}>
        <span>Màn hình tài khoản khác:</span>
        {authScreens.map((screen) => (
          <TextLink key={screen.href} href={screen.href}>
            {screen.label}
          </TextLink>
        ))}
      </nav>
      <InlineAlert tone="info" title="Chưa có đăng nhập" className={styles.note}>
        Mục tiêu, việc và thói quen được lưu trên máy này. Màn hình tài khoản chỉ là bản dựng, chưa đăng nhập được.
      </InlineAlert>
    </main>
  );
}
