import { BookOpen, CalendarClock, Droplet, Dumbbell, Flame, Flower2, Footprints, Guitar, Moon, PenLine, Ruler, Salad, Sprout, Target, Timer, type LucideIcon } from "lucide-react";

/** Thin line icons. Habits store the emoji, so saved data and backups stay readable without them. */
const icons: Record<string, LucideIcon> = {
  "🌱": Sprout, "🚶": Footprints, "🏃": Timer, "💪": Dumbbell, "🧘": Flower2, "💧": Droplet, "📖": BookOpen, "✍️": PenLine,
  "🎯": Target, "😴": Moon, "🥗": Salad, "🎸": Guitar, "🔥": Flame, "📏": Ruler, "🗓️": CalendarClock,
};

/** Decorative: the text beside it carries the meaning. An emoji outside the set is shown as it is. */
export function ItemIcon({ icon, size = 20 }: { icon: string; size?: number }) {
  const Icon = icons[icon];
  return Icon
    ? <Icon size={size} strokeWidth={1.7} aria-hidden="true" style={{ display: "inline-block", flex: "none", verticalAlign: "-0.15em", ...(icon === "🔥" && { color: "#d9730d", fill: "var(--color-highlight)" }) }} />
    : <span aria-hidden="true">{icon}</span>;
}
