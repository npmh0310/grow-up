import { ChevronRight } from "lucide-react";
import Link from "next/link";
import styles from "./Header.module.css";

export interface BreadcrumbItem {
  label: string;
  /** Omit for the current page (last item) or for a level without its own route. */
  href?: string;
}

export function Breadcrumb({ items, className }: { items: BreadcrumbItem[]; className?: string }) {
  if (items.length === 0) return null;
  return (
    <nav aria-label="Vị trí trang" className={[styles.breadcrumb, className].filter(Boolean).join(" ")}>
      <ol>
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`}>
              {item.href && !last ? (
                <Link href={item.href}>{item.label}</Link>
              ) : (
                <span aria-current={last ? "page" : undefined}>{item.label}</span>
              )}
              {!last && <ChevronRight className={styles.separator} aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
