import { connection } from "next/server";
import { dailyQuote } from "@/lib/dailyQuote";
import styles from "./Home.module.css";

export async function DailyQuote() {
  await connection(); // the date is read per request, not at build time
  const { text, from } = dailyQuote();
  return <figure className={styles.quote} aria-label="Câu nói hôm nay">
    <blockquote>“{text}”</blockquote>
    <figcaption>{from}</figcaption>
  </figure>;
}
