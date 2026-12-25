"use client";

import { useId, useSyncExternalStore } from "react";
import { COLORS, INNER, OUTER } from "./flamePath";

const query = () => typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
const watch = (changed: () => void) => { const media = query(); media?.addEventListener("change", changed); return () => media?.removeEventListener("change", changed); };

/** The streak flame. Its colour is the level (0 is out, grey and still). Decorative: say the number of days beside it. */
export function Flame({ level, size, still, className }: { level: number; size: number; /** Does not burn, for rows of small ones. */ still?: boolean; className?: string }) {
  const id = useId();
  const calm = useSyncExternalStore(watch, () => query()?.matches ?? false, () => true);
  const [top, bottom, innerTop, innerBottom] = COLORS[level];
  const burn = level > 0 && !still && !calm;
  const move = (frames: string[]) => burn && <animate attributeName="d" values={frames.join(";")} dur="1.3s" repeatCount="indefinite" />;
  return <svg viewBox="0 0 100 118" width={size} height={size * 1.18} overflow="visible" className={className} aria-hidden="true" data-level={level}>
    <defs>
      <linearGradient id={`${id}a`} x1=".6" y1="0" x2=".4" y2="1"><stop offset=".1" stopColor={top} /><stop offset=".95" stopColor={bottom} /></linearGradient>
      <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={innerTop} /><stop offset="1" stopColor={innerBottom} /></linearGradient>
    </defs>
    {burn && size >= 36 && [[24, "0s"], [74, "-1.1s"]].map(([x, begin]) => <circle key={x} cx={x} cy="38" r="0" fill={bottom}>
      <animate attributeName="cy" values="40;8" dur="2s" begin={begin as string} repeatCount="indefinite" /><animate attributeName="r" values="0;2.4;0" dur="2s" begin={begin as string} repeatCount="indefinite" />
    </circle>)}
    <path d={OUTER[0]} fill={`url(#${id}a)`}>{move(OUTER)}</path>
    <path d={INNER[0]} fill={`url(#${id}b)`}>{move(INNER)}</path>
  </svg>;
}
