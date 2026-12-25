"use client";

import { Bell, LogIn, LogOut, Settings, UserRound } from "lucide-react";
import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  IconButton,
} from "@/components/ui";
import styles from "./AppShell.module.css";

/* Switched on in AppShell by SHOW_ACCOUNT and SHOW_NOTIFICATIONS. */

export function AccountMenu({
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
          <Link href="/login">
            <LogIn aria-hidden="true" />
            Đăng nhập
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function NotificationsMenu() {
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
