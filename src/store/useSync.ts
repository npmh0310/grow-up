import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { newSyncCode, parseSyncCode } from "@/lib/syncCode";
import { photosOf, type AppState } from "./model";
import { pullHealth } from "./health";
import { movePhotos, openPhoto, sendPhotos } from "./photos";
import { callSync, readAccount, readLink, syncOnce, writeAccount, writeLink, type Device, type SyncResult } from "./sync";

export interface Sync {
  /** Null while this device is not synced. */
  code: string | null;
  status: SyncResult | "busy";
  /** Both return an error message, or null when it worked. */
  create: () => Promise<string | null>;
  join: (text: string) => Promise<string | null>;
  /** Gives the data a new code; the old one stops working everywhere, so other devices have to join again. */
  renew: () => Promise<string | null>;
  /** The Google address this device signed in with. */
  account: string | null;
  /** After Google sent the person back: takes on the account's code, or gives it this device's. The app brings its ticket and verifier instead of the cookie. */
  signIn: (app?: { ve: string; verifier: string }) => Promise<string | null>;
  /** Data stays on this device and on the others. */
  stop: () => void;
  /** Deletes the account and everything on the server; data stays on this device. */
  forget: () => Promise<string | null>;
}

const FAILED = "Chưa đồng bộ được, kiểm tra mạng rồi thử lại nhé.";
/** Shown once when it happens and kept in the profile sheet. */
export const FULL = { full: "Dữ liệu đã đầy nên tạm ngừng đồng bộ. Bạn xóa bớt việc cũ nhé.", photosFull: "Kho ảnh đã đầy. Ảnh mới chỉ nằm trên máy này." };

/** Keeps this device in step: shortly after each change, when the app comes back, and when the network does. */
export function useSync(state: AppState | null, device: Device): Sync {
  const [code, setCode] = useState<string | null>(null);
  const [account, setAccount] = useState<string | null>(null);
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
    const link = readLink();
    setCode(link?.code ?? null);
    if (!link) setAccount(null);
    return result;
  }, [device]);

  useEffect(() => {
    if (!ready) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading an external store once
    setCode(readLink()?.code ?? null);
    setAccount(readAccount());
  }, [ready]);

  useEffect(() => {
    if (!code || !state) return;
    const timer = setTimeout(run, 1200);
    return () => clearTimeout(timer);
  }, [code, state, run]);

  useEffect(() => {
    if (!code) return;
    // Coming back fires up to three of these at once; one run is enough.
    let timer: ReturnType<typeof setTimeout>;
    const wake = () => { clearTimeout(timer); timer = setTimeout(() => { if (!document.hidden) void run(); }, 100); };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
      window.removeEventListener("online", wake);
    };
  }, [code, run]);

  const actions = useMemo(() => {
    const start = async (next: string) => {
      const before = readLink();
      writeLink({ code: next, version: 0, base: null });
      const result = await run();
      if (result !== "ok" && result !== "photosFull") { writeLink(before); setCode(before?.code ?? null); return result === "full" ? FULL.full : FAILED; }
      setCode(next);
      return null;
    };
    const stop = () => { writeLink(null); writeAccount(null); setAccount(null); setCode(null); setStatus("ok"); };
    return {
      create: () => start(newSyncCode()),
      join: async (text: string) => {
        const next = parseSyncCode(text);
        if (!next) return "Mã gồm 24 chữ và số, bạn xem lại nhé.";
        // Checked first: sending to an unknown code would create it.
        const found = await callSync(next).catch(() => null);
        if (!found?.ok) return found?.status === 404 ? "Không thấy mã này, bạn xem lại nhé." : FAILED;
        return start(next);
      },
      signIn: async (app?: { ve: string; verifier: string }) => {
        const mine = readLink()?.code;
        const response = await fetch("/api/account", { method: "POST", cache: "no-store", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: mine ?? newSyncCode(), ...app }) }).catch(() => null);
        const body = await response?.json().catch(() => null);
        if (!response?.ok || !body?.code) return body?.error ?? FAILED;
        if (body.code !== mine) {
          // Photos that so far exist only under the old code have to come along.
          if (mine) for (const id of photosOf(device.state())) await openPhoto(id);
          const problem = await start(body.code);
          if (problem) return problem;
        }
        writeAccount(body.email);
        setAccount(body.email);
        return null;
      },
      stop,
      renew: async () => {
        while (running.current) await running.current;
        const link = readLink();
        if (!link) return FAILED;
        const next = link.next ?? newSyncCode();
        writeLink({ ...link, next });
        if (readLink()?.next !== next) return "Trình duyệt không cho lưu mã mới, nên mã cũ giữ nguyên.";
        const response = await fetch("/api/sync", { method: "POST", cache: "no-store", headers: { authorization: `Bearer ${link.code}`, "content-type": "application/json" }, body: JSON.stringify({ code: next }) }).catch(() => null);
        // It may have worked with only the answer lost: a run finds out and then switches by itself.
        if (!response?.ok) await run();
        if (!response?.ok && readLink()?.code !== next) return "Chưa đổi được mã, kiểm tra mạng rồi thử lại nhé.";
        await movePhotos(device.state(), link.code, next);
        const now = readLink();
        if (now) writeLink({ ...now, code: next, next: undefined });
        setCode(next);
        return null;
      },
      forget: async () => {
        // A first exchange still going could put the data back.
        while (running.current) await running.current;
        // An unconfirmed new code: settle which one holds the data first.
        if (readLink()?.next) await run();
        const response = await fetch("/api/account", { method: "DELETE", headers: { authorization: `Bearer ${readLink()?.code}` } }).catch(() => null);
        if (!response?.ok) return "Chưa xóa được, kiểm tra mạng rồi thử lại nhé.";
        stop();
        return null;
      },
    };
  }, [device, run]);
  return useMemo(() => ({ code, status, account, ...actions }), [code, status, account, actions]);
}
