"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import rows from "@/components/ui/Rows.module.css";
import { keyboardLike } from "@/lib/device";
import { readTheme, saveTheme, THEME_KEY } from "@/lib/theme";
import styles from "./ProfileSheet.module.css";

const OPTIONS = [["light", "Sáng", Sun], ["dark", "Tối", Moon], ["system", "Theo máy", Monitor]] as const;
const subscribe = (change: () => void) => {
  for (const event of [THEME_KEY, "storage"]) window.addEventListener(event, change);
  return () => { for (const event of [THEME_KEY, "storage"]) window.removeEventListener(event, change); };
};

export function ThemePicker() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system");
  return <section aria-labelledby="theme-title">
    <h2 id="theme-title" className={styles.label}>Giao diện</h2>
    <div className={`${rows.segments} ${styles.theme}`} role="group" aria-labelledby="theme-title">
      {OPTIONS.map(([value, label, Icon]) => <button key={value} type="button" className={rows.segment} aria-pressed={theme === value} onClick={() => { saveTheme(value); void keyboardLike(value); }}>
        <Icon size={15} aria-hidden="true" />{label}
      </button>)}
    </div>
  </section>;
}
