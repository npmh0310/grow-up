import { useCallback, useEffect, useRef, useState } from "react";
import { newSyncCode, parseSyncCode } from "@/lib/syncCode";
import type { AppState } from "./model";
import { pullHealth } from "./health";
import { sendPhotos } from "./photos";
import { callSync, readLink, syncOnce, writeLink, type Device, type SyncResult } from "./sync";

export interface Sync {
  /** Null while this device is not synced. */
  code: string | null;
  status: SyncResult | "busy";
  /** Both return an error message, or null when it worked. */
  create: () => Promise<string | null>;
  join: (text: string) => Promise<string | null>;
  /** Data stays on this device and on the others. */
  stop: () => void;
}

const FAILED = "Chưa đồng bộ được, kiểm tra mạng rồi thử lại nhé.";

/** Keeps this device in step: shortly after each change, when the app comes back, and when the network does. */
export function useSync(state: AppState | null, device: Device): Sync {
  const [code, setCode] = useState<string | null>(null);
  const [status, setStatus] = useState<Sync["status"]>("ok");
  const running = useRef<Promise<SyncResult> | null>(null);
  const ready = state !== null;

  const run = useCallback(async () => {
    // One at a time; a run that was already going may have missed the latest change.
    while (running.current) await running.current;
    setStatus("busy");
    running.current = syncOnce(device).then(async (result) => {
      if (result !== "ok") return result;
      // What this changes goes out with the next run, which the change itself starts.
      const pulled = await pullHealth(device);
      const sent = await sendPhotos(device.state());
      return pulled === "ok" ? sent : pulled;
    });
    const result = await running.current;
    running.current = null;
    setStatus(result);
    return result;
  }, [device]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading an external store once
    if (ready) setCode(readLink()?.code ?? null);
  }, [ready]);

  useEffect(() => {
    if (!code || !state) return;
    const timer = setTimeout(run, 1200);
    return () => clearTimeout(timer);
  }, [code, state, run]);

  useEffect(() => {
    if (!code) return;
    const wake = () => { if (!document.hidden) void run(); };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    return () => {
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
      window.removeEventListener("online", wake);
    };
  }, [code, run]);

  const start = async (next: string) => {
    writeLink({ code: next, version: 0, base: null });
    if (await run() !== "ok") { writeLink(null); return FAILED; }
    setCode(next);
    return null;
  };
  return {
    code, status,
    create: () => start(newSyncCode()),
    join: async (text) => {
      const next = parseSyncCode(text);
      if (!next) return "Mã gồm 24 chữ và số, bạn xem lại nhé.";
      // Checked first: sending to an unknown code would create it.
      const found = await callSync(next).catch(() => null);
      if (!found?.ok) return found?.status === 404 ? "Không thấy mã này, bạn xem lại nhé." : FAILED;
      return start(next);
    },
    stop: () => { writeLink(null); setCode(null); setStatus("ok"); },
  };
}
