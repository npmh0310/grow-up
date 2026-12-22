import type { ReactNode } from "react";
import { Logo } from "./Logo";
import styles from "./AuthLayout.module.css";

export interface AuthLayoutProps {
  /** The page's h1, e.g. "Đăng nhập". */
  title: ReactNode;
  description?: ReactNode;
  /** Shown above the form, e.g. an InlineAlert saying the preview is not connected to an auth service. */
  notice?: ReactNode;
  /** The form. */
  children: ReactNode;
  /** Flow-switch links ("Chưa có tài khoản? Đăng ký"), always in the same place under the form. */
  footer?: ReactNode;
  /** Small print under the panel (e.g. back to previews). */
  below?: ReactNode;
}

/** Account screens: logo, ~420px panel, title, form, flow-switch links. No sidebar. */
export function AuthLayout({ title, description, notice, children, footer, below }: AuthLayoutProps) {
  return (
    <main className={styles.page}>
      <Logo height={36} className={styles.logo} />
      <div className={styles.panel}>
        <div className={styles.head}>
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {notice && <div className={styles.notice}>{notice}</div>}
        {children}
        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
      {below && <div className={styles.below}>{below}</div>}
    </main>
  );
}
