"use client";

import * as RadixMenu from "@radix-ui/react-dropdown-menu";
import type { ComponentProps, ReactNode } from "react";
import styles from "./Dialog.module.css";

/** Root. Use controlled `open`/`onOpenChange` only when needed. */
export const DropdownMenu = RadixMenu.Root;

/** Wrap the trigger Button: <DropdownMenuTrigger asChild><Button>…</Button></DropdownMenuTrigger>. */
export const DropdownMenuTrigger = RadixMenu.Trigger;

export function DropdownMenuContent({
  className,
  sideOffset = 6,
  align = "end",
  collisionPadding = 16,
  ...rest
}: ComponentProps<typeof RadixMenu.Content>) {
  return (
    <RadixMenu.Portal>
      <RadixMenu.Content
        {...rest}
        sideOffset={sideOffset}
        align={align}
        collisionPadding={collisionPadding}
        className={[styles.menu, className].filter(Boolean).join(" ")}
      />
    </RadixMenu.Portal>
  );
}

export interface DropdownMenuItemProps extends Omit<ComponentProps<typeof RadixMenu.Item>, "children"> {
  icon?: ReactNode;
  /** Second line, e.g. "Chưa khả dụng". */
  hint?: ReactNode;
  tone?: "default" | "danger";
  children: ReactNode;
}

/**
 * Menu row. Handle the action in `onSelect`. For navigation pass `asChild` with a single <Link>
 * child (icon/hint are ignored then).
 */
export function DropdownMenuItem({ icon, hint, tone = "default", className, children, asChild, ...rest }: DropdownMenuItemProps) {
  const cls = [styles.menuItem, tone === "danger" && styles.menuItemDanger, className].filter(Boolean).join(" ");
  if (asChild) {
    return (
      <RadixMenu.Item {...rest} asChild className={cls}>
        {children}
      </RadixMenu.Item>
    );
  }
  return (
    <RadixMenu.Item {...rest} className={cls}>
      {icon && <span aria-hidden="true">{icon}</span>}
      <span className={styles.menuItemText}>
        <span>{children}</span>
        {hint && <span className={styles.menuItemHint}>{hint}</span>}
      </span>
    </RadixMenu.Item>
  );
}

export function DropdownMenuLabel({ className, ...rest }: ComponentProps<typeof RadixMenu.Label>) {
  return <RadixMenu.Label {...rest} className={[styles.menuLabel, className].filter(Boolean).join(" ")} />;
}

export function DropdownMenuSeparator({ className, ...rest }: ComponentProps<typeof RadixMenu.Separator>) {
  return <RadixMenu.Separator {...rest} className={[styles.menuSeparator, className].filter(Boolean).join(" ")} />;
}
