import type { HTMLAttributes, ReactNode } from "react";
import styles from "./Status.module.css";

export type Tone = "neutral" | "accent" | "success" | "warning" | "danger";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: Tone;
  /** Optional leading icon (aria-hidden). The text must carry the meaning, not the colour. */
  icon?: ReactNode;
}

export function Badge({ tone = "neutral", icon, className, children, ...rest }: BadgeProps) {
  return (
    <span {...rest} className={[styles.badge, styles[tone], className].filter(Boolean).join(" ")}>
      {icon && <span aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}

export interface ProgressBarProps {
  /** Visible label, also the accessible name. */
  label: ReactNode;
  value: number;
  max?: number;
  /** Visible value text; defaults to "value/max". Pass e.g. "60%" or "3/5 việc". */
  valueText?: string;
  /** Hide the label row visually (keep it for screen readers). */
  hideLabel?: boolean;
  className?: string;
}

export function ProgressBar({ label, value, max = 100, valueText, hideLabel, className }: ProgressBarProps) {
  const safeMax = max > 0 ? max : 1;
  const clamped = Math.min(Math.max(value, 0), safeMax);
  const percent = Math.round((clamped / safeMax) * 100);
  const text = valueText ?? `${clamped}/${max}`;
  return (
    <div className={[styles.progress, className].filter(Boolean).join(" ")}>
      <div className={[styles.progressHead, hideLabel && "visually-hidden"].filter(Boolean).join(" ")}>
        <span className={styles.progressLabel}>{label}</span>
        <span className={styles.progressValue}>{text}</span>
      </div>
      <div
        role="progressbar"
        aria-label={typeof label === "string" ? label : undefined}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={clamped}
        aria-valuetext={text}
        className={styles.track}
      >
        <div className={styles.bar} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}

/** Small percent ring; decorative unless `label` is given. */
export function ProgressRing({ percent, size = 44, label, children }: { percent: number; size?: number; label?: string; children?: ReactNode }) {
  return (
    <span className={styles.ring} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      style={{ width: size, height: size, ["--percent" as string]: `${Math.min(Math.max(percent, 0), 100)}%` }}>
      <span className={styles.ringInner}>{children}</span>
    </span>
  );
}
