"use client";

import { useEffect, useState, type ComponentType } from "react";
import { useStore } from "@/store/StoreProvider";

const here = new Map<unknown, unknown>();

/**
 * Shows a part of the app that is fetched once the page is up, so the page itself shows sooner. One that is `wanted`
 * before it arrives opens by itself then. Without a network `giveUp` runs, and the next time it is wanted it is fetched again.
 * `load` must be a constant outside the component.
 */
export function Late<Props extends object>({ load, wanted, giveUp, props }: { load: () => Promise<ComponentType<Props>>; wanted: boolean; giveUp: () => void; props: Props }) {
  const { fail } = useStore();
  const [Part, setPart] = useState(() => (here.get(load) as ComponentType<Props> | undefined) ?? null);
  const missing = !Part;
  useEffect(() => {
    if (!missing) return;
    let gone = false;
    load().then((found) => { here.set(load, found); if (!gone) setPart(() => found); }, () => {
      if (gone || !wanted) return;
      giveUp();
      fail("Chưa tải được, kiểm tra mạng rồi thử lại nhé.");
    });
    return () => { gone = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- giveUp and fail only set state
  }, [load, missing, wanted]);
  return Part && <Part {...props} />;
}
