"use client";

import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode, Ref } from "react";
import styles from "./Button.module.css";

export type ButtonVariant = "primary" | "secondary" | "soft" | "ghost" | "danger" | "highlight";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "md" | "sm";
  /** Shows a spinner, sets aria-busy and blocks further clicks (no double submit). */
  loading?: boolean;
  /** Text read while loading, e.g. "Đang lưu…". Defaults to the children. */
  loadingLabel?: string;
  fullWidth?: boolean;
  ref?: Ref<HTMLButtonElement>;
}

export function buttonClassName({
  variant = "primary",
  size = "md",
  fullWidth,
  loading,
  className,
}: Pick<ButtonProps, "variant" | "size" | "fullWidth" | "loading" | "className">) {
  return [
    styles.button,
    styles[variant],
    size === "sm" && styles.small,
    fullWidth && styles.fullWidth,
    loading && styles.loading,
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  loadingLabel,
  fullWidth,
  className,
  disabled,
  type = "button",
  onClick,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      {...rest}
      type={type}
      className={buttonClassName({ variant, size, fullWidth, loading, className })}
      // Loading uses aria-disabled (not disabled) so focus stays on the button while it works.
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={(event) => {
        if (loading) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
    >
      {loading && <span className={styles.spinner} aria-hidden="true" />}
      {loading && loadingLabel ? loadingLabel : children}
    </button>
  );
}

export interface IconButtonProps extends Omit<ButtonProps, "children" | "loadingLabel" | "fullWidth"> {
  /** Accessible name; also shown as the native tooltip. */
  label: string;
  icon: ReactNode;
}

export function IconButton({ label, icon, variant = "ghost", className, title, ...rest }: IconButtonProps) {
  return (
    <Button
      {...rest}
      variant={variant}
      aria-label={label}
      title={title ?? label}
      className={[styles.icon, className].filter(Boolean).join(" ")}
    >
      {icon}
    </Button>
  );
}

export type TextLinkProps = ComponentProps<typeof Link>;

/** In-app link styled as text. Use plain <a> for external URLs. */
export function TextLink({ className, ...rest }: TextLinkProps) {
  return <Link {...rest} className={[styles.textLink, className].filter(Boolean).join(" ")} />;
}
