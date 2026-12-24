"use client";

import { ImageOff } from "lucide-react";
import { useEffect, useState } from "react";
import { openPhoto } from "@/store/photos";
import styles from "./Photo.module.css";

/** A square memory photo by id; shows a quiet placeholder until it is on this device. */
export function Photo({ id, alt, className }: { id: string; alt: string; className?: string }) {
  const [shown, setShown] = useState<{ id: string; url: string | null } | null>(null);
  useEffect(() => {
    let url: string | null = null, gone = false;
    void openPhoto(id).then((data) => {
      if (gone) return;
      url = data && URL.createObjectURL(new Blob([data], { type: "image/jpeg" }));
      setShown({ id, url });
    });
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  const current = shown?.id === id ? shown : null;
  return <span className={[styles.photo, className].filter(Boolean).join(" ")}>
    {/* eslint-disable-next-line @next/next/no-img-element -- a local blob, nothing for next/image to resize */}
    {current?.url ? <img src={current.url} alt={alt} /> : current && <ImageOff size={20} strokeWidth={1.6} role="img" aria-label="Ảnh chưa có trên máy này" />}
  </span>;
}
