import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { formatDay, weekdayName, weekdayOf, weekOf, type Day } from "@/store/model";
import styles from "./Header.module.css";

export interface PageHeaderProps {
  /** The page's single h1. */
  title: ReactNode;
  description?: ReactNode;
  /** One small action, such as a menu button. */
  actions?: ReactNode;
  /** Week strip, stepper or progress under the title. */
  children?: ReactNode;
}

export function PageHeader({ title, description, actions, children }: PageHeaderProps) {
  return <header className={styles.pageHeader}>
    <div className={styles.band}>
      <div className={styles.top}>
        <div className={styles.pageHeaderText}>
          <h1 className={styles.title}>{title}</h1>
          {description && <p className={styles.description}>{description}</p>}
        </div>
        {actions && <div className={styles.actions}>{actions}</div>}
      </div>
      {children}
    </div>
  </header>;
}

/** Bar with its number: "2/6 xong", or any text as `children`. A short list shows one piece per item. */
export function HeaderProgress({ percent, steps = 1, children }: { percent: number; steps?: number; children: ReactNode }) {
  const pieces = steps > 1 && steps <= 10 ? steps : 1;
  return <div className={styles.progress}>
    <span className={styles.bar} aria-hidden="true">
      {Array.from({ length: pieces }, (_, i) => <span key={i} className={styles.hatch}><i style={{ width: `${Math.min(100, Math.max(0, percent * pieces - i * 100))}%` }} /></span>)}
    </span>
    <p>{children}</p>
  </div>;
}

/** Monday to Sunday as round days: links to Hôm nay, or buttons when `onPick` is given. */
export function WeekStrip({ day, today, onPick }: { day: Day; today: Day; onPick?: (day: Day) => void }) {
  return <ol role="list" className={styles.week}>
    {weekOf(day).map((entry) => {
      const shared = {
        className: styles.day,
        "aria-current": entry === today ? "date" as const : undefined,
        "aria-label": formatDay(entry, { weekday: "long", day: "numeric", month: "numeric" }),
        children: <>{weekdayName(weekdayOf(entry))}<b>{formatDay(entry, { day: "numeric" })}</b></>,
      };
      return <li key={entry}>{onPick
        ? <button type="button" {...shared} aria-pressed={entry === day} onClick={() => onPick(entry)} />
        : <Link {...shared} href={entry === today ? "/preview/today" : `/preview/today?day=${entry}`} />}</li>;
    })}
  </ol>;
}

/** Previous and next week around what they move. */
export function WeekStepper({ onStep, last = false, children }: { onStep: (days: -7 | 7) => void; /** No week after this one. */ last?: boolean; children: ReactNode }) {
  return <div className={styles.stepper}>
    <button type="button" className={styles.step} aria-label="Tuần trước" onClick={() => onStep(-7)}><ChevronLeft size={20} aria-hidden="true" /></button>
    {children}
    <button type="button" className={styles.step} aria-label="Tuần sau" disabled={last} onClick={() => onStep(7)}><ChevronRight size={20} aria-hidden="true" /></button>
  </div>;
}
