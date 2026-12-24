import { dayMark, type DayMark, type Habit } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import styles from "./Sheets.module.css";

const LEGEND: [DayMark, string][] = [["done", "Đã làm"], ["missed", "Bỏ lỡ"], ["rest", "Ngày nghỉ"], ["paused", "Tạm dừng"]];

/** The last twelve months, this one at the bottom. */
export function HabitYear({ habit }: { habit: Habit }) {
  const { today } = useStore();
  const [year, month] = today.split("-").map(Number);
  const months = Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(year, month - 12 + i, 1)).toISOString().slice(0, 7));
  const count = habit.log.filter((day) => day >= `${months[0]}-01`).length;
  return <div>
    <div className={styles.year} role="img" aria-label={`Đã làm ${count} lần trong 12 tháng gần đây`}>
      {months.map((entry) => <div key={entry} className={styles.yearRow}>
        <span>T{Number(entry.slice(5))}</span>
        {Array.from({ length: new Date(Date.UTC(Number(entry.slice(0, 4)), Number(entry.slice(5)), 0)).getUTCDate() }, (_, i) =>
          <i key={i} className={styles.mark} data-mark={dayMark(habit, `${entry}-${String(i + 1).padStart(2, "0")}`, today)} />)}
      </div>)}
    </div>
    <ul role="list" className={styles.legend}>{LEGEND.map(([mark, label]) => <li key={mark}><i className={styles.mark} data-mark={mark} />{label}</li>)}</ul>
  </div>;
}
