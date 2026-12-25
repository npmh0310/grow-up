import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { AppState } from "./model";

export interface Someone { handle: string; name: string }
export type Ask = Someone & { /** The pair to join, or the one waiting for them. */ code: string };
/** What /api/person answers. */
export interface Known { me: (Someone & { /** Can be found by name. */ open: boolean }) | null; asks: Ask[]; asked: Ask[]; blocked: Someone[] }
export type Standing = "new" | "asked" | "asks" | "friend" | "blocked" | "me";
export type Found = Someone & { standing: Standing };
export interface People {
  /** Null without an account, or before the first answer. */
  known: Known | null;
  save: (me: Someone & { open: boolean }) => Promise<string | null>;
  find: (handle: string) => Promise<Found | string>;
  ask: (handle: string, pair: { code: string; me: string }) => Promise<string | null>;
  /** `drop` hides an invitation; the sender is not told. */
  settle: (what: "drop" | "block" | "unblock", handle: string) => Promise<string | null>;
}

const FAILED = "Chưa kết nối được, kiểm tra mạng rồi thử lại nhé.";
/** Last answer with the sync code it belongs to, for opening without a network. writeAccount(null) removes it. */
export const PEOPLE_KEY = "growup:people";
const read = (code: string): Known | null => { try { const kept = JSON.parse(localStorage.getItem(PEOPLE_KEY)!); return kept?.code === code ? kept.known : null; } catch { return null; } };

/** Finding friends by name. `code` is the sync code while signed in, null otherwise: then nothing here runs. */
export function usePeople(state: AppState | null, code: string | null): People {
  const [answer, setAnswer] = useState<{ code: string; known: Known } | null>(null);
  const latest = useRef(state);
  const turn = useRef(0);
  useEffect(() => { latest.current = state; }, [state]);
  const ids = state?.friends.map((friend) => friend.id).join();

  const send = useCallback(async (method: string, body: unknown): Promise<{ error?: string; found?: Found }> => {
    if (!code) return { error: "Bạn đăng nhập trước nhé." };
    const mine = ++turn.current;
    try {
      const response = await fetch("/api/person", { method, cache: "no-store", headers: { authorization: `Bearer ${code}`, "content-type": "application/json" }, body: JSON.stringify(body) });
      const { known, found, error } = await response.json() as { known?: Known; found?: Found; error?: string };
      if (!response.ok) return { error: error ?? FAILED };
      // An older answer must not replace a newer one.
      if (known && mine === turn.current) {
        setAnswer({ code, known });
        try { localStorage.setItem(PEOPLE_KEY, JSON.stringify({ code, known })); } catch { /* asked again next time */ }
      }
      return { found };
    } catch { return { error: FAILED }; }
  }, [code]);

  useEffect(() => {
    if (!code || ids === undefined) return;
    const known = read(code);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading an external store
    if (known) setAnswer((shown) => shown?.code === code ? shown : { code, known });
    const wake = () => { if (!document.hidden) void send("PATCH", { pairs: latest.current!.friends.map(({ code, me }) => ({ code, me })) }); };
    wake();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => { document.removeEventListener("visibilitychange", wake); window.removeEventListener("online", wake); };
  }, [code, ids, send]);

  return useMemo(() => ({
    known: answer && answer.code === code ? answer.known : null,
    save: async (me) => (await send("PUT", me)).error ?? null,
    find: async (handle) => { const { found, error } = await send("POST", { find: handle }); return found ?? error ?? FAILED; },
    ask: async (handle, pair) => (await send("POST", { ask: handle, code: pair.code, me: pair.me })).error ?? null,
    settle: async (what, handle) => (await send("POST", { [what]: handle })).error ?? null,
  }), [answer, code, send]);
}
