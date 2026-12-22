"use client";

import { Bell, CalendarCheck, House, LogIn, LogOut, Plus, Settings, CalendarRange, Mountain, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { useDailyActivity } from "@/components/activity/DailyActivity";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  buttonClassName,
  Sheet,
} from "@/components/ui";
import { FeedbackDialog } from "@/components/feedback/FeedbackDialog";
import { Breadcrumb, type BreadcrumbItem } from "./Breadcrumb";
import { Logo } from "./Logo";
import { isActive, navGroups } from "./nav";
import styles from "./AppShell.module.css";

export interface AppShellProps {
  /** Shown in the top bar (hidden on phones; the page's PageHeader carries the title there). */
  breadcrumb?: BreadcrumbItem[];
  children: ReactNode;
}


/**
 * App frame: skip link, sidebar (≥1024px), top bar with avatar menu,
 * five direct actions (<768px), demo account menu, notifications and "Ghi nhanh".
 * Render the page's PageHeader + content as children.
 */
export function AppShell({ breadcrumb = [], children }: AppShellProps) {
  const pathname = usePathname();
  const { setAddTaskOpen } = useDailyActivity();
  const [navOpen, setNavOpen] = useState(false);
  const avatarButton = useRef<HTMLButtonElement>(null);

  const closeNav = () => setNavOpen(false);
  const openNav = () => setNavOpen(true);


  return (
    <>
      <a href="#main" className={styles.skipLink}>
        Bỏ qua điều hướng
      </a>

      <aside className={styles.sidebar} aria-label="Thanh bên">
        <div className={styles.sidebarHead}>
          <Logo height={25} />
        </div>
        <div className={styles.sidebarScroll}>
          <NavLinks pathname={pathname} label="Điều hướng chính" />
        </div>
        <div className={styles.sidebarFoot}>
          <AccountMenu side="top" align="start" />
        </div>
      </aside>

      <div className={styles.frame}>
        <header className={`${styles.topbar} ${styles.onAccent}`}>
          <Logo variant="symbol" height={40} className={`${styles.topbarLogo} ${breadcrumb.length > 1 ? styles.hideOnMobile : ""}`} />
          {/* Phones: app-bar title; the page's own h1 stays for screen readers. */}
          {breadcrumb.length > 1 && <span className={styles.topbarTitle} aria-hidden="true">{breadcrumb.at(-1)!.label}</span>}
          <div className={styles.topbarCrumbs}>
            <Breadcrumb items={breadcrumb} />
          </div>
          <div className={styles.topbarActions}>
            <QuickCapture />
            {SHOW_NOTIFICATIONS && <NotificationsMenu />}
            <button ref={avatarButton} type="button" className={styles.avatarMenu}
              aria-label="Mở menu cá nhân" aria-haspopup="dialog"
              aria-expanded={navOpen} onClick={openNav}>
              <span className={styles.avatar}><UserRound size={18} aria-hidden="true" /></span>
            </button>
          </div>
        </header>

        <main id="main" tabIndex={-1} className={styles.main}>
          {children}
        </main>
      </div>

      <nav className={styles.mobileNav} aria-label="Điều hướng nhanh">
        <Link href="/" className={styles.mobileItem} aria-current={pathname === "/" ? "page" : undefined}>
          <span className={styles.mobileGlyph}><House aria-hidden="true" /></span>
          <span className={styles.mobileLabel}>Trang chủ</span>
        </Link>
        <Link href="/preview/today" className={styles.mobileItem}
          aria-current={pathname === "/preview/today" ? "page" : undefined}>
          <span className={styles.mobileGlyph}><CalendarCheck aria-hidden="true" /></span>
          <span className={styles.mobileLabel}>Hôm nay</span>
        </Link>
        <button type="button" className={`${styles.mobileItem} ${styles.mobileCapture}`} onClick={() => setAddTaskOpen(true)}>
          <Image src="/brand/nav-plus.webp" alt="" width={56} height={84} className={styles.captureGlyph} priority />
          <span className={styles.mobileLabel}>Thêm việc</span>
        </button>
        <Link href="/preview/year" className={styles.mobileItem}
          aria-current={pathname === "/preview/year" ? "page" : undefined}>
          <span className={styles.mobileGlyph}><CalendarRange aria-hidden="true" /></span>
          <span className={styles.mobileLabel}>Năm nay</span>
        </Link>
        <Link href="/preview/life" className={styles.mobileItem}
          aria-current={pathname === "/preview/life" ? "page" : undefined}>
          <span className={styles.mobileGlyph}><Mountain aria-hidden="true" /></span>
          <span className={styles.mobileLabel}>Cuộc đời</span>
        </Link>
      </nav>

      <Sheet
        side="right"
        open={navOpen}
        onOpenChange={setNavOpen}
        title="Điều hướng"
        finalFocusRef={avatarButton}
      >
        <div className={styles.drawerNav}>
          <NavLinks pathname={pathname} label="Điều hướng chính" onNavigate={closeNav} />
        </div>
        <div className={styles.drawerSection}>
          <FeedbackDialog />
        </div>
        <div className={styles.drawerSection}>
          <AccountMenu side="top" align="start" />
        </div>
      </Sheet>


    </>
  );
}

function NavLinks({ pathname, label, onNavigate }: { pathname: string | null; label: string; onNavigate?: () => void }) {
  return (
    <nav aria-label={label}>
      {navGroups.filter((group) => group.label !== "Bản xem thử" && group.items.some((item) => item.href)).map((group) => (
        <div key={group.label} className={styles.navGroup}>
          <p className={styles.navGroupLabel}>{group.label}</p>
          <ul className={styles.navList}>
            {group.items.filter((item) => item.href).map((item) => {
              const Icon = item.icon;
              return (
                <li key={item.label}>
                  <Link href={item.href!} className={styles.navItem}
                    aria-current={isActive(item, pathname) ? "page" : undefined} onClick={onNavigate}>
                    <Icon aria-hidden="true" />{item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <details className={styles.upcoming}>
        <summary>Tiện ích xem thử</summary>
        <ul className={styles.navList}>{navGroups.find((group) => group.label === "Bản xem thử")?.items.map((item) => <li key={item.label}><Link href={item.href!} className={styles.navItem} aria-current={isActive(item, pathname) ? "page" : undefined} onClick={onNavigate}>{item.label}</Link></li>)}</ul>
      </details>
      <details className={styles.upcoming}>
        <summary>Sắp có</summary>
        <p>Các module này chưa khả dụng trong bản xem thử.</p>
        <ul className={styles.navList}>
          {navGroups.flatMap((group) => group.items).filter((item) => !item.href).map((item) => {
            const Icon = item.icon;
            return <li key={item.label}><span className={`${styles.navItem} ${styles.navItemOff}`} aria-disabled="true">
              <Icon aria-hidden="true" />{item.label}
            </span></li>;
          })}
        </ul>
      </details>
    </nav>
  );
}

function AccountMenu({
  side,
  align,
}: {
  side: "top" | "bottom";
  align: "start" | "end";
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={styles.account}
        >
          <span className={styles.avatar} aria-hidden="true">
            <UserRound size={18} />
          </span>
          <span className={styles.accountText}>
            <span>Tài khoản demo</span>
            <span className={styles.accountMeta}>Chưa đăng nhập</span>
          </span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align={align}>
        <DropdownMenuLabel>Tài khoản demo — chưa có phiên đăng nhập</DropdownMenuLabel>
        <DropdownMenuItem icon={<UserRound />} hint="Chưa khả dụng" disabled>
          Hồ sơ
        </DropdownMenuItem>
        <DropdownMenuItem icon={<Settings />} hint="Chưa khả dụng" disabled>
          Cài đặt
        </DropdownMenuItem>
        <DropdownMenuItem icon={<LogOut />} hint="Chưa có phiên để đăng xuất" disabled>
          Đăng xuất
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/preview/auth/login">
            <LogIn aria-hidden="true" />
            Xem màn hình đăng nhập
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Hidden until reminders exist: an empty bell only adds noise.
const SHOW_NOTIFICATIONS = false;

function NotificationsMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton label="Thông báo" icon={<Bell />} />
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuLabel>Thông báo</DropdownMenuLabel>
        <p className={styles.popoverBody}>Chưa có thông báo. Nhắc việc sẽ xuất hiện ở đây khi được dựng.</p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function QuickCapture() {
  const { setAddTaskOpen } = useDailyActivity();
  return <button type="button" className={buttonClassName({ variant: "secondary", className: styles.hideOnMobile })} onClick={() => setAddTaskOpen(true)}>
    <Plus aria-hidden="true" size={18} />Thêm việc
  </button>;
}
