import { Check, ChevronDown, Plus, Star } from "lucide-react";
import type { ReactNode } from "react";
import styles from "./Rows.module.css";

/** A titled list. `count` sits beside the title, "Xong 1/2" when `done` is given; `more` is a link on the right. */
export function Section({ id, title, done, count = 0, more, children }: { id: string; title: string; done?: number; count?: number; more?: ReactNode; children: ReactNode }) {
  return <section aria-labelledby={id}>
    <div className={styles.sectionHead}>
      <h2 id={id} className={styles.heading}>{title}</h2>
      {count > 0 && <span className={styles.count}>{done !== undefined && <><span className="visually-hidden">Xong </span>{done}/</>}{count}</span>}
      {more}
    </div>
    {children}
  </section>;
}

/** The one way to add to a list: beside its title, on every screen. */
export function AddButton({ label, onClick }: { /** Full name for screen readers, starting with "Thêm". */ label: string; onClick: () => void }) {
  return <button type="button" className={styles.more} aria-label={label} onClick={onClick}><Plus size={15} strokeWidth={2.4} aria-hidden="true" />Thêm</button>;
}

/** A section the user can fold away. */
export function Fold({ title, count, open, children }: { title: string; count: number; /** Starts open. */ open?: boolean; children: ReactNode }) {
  return <details className={styles.fold} open={open}>
    <summary><h2 className={styles.heading}>{title}</h2><span className={styles.count}>{count}</span><ChevronDown size={18} aria-hidden="true" /></summary>
    {children}
  </details>;
}

export function Tick({ title, done, important, disabled, onClick }: { title: string; done: boolean; important?: boolean; disabled?: boolean; onClick: () => void }) {
  return <button type="button" className={styles.tick} aria-pressed={done} aria-label={`Xong: ${title}`} disabled={disabled} onClick={onClick}>
    <span>{done && <Check size={13} strokeWidth={3} aria-hidden="true" />}</span>
    {important && <Star size={11} strokeWidth={2} className={styles.star} aria-hidden="true" />}
  </button>;
}
