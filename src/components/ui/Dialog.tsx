"use client";

import * as RadixDialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useRef, type PointerEvent, type ReactNode, type RefObject } from "react";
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
  swipe,
}: BaseProps & { contentClassName: string; /** Closes by pulling down on phones. */ swipe?: boolean }) {
  const block = (event: Event) => {
    if (!dismissible) event.preventDefault();
  };
  // Phones: pull the top of the sheet down to close it, like a native one. The grabber is hidden where the dialog is centred.
  const closer = useRef<HTMLButtonElement>(null);
  const from = useRef<number | null>(null);
  const pulled = (event: PointerEvent<HTMLElement>) => Math.max(0, event.clientY - (from.current ?? event.clientY));
  const drop = (event: PointerEvent<HTMLElement>) => {
    const far = pulled(event) > 80;
    from.current = null;
    if (far) closer.current?.click();
    else event.currentTarget.parentElement!.style.transform = "";
  };
  const pull = !swipe || !dismissible ? {} : {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if ((event.target as Element).closest("button") || !matchMedia("(max-width: 767.98px)").matches) return;
      from.current = event.clientY;
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => { if (from.current !== null) event.currentTarget.parentElement!.style.transform = `translateY(${pulled(event)}px)`; },
    onPointerUp: drop,
    onPointerCancel: drop,
  };
  // Touching the toast is not leaving the dialog.
  const outside = (event: CustomEvent<{ originalEvent: Event }>) => {
    if (!dismissible || (event.detail.originalEvent.target as Element | null)?.closest?.("[data-toast]")) event.preventDefault();
  };
  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      {trigger && <RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>}
      <RadixDialog.Portal>
        <RadixDialog.Overlay className={styles.overlay} />
        <RadixDialog.Content
          className={[styles.content, contentClassName, className].filter(Boolean).join(" ")}
          onEscapeKeyDown={block}
          onPointerDownOutside={outside}
          onInteractOutside={outside}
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
              // The opener may be gone (e.g. its row was deleted from the sheet); keep the keyboard on the page.
              const opener = finalFocusRef.current;
              (opener.isConnected ? opener : document.getElementById("main"))?.focus({ preventScroll: true });
            }
          }}
          {...(description ? {} : { "aria-describedby": undefined })}
        >
          <div className={styles.header} data-swipe={(swipe && dismissible) || undefined} {...pull}>
            <div className={[styles.headerText, hideTitle && "visually-hidden"].filter(Boolean).join(" ")}>
              <RadixDialog.Title className={styles.title}>{title}</RadixDialog.Title>
              {description && (
                <RadixDialog.Description className={styles.description}>{description}</RadixDialog.Description>
              )}
            </div>
            {dismissible && (
              <RadixDialog.Close asChild>
                <IconButton ref={closer} label="Đóng" icon={<X />} className={styles.close} />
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
  return <Surface {...props} swipe contentClassName={[styles.dialog, size === "wide" && styles.wide].filter(Boolean).join(" ")} />;
}

/** Edge-anchored modal panel (drawer). Same focus rules as Dialog. */
export function Sheet({ side = "right", ...props }: SheetProps) {
  return <Surface {...props} contentClassName={[styles.sheet, styles[side]].join(" ")} />;
}

/** Wrap any button with this to close the surrounding Dialog/Sheet: <DialogClose asChild><Button/></DialogClose>. */
export const DialogClose = RadixDialog.Close;
