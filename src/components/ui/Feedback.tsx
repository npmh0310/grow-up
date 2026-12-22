import { CircleAlert, CircleCheck, Info, TriangleAlert } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import styles from "./Feedback.module.css";
import { Illustration } from "./Illustration";

export interface EmptyStateProps {
  title: ReactNode;
  description?: ReactNode;
  /** One starting action, usually a Button. */
  action?: ReactNode;
  icon?: ReactNode;
  centered?: boolean;
  /** Heading level for the title inside the page outline. */
  headingLevel?: 2 | 3 | 4;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  icon = <Illustration name="empty" size={96} />,
  centered,
  headingLevel = 3,
  className,
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div className={[styles.empty, centered && styles.emptyCentered, className].filter(Boolean).join(" ")}>
      {icon && (
        <span className={styles.emptyIcon} aria-hidden="true">
          {icon}
        </span>
      )}
      <Heading className={styles.emptyTitle}>{title}</Heading>
      {description && <p className={styles.emptyText}>{description}</p>}
      {action && <div className={styles.emptyAction}>{action}</div>}
    </div>
  );
}

export interface SkeletonProps {
  /** Number of bars; the last one is shorter. */
  lines?: number;
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  radius?: CSSProperties["borderRadius"];
  /** Screen-reader text for the loading region. */
  label?: string;
  className?: string;
}

/** Placeholder that keeps the content's shape while loading. Announces `label` once via role=status. */
export function Skeleton({ lines = 1, width, height, radius, label = "Đang tải…", className }: SkeletonProps) {
  return (
    <div role="status" className={[styles.skeletonGroup, className].filter(Boolean).join(" ")}>
      <span className="visually-hidden">{label}</span>
      {Array.from({ length: lines }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={styles.skeleton}
          style={{
            width: lines > 1 && index === lines - 1 ? "60%" : width,
            height,
            borderRadius: radius,
          }}
        />
      ))}
    </div>
  );
}

export type AlertTone = "info" | "success" | "warning" | "danger";

const alertIcons = { info: Info, success: CircleCheck, warning: TriangleAlert, danger: CircleAlert };

export interface InlineAlertProps {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  /** e.g. a "Thử lại" Button. */
  action?: ReactNode;
  /** danger defaults to role=alert (announced at once); others to role=status. */
  role?: "alert" | "status" | "none";
  className?: string;
}

export function InlineAlert({ tone = "info", title, children, action, role, className }: InlineAlertProps) {
  const Icon = alertIcons[tone];
  const resolvedRole = role ?? (tone === "danger" ? "alert" : "status");
  return (
    <div
      role={resolvedRole === "none" ? undefined : resolvedRole}
      className={[styles.alert, styles[tone], className].filter(Boolean).join(" ")}
    >
      <Icon aria-hidden="true" />
      <div className={styles.alertBody}>
        {title && <p className={styles.alertTitle}>{title}</p>}
        {children && <div>{children}</div>}
        {action && <div className={styles.alertAction}>{action}</div>}
      </div>
    </div>
  );
}
