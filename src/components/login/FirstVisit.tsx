"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { Runner } from "@/components/ui";
import { inApp } from "@/lib/device";
import { useNet, useStore } from "@/store/StoreProvider";
import { readAccount } from "@/store/sync";
import { cameBack } from "./appLogin";

const WELCOMED = "growup:welcomed";
const never = () => () => {};
const wasWelcomed = () => { try { return localStorage.getItem(WELCOMED) !== null; } catch { return true; } };
export const markWelcomed = () => { try { localStorage.setItem(WELCOMED, "1"); } catch { /* storage blocked: never asked */ } };

/** Someone new meets the sign-in screen once. Anyone with data of their own, or a code, goes straight in. */
export function FirstVisit({ children }: { children: ReactNode }) {
  const { state, canSignIn } = useStore();
  const { sync } = useNet();
  const router = useRouter();
  const welcomed = useSyncExternalStore(never, wasWelcomed, () => true);
  const greet = canSignIn && !welcomed && !!state.sample && !sync.code;
  useEffect(() => { if (greet) router.replace("/login"); }, [greet, router]);
  // Android killed the app during Google sign-in and reopened it here: LoginView is the one that takes the link.
  useEffect(() => {
    if (!inApp() || readAccount()) return;
    void cameBack().then((yes) => { if (yes) router.replace("/login"); });
  }, [router]);
  return greet ? <Runner /> : children;
}
