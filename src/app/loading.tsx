import Image from "next/image";
import styles from "./loading.module.css";

/** App-wide route loading: Ginger bounces while the next screen streams in. */
export default function Loading() {
  return <div className={styles.wrap} role="status" aria-live="polite">
    <Image src="/brand/mascot-cheer.webp" width={512} height={512} alt="" unoptimized priority className={styles.cat} />
    <span className={styles.shadow} aria-hidden="true" />
    <p className={styles.label}>Đang tải<span aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></p>
  </div>;
}
