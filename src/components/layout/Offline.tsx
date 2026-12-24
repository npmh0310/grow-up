"use client";

import { useEffect } from "react";
import { useStore } from "@/store/StoreProvider";

/** Installs public/sw.js and tells it which goal pages to keep. */
export function Offline() {
  const { state } = useStore();
  const paths = state.goals.map((goal) => `/preview/year/${goal.id}`).join(" ");

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV !== "production") {
      // One left by a production build on the same port would serve old scripts.
      void navigator.serviceWorker.getRegistrations().then((all) => all.forEach((one) => one.unregister()));
      return;
    }
    navigator.serviceWorker.register(`/sw.js?v=${process.env.NEXT_PUBLIC_BUILD}`).catch(() => { /* the app still works online */ });
  }, []);

  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator) || !paths) return;
    const send = () => void navigator.serviceWorker.ready.then((ready) => ready.active?.postMessage(paths.split(" ")));
    send();
    // A new release starts with an empty cache.
    navigator.serviceWorker.addEventListener("controllerchange", send);
    return () => navigator.serviceWorker.removeEventListener("controllerchange", send);
  }, [paths]);

  return null;
}
