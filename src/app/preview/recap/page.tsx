import type { Metadata } from "next";
import { RecapView } from "@/components/recap/RecapView";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Tổng kết năm" };

export default function Page() {
  return <StoreReady header={false}><RecapView /></StoreReady>;
}
