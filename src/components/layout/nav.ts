import {
  CalendarCheck,
  BookOpen,
  CheckSquare,
  History,
  House,
  Lightbulb,
  Mountain,
  Repeat,
  CalendarRange,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  icon: LucideIcon;
  /** Only set for routes that exist. Items without href render as "Chưa khả dụng" (no link, no tab stop). */
  href?: string;
  /** Route prefix that marks the item active (defaults to href). */
  match?: string;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const navGroups: NavGroup[] = [
  {
    label: "Hằng ngày",
    items: [
      { label: "Trang chủ", icon: House, href: "/" },
      { label: "Hôm nay", icon: CalendarCheck, href: "/hom-nay" },
      { label: "Công việc", icon: CheckSquare },
      { label: "Thói quen", icon: Repeat },
    ],
  },
  {
    label: "Hướng đi",
    items: [
      { label: "Năm nay", icon: CalendarRange, href: "/nam-nay" },
      { label: "100 điều", icon: Mountain, href: "/100-dieu" },
    ],
  },
  {
    label: "Ghi chép",
    items: [
      { label: "Kho ý tưởng", icon: Lightbulb },
      { label: "Nhật ký", icon: BookOpen },
      { label: "Nhìn lại tuần", icon: History, href: "/nhin-lai-tuan" },
    ],
  },
  {
    label: "Cùng nhau",
    items: [{ label: "Bạn bè", icon: Users, href: "/ban-be" }],
  },
];

/** Phone tab bar, two on each side of the add button. */
export const tabs = ["Trang chủ", "Hôm nay", "Năm nay", "100 điều"].map((label) => navGroups.flatMap((group) => group.items).find((item) => item.label === label)!);

export function isActive(item: NavItem, pathname: string | null) {
  const base = item.match ?? item.href;
  if (!base || !pathname) return false;
  if (base === "/") return pathname === base;
  return pathname === base || pathname.startsWith(`${base}/`);
}
