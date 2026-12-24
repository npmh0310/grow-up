"use client";

import { Camera, X } from "lucide-react";
import { useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui";
import { Photo } from "@/components/ui/Photo";
import { shrinkPhoto } from "@/lib/photo";
import { newId } from "@/store/model";
import { putPhoto } from "@/store/photoStore";
import { useStore } from "@/store/StoreProvider";
import styles from "./Sheets.module.css";

/** One photo of a memory. It is kept on this device at once; the form saves which one belongs to the item. */
export function PhotoField({ value, onChange }: { value?: string; onChange: (id: string | undefined) => void }) {
  const { fail } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    const blob = await shrinkPhoto(file);
    const id = newId();
    try {
      if (!blob) return fail("Không mở được ảnh này, bạn chọn ảnh khác nhé.");
      await putPhoto(id, { data: await blob.arrayBuffer() });
      onChange(id);
    } catch { fail("Máy không còn chỗ để lưu ảnh."); }
    finally { setBusy(false); }
  };
  return <div>
    {value
      ? <div className={styles.photo}>
          <Photo id={value} alt="Ảnh kỷ niệm" />
          <IconButton label="Bỏ ảnh" icon={<X />} className={styles.photoRemove} onClick={() => onChange(undefined)} />
        </div>
      : <Button variant="ghost" fullWidth loading={busy} onClick={() => input.current?.click()}><Camera size={18} aria-hidden="true" />Thêm ảnh</Button>}
    <input ref={input} type="file" accept="image/*" hidden aria-label="Chọn ảnh kỷ niệm" onChange={(event) => { void pick(event.target.files?.[0]); event.target.value = ""; }} />
  </div>;
}
