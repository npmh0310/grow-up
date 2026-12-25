import Image from "next/image";
import styles from "./Friends.module.css";

/** A friend's first letter, or Ginger for the user. */
export function Face({ name, size }: { name?: string; size: number }) {
  if (!name) return <span className={styles.face} data-me style={{ width: size, height: size }}><Image src="/brand/grow-up-symbol.webp" alt="" width={size} height={size} /></span>;
  return <span className={styles.face} data-tone={[...name].reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % 3} style={{ width: size, height: size, fontSize: size * .38 }} aria-hidden="true">{[...name][0].toUpperCase()}</span>;
}
