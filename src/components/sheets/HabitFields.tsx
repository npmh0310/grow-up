import { ItemIcon } from "@/components/ui/ItemIcon";
import { weekdayName } from "@/store/model";
import styles from "./Sheets.module.css";

export const ICONS = ["🌱", "🚶", "🏃", "💪", "🧘", "💧", "📖", "✍️", "🎯", "😴", "🥗", "🎸"];
export const WEEK = [1, 2, 3, 4, 5, 6, 0];

export const NO_DAYS = "Chọn ít nhất một ngày trong tuần.";

export function IconPicker({ value, onChange }: { value: string; onChange: (icon: string) => void }) {
  const icons = ICONS.includes(value) ? ICONS : [value, ...ICONS];
  return <fieldset className={styles.group}>
    <legend>Biểu tượng</legend>
    <div className={styles.icons}>
      {icons.map((entry) => <button key={entry} type="button" className={styles.chip} aria-pressed={value === entry} aria-label={`Biểu tượng ${entry}`} onClick={() => onChange(entry)}><ItemIcon icon={entry} size={22} /></button>)}
    </div>
  </fieldset>;
}

export function WeekPicker({ value, onChange }: { value: number[]; onChange: (days: number[]) => void }) {
  return <div className={styles.week}>
    {WEEK.map((day) => <button key={day} type="button" className={styles.chip} aria-pressed={value.includes(day)}
        onClick={() => onChange(value.includes(day) ? value.filter((entry) => entry !== day) : [...value, day])}>{weekdayName(day)}</button>)}
  </div>;
}
