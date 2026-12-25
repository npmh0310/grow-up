"use client";

import { Late } from "@/components/layout/Late";
import { useOverlay, useStore } from "@/store/StoreProvider";

const load = () => import("./SheetHost").then((file) => file.SheetHost);

/** Every add and edit form. */
export function LateSheets() {
  const { closeSheet } = useStore();
  const { sheet } = useOverlay();
  return <Late load={load} wanted={!!sheet} giveUp={closeSheet} props={{}} />;
}
