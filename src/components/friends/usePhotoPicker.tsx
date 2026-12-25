"use client";

import { useRef } from "react";
import { MAX_SHARED_BYTES, SHARED_EDGE, shrinkPhoto } from "@/lib/photo";
import { useStore } from "@/store/StoreProvider";

/** Takes or chooses a photo, then opens the form that shows it to friends, or gives it to `onPhoto`. Put `input` somewhere that stays on the page meanwhile. */
export function usePhotoPicker(onPhoto?: (photo: Blob) => void) {
  const { openSheet, fail } = useStore();
  const input = useRef<HTMLInputElement>(null);
  const title = useRef<string | undefined>(undefined);
  const take = async (file: File | undefined) => {
    if (!file) return;
    const photo = await shrinkPhoto(file, SHARED_EDGE, MAX_SHARED_BYTES);
    if (!photo) return fail("Không mở được ảnh này, bạn chọn ảnh khác nhé.");
    if (onPhoto) return onPhoto(photo);
    openSheet({ kind: "post", title: title.current, photo });
  };
  return {
    pick: (of?: string) => { title.current = of; input.current?.click(); },
    input: <input ref={input} type="file" accept="image/*" hidden aria-label={onPhoto ? "Chọn ảnh gửi nhóm" : "Chọn ảnh khoe bạn bè"} onChange={(event) => { void take(event.target.files?.[0]); event.target.value = ""; }} />,
  };
}
