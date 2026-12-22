import type { ReactNode } from "react";
import { Illustration, type IllustrationName } from "@/components/ui/Illustration";
import styles from "./Header.module.css";

export interface PageHeaderProps {
  /** The page's single h1. */
  title: ReactNode;
  description?: ReactNode;
  /** One primary action (plus at most a secondary one). */
  actions?: ReactNode;
  className?: string;
  illustration?: IllustrationName;
}

export function PageHeader({ title, description, actions, className, illustration }: PageHeaderProps) {
  return (
    <header className={[styles.pageHeader, illustration && styles.illustratedHeader, className].filter(Boolean).join(" ")}>
      {illustration && <Illustration name={illustration} size={80} eager />}
      {/* Phones: decorative spheres of the teal header (hidden on wider screens) */}
      <span className={styles.dots} aria-hidden="true"><i /><i /><i /><i /></span>
      <div className={styles.pageHeaderText}>
        <h1 className={styles.title}>{title}</h1>
        {description && <p className={styles.description}>{description}</p>}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  );
}
