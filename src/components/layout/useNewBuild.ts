import { useEffect, useState } from "react";

/** True once a newer release is live. A phone keeps the app in memory for days, so it asks on every return to it. */
export function useNewBuild(): [boolean, () => void] {
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch("/api/version", { cache: "no-store" });
        const build = response.ok && (await response.json()).build;
        if (build && build !== process.env.NEXT_PUBLIC_BUILD) setFresh(true);
      } catch { /* offline: asked again next time */ }
    };
    void check();
    const timer = setInterval(check, 10 * 60_000);
    document.addEventListener("visibilitychange", check);
    return () => { clearInterval(timer); document.removeEventListener("visibilitychange", check); };
  }, []);
  return [fresh, () => setFresh(false)];
}
