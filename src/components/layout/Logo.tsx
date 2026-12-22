import Image from "next/image";
import Link from "next/link";
import styles from "./Logo.module.css";

export interface LogoProps {
  /** "full" = symbol + wordmark; "symbol" for tight spaces. */
  variant?: "full" | "symbol";
  /** Rendered height in px. */
  height?: number;
  /** Link target; pass null to render without a link. */
  href?: string | null;
  className?: string;
}

/** Brand mark: Ginger the cat (public/brand, made with Codex image generation) + wordmark in the app font. */
export function Logo({ variant = "full", height = 32, href = "/", className }: LogoProps) {
  const img = (
    <span className={styles.logo} style={{ fontSize: height * 0.62 }}>
      <Image src="/brand/grow-up-symbol.webp" alt={variant === "full" ? "" : "Grow Up"}
        width={height} height={height} unoptimized priority />
      {variant === "full" && <span className={styles.word}>grow up</span>}
    </span>
  );
  if (href === null) return <span className={className}>{img}</span>;
  return (
    <Link href={href} className={[styles.link, className].filter(Boolean).join(" ")} aria-label="Grow Up — trang đầu">
      {img}
    </Link>
  );
}
