"use client";

import { ImageOff } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { openPicture } from "@/store/pictures";
import { useNet } from "@/store/StoreProvider";
import styles from "./News.module.css";

/** Someone's photo, asked for when it comes near the screen. */
export function Picture({ path, alt }: { path: string; alt: string }) {
  const { sync } = useNet();
  const [url, setUrl] = useState<string | null>();
  const box = useRef<HTMLSpanElement>(null);
  const code = sync.code;
  useEffect(() => {
    let gone = false;
    const load = () => { if (code) void openPicture(code, path).then((found) => { if (!gone) setUrl(found); }); };
    const watch = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { watch!.disconnect(); load(); } }, { rootMargin: "300px" });
    if (watch) watch.observe(box.current!); else load();
    return () => { gone = true; watch?.disconnect(); };
  }, [code, path]);
  return <span ref={box} className={styles.picture}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a local blob */}
    {url ? <img src={url} alt={alt} /> : url === null && <ImageOff size={20} strokeWidth={1.6} role="img" aria-label="Chưa tải được ảnh" />}
  </span>;
}
