"use client";

import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { formatDay, mondayOf, relativeDay, shiftDay, weekdayName, weekdayOf, type Day } from "@/store/model";
import { WEEK } from "./HabitFields";
import styles from "./Sheets.module.css";

const firstOf = (day: Day): Day => `${day.slice(0, 7)}-01`;
/** Whole weeks, Monday first, that hold the month starting on `first`. */
export function monthGrid(first: Day): Day[] {
  const start = mondayOf(first);
  const next = firstOf(shiftDay(first, 31));
  const days = Array.from({ length: 42 }, (_, i) => shiftDay(start, i));
  return days.filter((day) => mondayOf(day) < next);
}

/** The next seven days in one row; the month title opens the full calendar. "" means no day yet. */
export function DayPicker({ value, today, onChange }: { value: Day | ""; today: Day; onChange: (day: Day | "") => void }) {
  // An overdue day has no place in the row, so the row starts at today; a far day starts its own row.
  const home = value > shiftDay(today, 6) ? value : today;
  const [start, setStart] = useState<Day>(home);
  const [month, setMonth] = useState(false);
  const days = month ? monthGrid(start) : Array.from({ length: 7 }, (_, i) => shiftDay(start, i));
  const step = (by: 1 | -1) => {
    const next = month ? firstOf(shiftDay(start, by > 0 ? 31 : -1)) : shiftDay(start, by * 7);
    setStart(!month && next < today ? today : next);
  };

  return <div role="group" aria-label="Ngày làm" className={styles.days}>
    <div className={styles.daysHead}>
      <button type="button" className={styles.month} aria-expanded={month} onClick={() => { setMonth(!month); setStart(month ? home : firstOf(start)); }}>
        <CalendarDays size={17} aria-hidden="true" />Tháng {Number(start.slice(5, 7))}{start.slice(0, 4) !== today.slice(0, 4) && `, ${start.slice(0, 4)}`}<ChevronDown size={15} aria-hidden="true" />
      </button>
      <button type="button" className={styles.later} aria-pressed={!value} onClick={() => onChange(value ? "" : today)}>Để sau</button>
      <button type="button" className={styles.arrow} aria-label={month ? "Tháng trước" : "Bảy ngày trước"} disabled={start <= (month ? firstOf(today) : today)} onClick={() => step(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <button type="button" className={styles.arrow} aria-label={month ? "Tháng sau" : "Bảy ngày sau"} onClick={() => step(1)}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
    <div className={styles.dayGrid}>
      {month && WEEK.map((day) => <span key={day} aria-hidden="true">{weekdayName(day)}</span>)}
      {days.map((day) => {
        const near = relativeDay(day, today);
        const full = formatDay(day, { weekday: "long", day: "numeric", month: "numeric" });
        return <button key={day} type="button" className={styles.pick} aria-pressed={day === value} aria-current={day === today ? "date" : undefined}
          aria-label={near.startsWith("H") || near.startsWith("N") ? `${near}, ${full}` : full} disabled={day < today}
          data-outside={(month && day.slice(0, 7) !== start.slice(0, 7)) || undefined} onClick={() => onChange(day)}>
          {!month && <span>{day === today ? "Nay" : day === shiftDay(today, 1) ? "Mai" : weekdayName(weekdayOf(day))}</span>}
          <b>{Number(day.slice(8))}</b>
        </button>;
      })}
    </div>
    {value && value < today && <p className={styles.muted}>Đang hẹn {relativeDay(value, today).toLowerCase()}, chọn ngày mới để dời.</p>}
  </div>;
}
