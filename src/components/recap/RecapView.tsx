"use client";

import { ChevronLeft, ChevronRight, Share, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Illustration } from "@/components/ui";
import { Photo } from "@/components/ui/Photo";
import { formatNumber } from "@/store/model";
import { useStore } from "@/store/StoreProvider";
import { cardNumbers, drawCard } from "./card";
import { recapYear, yearStats, type YearStats } from "./yearStats";
import styles from "./Recap.module.css";

interface Slide { tone: "summit" | "teal" | "orange" | "cream" | "mint"; body: ReactNode }

/** Slides without anything to say are left out. */
function slidesOf(stats: YearStats): Slide[] {
  const { year, goals, life, streak } = stats;
  const done = goals.filter((goal) => goal.done).length;
  const photos = life.filter((item) => item.photo).slice(-4);
  const most = Math.max(...stats.months);
  return [
    { tone: "summit", body: <><p>Năm {year}, bạn đã tiến bộ trong</p><p className={styles.big}>{stats.activeDays}</p><h2>ngày</h2><p>Mỗi ngày một chút cũng là đi.</p></> },
    ...(streak ? [{ tone: "orange", body: <><p>Chuỗi thói quen dài nhất</p><Illustration name="energy" size={150} /><p className={styles.big}>{streak.days}</p><h2>lần liền</h2><p><b>{streak.title}</b></p><p>Cả năm bạn giữ thói quen {formatNumber(stats.habits)} lần.</p></> } as const] : []),
    ...(most ? [{ tone: "cream", body: <><p>Tháng sôi nổi nhất</p><h2 className={styles.title}>Tháng {stats.busiest + 1}</h2>
      <ol role="list" className={styles.months}>{stats.months.map((count, i) => <li key={i} data-top={i === stats.busiest || undefined}>
        <span aria-hidden="true"><i style={{ height: `${count / most * 100}%` }} /></span>{i + 1}<span className="visually-hidden">: {count} lần</span>
      </li>)}</ol>
      <p>{formatNumber(stats.tasks)} việc xong và {formatNumber(stats.habits)} lần giữ thói quen.</p></> } as const] : []),
    ...(goals.length ? [{ tone: "mint", body: <><p>Mục tiêu của năm</p><h2 className={styles.title}>{done ? `${done}/${goals.length} đã xong` : "Vẫn đang trên đường"}</h2>
      <ul role="list" className={styles.goals}>{goals.slice(0, 5).map((goal) => <li key={goal.id}>
        <span>{goal.title}</span><b>{goal.done ? "Đã xong" : goal.label}</b>
        <i aria-hidden="true"><i style={{ width: `${goal.done ? 100 : goal.percent}%` }} /></i>
      </li>)}</ul>
      {goals.length > 5 && <p>và {goals.length - 5} mục tiêu khác</p>}</> } as const] : []),
    ...(life.length ? [{ tone: "orange", body: <><p>Trong 100 điều, năm {year} bạn đã làm</p><h2 className={styles.title}>{life.length} điều</h2>
      <ul role="list" className={styles.life}>{life.slice(-3).map((item) => <li key={item.id}><b>{item.title}</b>{item.memory && <span>“{item.memory}”</span>}</li>)}</ul></> } as const] : []),
    ...(photos.length ? [{ tone: "cream", body: <><p>Những khoảnh khắc của năm</p>
      <ul role="list" className={styles.photos} data-count={photos.length}>{photos.map((item) => <li key={item.id}><Photo id={item.photo!} alt="" /><b>{item.title}</b></li>)}</ul></> } as const] : []),
    { tone: "teal", body: <ShareCard stats={stats} /> },
  ];
}

/** The year as tap-through cards; colours stay the same in both themes, like a poster. */
export function RecapView() {
  const { state, today } = useStore();
  const [index, setIndex] = useState(0);
  const stats = yearStats(state, recapYear(today), today);
  const slides = slidesOf(stats);
  const last = slides.length - 1;
  const go = (step: number) => setIndex((now) => Math.min(Math.max(now + step, 0), last));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") setIndex((now) => Math.min(now + 1, last));
      if (event.key === "ArrowLeft") setIndex((now) => Math.max(now - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [last]);

  const close = <Link href="/preview/year" className={styles.close} aria-label="Đóng tổng kết"><X size={22} aria-hidden="true" /></Link>;
  if (!stats.activeDays) return <main className={styles.story} data-tone="cream">
    <div className={styles.top}><h1>Năm {stats.year}</h1>{close}</div>
    <div className={styles.slide}><Illustration name="empty" size={150} /><h2 className={styles.title}>Chưa có gì để tổng kết</h2><p>Tick vài thói quen hay việc trong ngày, trang này sẽ tự đầy lên.</p></div>
  </main>;

  const slide = slides[Math.min(index, last)];
  return <main className={styles.story} data-tone={slide.tone}>
    <div className={styles.steps} aria-hidden="true">{slides.map((_, i) => <i key={i} data-on={i <= index || undefined} />)}</div>
    <div className={styles.top}><h1>Năm {stats.year} của bạn</h1>{close}</div>
    <div key={index} className={styles.slide} aria-live="polite">{slide.body}</div>
    {/* The whole left and right side can be tapped, as in a photo story. */}
    <button type="button" className={styles.prev} aria-label="Tấm trước" disabled={index === 0} onClick={() => go(-1)}><ChevronLeft size={22} aria-hidden="true" /></button>
    <button type="button" className={styles.next} aria-label="Tấm sau" disabled={index === last} onClick={() => go(1)}><ChevronRight size={22} aria-hidden="true" /></button>
  </main>;
}

function ShareCard({ stats }: { stats: YearStats }) {
  const { notify, fail } = useStore();
  const canvas = useRef<HTMLCanvasElement>(null);
  // Drawn ahead of the tap: Safari only opens the share sheet right after one.
  const picture = useRef<Promise<Blob | null>>(null);
  const [first] = useState(stats);
  useEffect(() => { picture.current = drawCard(canvas.current!, first); }, [first]);

  const share = async () => {
    const blob = await picture.current;
    if (!blob) return fail("Chưa tạo được ảnh, thử lại nhé.");
    const file = new File([blob], `grow-up-${stats.year}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); } catch (error) {
        if ((error as Error).name !== "AbortError") fail("Chưa chia sẻ được, thử lại nhé.");
      }
      return;
    }
    const url = URL.createObjectURL(blob);
    Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify("Đã lưu ảnh.");
  };

  return <>
    <h2 className="visually-hidden">Thẻ tổng kết</h2>
    <canvas ref={canvas} width={1080} height={1350} className={styles.card} role="img" aria-label={`Năm ${stats.year}: ${cardNumbers(stats).map(([value, label]) => `${value} ${label}`).join(", ")}`} />
    <button type="button" className={styles.share} onClick={() => void share()}><Share size={18} aria-hidden="true" />Lưu hoặc chia sẻ ảnh</button>
  </>;
}
