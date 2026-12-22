import {
  BookOpen,
  CalendarCheck,
  CheckSquare,
  History,
  House,
  Lightbulb,
  LayoutGrid,
  ListChecks,
  Mountain,
  Repeat,
  CalendarRange,
  UserRound,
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
      { label: "Hôm nay", icon: CalendarCheck, href: "/preview/today" },
      { label: "Công việc", icon: CheckSquare },
      { label: "Thói quen", icon: Repeat },
    ],
  },
  {
    label: "Hướng đi",
    items: [
      { label: "Năm nay", icon: CalendarRange, href: "/preview/year" },
      { label: "Cuộc đời", icon: Mountain, href: "/preview/life" },
    ],
  },
  {
    label: "Ghi chép",
    items: [
      { label: "Kho ý tưởng", icon: Lightbulb },
      { label: "Nhật ký", icon: BookOpen },
      { label: "Nhìn lại", icon: History },
    ],
  },
  {
    label: "Cùng nhau",
    items: [{ label: "Nhóm", icon: Users }],
  },
  {
    label: "Bản xem thử",
    items: [
      { label: "Các màn hình xem thử", icon: LayoutGrid, href: "/preview", match: "/preview" },
      { label: "Thành phần giao diện", icon: LayoutGrid, href: "/preview/components" },
      { label: "Màn hình tài khoản", icon: UserRound, href: "/preview/auth/login", match: "/preview/auth" },
    ],
  },
];

export const quickCaptureOptions = [
  { label: "Công việc", icon: ListChecks },
  { label: "Ý tưởng", icon: Lightbulb },
  { label: "Nhật ký", icon: BookOpen },
] as const;

export function isActive(item: NavItem, pathname: string | null) {
  const base = item.match ?? item.href;
  if (!base || !pathname) return false;
  if (base === "/" || base === "/preview") return pathname === base;
  return pathname === base || pathname.startsWith(`${base}/`);
}
