"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import type { ReactNode, RefObject } from "react";
import { IconButton } from "./Button";
import styles from "./Dialog.module.css";

interface BaseProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Element that opens the dialog (rendered with asChild). Focus returns to it on close. */
  trigger?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  /** Hide the title visually (still read by screen readers). */
  hideTitle?: boolean;
  children?: ReactNode;
  /** Action row, e.g. Cancel + primary Button. */
  footer?: ReactNode;
  /**
   * false = Escape and outside click do nothing (use while there are unsaved changes or a request runs);
   * the close button is also hidden, so give the footer an explicit way out.
   */
  dismissible?: boolean;
  /** Where focus goes on close when there is no `trigger` (e.g. dialog opened from a menu item). */
  finalFocusRef?: RefObject<HTMLElement | null>;
  className?: string;
}

export interface DialogProps extends BaseProps {
  size?: "md" | "wide";
}

export interface SheetProps extends BaseProps {
  side?: "left" | "right" | "bottom";
}

function Surface({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  hideTitle,
  children,
  footer,
  dismissible = true,
  finalFocusRef,
  className,
  contentClassName,
}: BaseProps & { contentClassName: string }) {
  const block = (event: Event) => {
    if (!dismissible) event.preventDefault();
  };
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={styles.overlay} />
        <RadixDialog.Content
          className={[styles.content, contentClassName, className].filter(Boolean).join(" ")}
          onEscapeKeyDown={block}
          onPointerDownOutside={block}
          onInteractOutside={block}
          onOpenAutoFocus={(event) => {
            // React's autoFocus loses to a parent dialog's focus trap when sheets stack, so honour data-autofocus here.
            const target = (event.currentTarget as HTMLElement).querySelector<HTMLElement>("[data-autofocus]");
            if (target) {
              event.preventDefault();
              target.focus();
            }
          }}
          onCloseAutoFocus={(event) => {
            if (finalFocusRef?.current) {
              event.preventDefault();
              finalFocusRef.current.focus();
            }
          }}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <div className={styles.header}>
            <div className={[styles.headerText, hideTitle && "visually-hidden"].filter(Boolean).join(" ")}>
              <RadixDialog.Title className={styles.title}>{title}</RadixDialog.Title>
              {description && (
                <RadixDialog.Description className={styles.description}>{description}</RadixDialog.Description>
              )}
            </div>
            {dismissible && (
              <RadixDialog.Close asChild>
                <IconButton label="Đóng" icon={<X />} className={styles.close} />
              </RadixDialog.Close>
            )}
          </div>
          {children && <div className={styles.body}>{children}</div>}
          {footer && <div className={styles.footer}>{footer}</div>}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** Modal dialog: focus trapped inside, background inert, Escape closes when `dismissible`. Phone: bottom sheet. */
export function Dialog({ size = "md", ...props }: DialogProps) {
  return <Surface {...props} contentClassName={[styles.dialog, size === "wide" && styles.wide].filter(Boolean).join(" ")} />;
}

/** Edge-anchored modal panel (drawer). Same focus rules as Dialog. */
export function Sheet({ side = "right", ...props }: SheetProps) {
  return <Surface {...props} contentClassName={[styles.sheet, styles[side]].join(" ")} />;
}

/** Wrap any button with this to close the surrounding Dialog/Sheet: <DialogClose asChild><Button/></DialogClose>. */
export const DialogClose = RadixDialog.Close;
