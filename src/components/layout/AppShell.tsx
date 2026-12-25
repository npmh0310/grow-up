"use client";

import { Bell, ChevronLeft, LogIn, LogOut, Plus, Settings, UserRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
  buttonClassName,
} from "@/components/ui";
import { useStore } from "@/store/StoreProvider";
import { Breadcrumb, type BreadcrumbItem } from "./Breadcrumb";
import { Logo } from "./Logo";
import { ProfileSheet } from "./ProfileSheet";
import { isActive, navGroups, tabs, type NavItem, SHOW_PREVIEW } from "./nav";
import { useSettle } from "./useSettle";
import styles from "./AppShell.module.css";

export interface AppShellProps {
  /** With three or more, phones get a back link to the one before it. */
  breadcrumb?: BreadcrumbItem[];
  children: ReactNode;
}


/**
 * App frame: skip link, sidebar (≥1024px), top bar with avatar menu,
 * five labelled tabs (<768px), settings behind the avatar.
 * Render the page's PageHeader + content as children.
 */
export function AppShell({ breadcrumb = [], children }: AppShellProps) {
  const pathname = usePathname();
  const { openSheet } = useStore();
  const [navOpen, setNavOpen] = useState(false);
  const avatarButton = useRef<HTMLButtonElement>(null);
  useSettle();

  // On phones a main screen puts its title in the bar, beside the avatar; a child screen has a back button there.
  const parent = breadcrumb.length > 2 ? breadcrumb.at(-2) : undefined;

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
        {SHOW_ACCOUNT && <div className={styles.sidebarFoot}>
          <AccountMenu side="top" align="start" />
        </div>}
      </aside>

      <div className={styles.frame} data-child={!!parent || undefined}>
        <header className={`${styles.topbar} ${styles.onAccent}`}>
          {parent
            ? <Link href={parent.href!} className={styles.back} aria-label={`Về ${parent.label}`}><ChevronLeft size={24} aria-hidden="true" /></Link>
            : <Logo variant="symbol" height={40} className={styles.topbarLogo} />}
          <div className={styles.topbarCrumbs}>
            <Breadcrumb items={breadcrumb} />
          </div>
          <div className={styles.topbarActions}>
            <QuickCapture />
            {SHOW_NOTIFICATIONS && <NotificationsMenu />}
            <button ref={avatarButton} type="button" className={styles.avatarMenu}
              aria-label="Mở menu cá nhân" aria-haspopup="dialog"
              aria-expanded={navOpen} onClick={openNav}>
              <span className={styles.avatar}><Image src="/brand/grow-up-symbol.webp" alt="" width={44} height={44} /></span>
            </button>
          </div>
        </header>

        <main id="main" tabIndex={-1} className={styles.main}>
          {children}
        </main>
      </div>

      <nav className={styles.mobileNav} aria-label="Điều hướng nhanh">
        {tabs.slice(0, 2).map((item) => <Tab key={item.label} item={item} pathname={pathname} />)}
        <button type="button" className={`${styles.mobileItem} ${styles.mobileCapture}`} onClick={() => openSheet({ kind: "add" })}>
          <Image src="/brand/nav-plus.webp" alt="" width={56} height={84} className={styles.captureGlyph} priority />
          <span className={styles.mobileLabel}>Thêm</span>
        </button>
        {tabs.slice(2).map((item) => <Tab key={item.label} item={item} pathname={pathname} />)}
      </nav>

      <ProfileSheet open={navOpen} onOpenChange={setNavOpen} opener={avatarButton}
        nav={<NavLinks pathname={pathname} label="Điều hướng chính" onNavigate={closeNav} />} />
    </>
  );
}

function Tab({ item, pathname }: { item: NavItem; pathname: string | null }) {
  const Icon = item.icon;
  // Fetched ahead in full, so changing tab shows no wait.
  return <Link href={item.href!} prefetch className={styles.mobileItem} aria-current={isActive(item, pathname) ? "page" : undefined}>
    <span className={styles.mobileGlyph}><Icon aria-hidden="true" /></span>
    <span className={styles.mobileLabel}>{item.label}</span>
  </Link>;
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
                  <Link href={item.href!} prefetch className={styles.navItem}
                    aria-current={isActive(item, pathname) ? "page" : undefined} onClick={onNavigate}>
                    <Icon aria-hidden="true" />{item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      {SHOW_PREVIEW && <details className={styles.upcoming}>
        <summary>Tiện ích xem thử</summary>
        <ul className={styles.navList}>{navGroups.find((group) => group.label === "Bản xem thử")?.items.map((item) => <li key={item.label}><Link href={item.href!} className={styles.navItem} aria-current={isActive(item, pathname) ? "page" : undefined} onClick={onNavigate}>{item.label}</Link></li>)}</ul>
      </details>}
      {SHOW_UPCOMING && <details className={styles.upcoming}>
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
      </details>}
    </nav>
  );
}

// Hidden until sign-in exists; the auth screens stay reachable at /preview.
const SHOW_ACCOUNT = false;
// Modules without a screen yet.
const SHOW_UPCOMING = false;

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
  const { openSheet } = useStore();
  return <button type="button" className={buttonClassName({ variant: "secondary", className: styles.hideOnMobile })} onClick={() => openSheet({ kind: "add" })}>
    <Plus aria-hidden="true" size={18} />Thêm
  </button>;
}
