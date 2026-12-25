import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginView } from "@/components/login/LoginView";
import { googleReady } from "@/lib/googleLogin";
import { StoreReady } from "@/store/StoreProvider";

export const metadata: Metadata = { title: "Đăng nhập" };

export default async function Page({ searchParams }: { searchParams: Promise<{ "ket-qua"?: string | string[] }> }) {
  if (!googleReady()) redirect("/");
  const { "ket-qua": result } = await searchParams;
  return <StoreReady><LoginView result={typeof result === "string" ? result : undefined} /></StoreReady>;
}
