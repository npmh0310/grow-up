import styles from "./Runner.module.css";

/** Full-screen wait: the header's mountain as a whole screen, with Ginger running toward the flag. */
export function Runner() {
  return <div className={styles.wrap} role="status">
    <span className="visually-hidden">Đang tải</span>
    <div className={styles.scene} aria-hidden="true">
      <span className={styles.summit} />
      <Hills className={styles.far} d="M0 70C60 70 90 24 150 24S240 62 300 62 390 38 430 38 540 70 600 70" />
      <Hills className={styles.near} d="M0 52C80 52 110 20 190 20S330 58 400 58 520 52 600 52" />
      <span className={styles.ground}><span className={styles.trail} /></span>
      <span className={styles.shadow} />
      <span className={styles.cat} />
      <Hills className={styles.front} d="M0 46C70 46 120 14 200 14S330 60 410 60 530 46 600 46" />
    </div>
  </div>;
}

/** Drawn twice side by side, so moving by half its width repeats without a seam. */
function Hills({ className, d }: { className: string; d: string }) {
  return <svg className={`${styles.hills} ${className}`} viewBox="0 0 1200 120" preserveAspectRatio="none">
    {[0, 600].map((x) => <path key={x} transform={`translate(${x})`} d={`${d}V120H0z`} />)}
  </svg>;
}
