import { connection } from "next/server";
import { getDailyQuote } from "@/lib/dailyQuote";
import styles from "./Home.module.css";

export async function DailyQuote() {
  await connection();
  const quote = await getDailyQuote();
  return <aside className={styles.quote} aria-label="Câu tiếp năng lượng">
    <blockquote cite={quote.source}>“{quote.text}.”</blockquote>
    {quote.offline && <span className={styles.fallback}>bộ dự phòng</span>}
  </aside>;
}
