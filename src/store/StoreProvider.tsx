"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Runner } from "@/components/ui";
import { vietnamDate } from "@/lib/dates";
import type { AppState, Day } from "./model";
import { reducer, type Action } from "./reducer";
import { emptyState, sampleState } from "./seed";
import { BACKUP_KEY, parseState, STORAGE_KEY } from "./storage";
import { dropUnusedPhotos } from "./photos";
import { forgetBase, type Device } from "./sync";
import { FULL, useSync, type Sync } from "./useSync";
import { useFriends, type Friends } from "./friends";
import { useShare } from "./together";

export type SheetState =
  | { kind: "add"; tab?: "task" | "habit" | "goal" | "life"; goalId?: string; milestoneId?: string; day?: Day; lifeId?: string }
  | { kind: "task" | "habit" | "goal" | "life"; id: string }
  /** The one line about a day, and all of them. */
  | { kind: "line"; day: Day }
  | { kind: "lines" }
  /** Writes a letter, or shows the one with this id. */
  | { kind: "letter"; id?: string }
  /** One year of age on the life map. */
  | { kind: "age"; age: number }
  /** After a goal is finished: was the thing it came from done too? */
  | { kind: "lifeAsk"; id: string }
  /** Record a new measurement of a goal. */
  | { kind: "metric"; goalId: string };

interface Toast { message: string; undo?: AppState; error?: boolean }

interface Store {
  /** False until the browser copy is read; `state` is empty before that. */
  ready: boolean;
  state: AppState;
  today: Day;
  /**
   * Applies and saves. Returns false when the action was rejected.
   * `message` shows a toast; `undo` adds "Hoàn tác" to it.
   */
  act: (action: Action, feedback?: { message: string; undo?: boolean }) => boolean;
  notify: (message: string) => void;
  /** Error toast. Forms show no error text of their own; the first field marked `error` turns red and gets the focus. */
  fail: (message: string) => void;
  toast: Toast | null;
  closeToast: () => void;
  undo: () => void;
  /** Set while the browser refuses to save. */
  saveFailed: boolean;
  sync: Sync;
  friends: Friends;
  /** Google sign-in is set up on the server. */
  canSignIn: boolean;
  sheet: SheetState | null;
  /** Opens the app-wide sheet; focus returns to the element that had it. */
  openSheet: (sheet: SheetState) => void;
  closeSheet: () => void;
  sheetOpener: RefObject<HTMLElement | null>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ initialDay, canSignIn = false, children }: { initialDay: Day; canSignIn?: boolean; children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const latest = useRef<AppState | null>(null);
  // What this tab last read or wrote; a different stored value means another tab saved since.
  const synced = useRef<string | null>(null);
  const [today, setToday] = useState(initialDay);
  const [toast, setToast] = useState<Toast | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const sheetOpener = useRef<HTMLElement | null>(null);

  const show = useCallback((next: AppState) => {
    latest.current = next;
    setState(next);
  }, []);

  const commit = useCallback((next: AppState) => {
    show(next);
    try {
      const raw = JSON.stringify(next);
      localStorage.setItem(STORAGE_KEY, raw);
      synced.current = raw;
      setSaveFailed(false);
      return true;
    } catch {
      setSaveFailed(true);
      return false;
    }
  }, [show]);

  /** Another tab's newer save, when its storage event has not arrived yet. */
  const newer = useCallback(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const next = raw !== null && raw !== synced.current ? parseState(raw) : null;
      if (next) synced.current = raw;
      return next;
    } catch {
      return null;
    }
  }, []);

  const device = useMemo<Device>(() => ({
    state: () => {
      const other = newer();
      if (other) show(other);
      return latest.current!;
    },
    save: (next) => {
      // Undo restores a whole state, so it would erase what just came in.
      if (JSON.stringify(next) !== JSON.stringify(latest.current)) setToast((shown) => shown && { ...shown, undo: undefined });
      return commit(next);
    },
  }), [commit, newer, show]);
  const sync = useSync(state, device);
  useShare(state);
  const told = useRef("");
  useEffect(() => {
    if ((sync.status !== "full" && sync.status !== "photosFull") || told.current === sync.status) return;
    told.current = sync.status;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the server's answer, said once
    setToast({ message: FULL[sync.status], error: true });
  }, [sync.status]);
  const friends = useFriends(state);

  // localStorage is read after hydration so server and first client render match.
  useEffect(() => {
    let raw: string | null = null;
    try { raw = localStorage.getItem(STORAGE_KEY); } catch { /* storage blocked: the first save reports it */ }
    const stored = raw === null ? null : parseState(raw);
    synced.current = raw;
    if (!stored) forgetBase();
    else void dropUnusedPhotos(stored);
    if (raw !== null && !stored) {
      try { localStorage.setItem(BACKUP_KEY, raw); } catch { /* the original stays until the first save */ }
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reading an external store once
      setToast({ message: "Dữ liệu cũ không đọc được. Đã giữ một bản sao trên máy và mở dữ liệu mẫu." });
    }
    // The sample is saved only after the first change, so its dates stay fresh until then.
    show(stored ?? sampleState(vietnamDate(new Date())));

    const fromOtherTab = (event: StorageEvent) => {
      // A late event may carry a value this tab has already built on, so read the current one.
      const next = event.key === STORAGE_KEY ? newer() : null;
      if (next) { show(next); setToast(null); }
    };
    window.addEventListener("storage", fromOtherTab);
    return () => window.removeEventListener("storage", fromOtherTab);
  }, [show, newer]);

  // Phones freeze timers in the background, so the day is also checked when the app comes back.
  useEffect(() => {
    const sync = () => setToday(vietnamDate(new Date()));
    const midnight = Date.parse(`${today}T00:00:00+07:00`) + 86_400_000;
    const timer = setTimeout(sync, Math.max(0, midnight - Date.now()) + 50);
    document.addEventListener("visibilitychange", sync);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", sync); };
  }, [today]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(timer);
  }, [toast]);

  const act: Store["act"] = (action, feedback) => {
    if (!latest.current) return false;
    const other = newer();
    const before = other ?? latest.current;
    const next = reducer(before, action);
    if (next === before) {
      if (other) { show(other); setToast(null); } // the old undo would erase that save
      return false;
    }
    commit(next);
    // A later change always replaces the toast, so undo can only restore the state right before it.
    setToast(feedback ? { message: feedback.message, undo: feedback.undo ? before : undefined } : null);
    return true;
  };

  return <StoreContext.Provider value={{
    ready: state !== null,
    state: state ?? emptyState(),
    today, act, toast, saveFailed, sync, friends, canSignIn, sheet, sheetOpener,
    closeToast: () => setToast(null),
    notify: (message) => setToast({ message }),
    fail: (message) => {
      setToast({ message, error: true });
      queueMicrotask(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    },
    undo: () => {
      const other = newer();
      if (other) {
        show(other);
        setToast({ message: "Dữ liệu vừa đổi ở tab khác nên không hoàn tác được." });
        return;
      }
      if (toast?.undo) commit(toast.undo);
      setToast(null);
    },
    openSheet: (next) => {
      if (!sheet) sheetOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setSheet(next);
      setToast(null); // it would cover the form
    },
    closeSheet: () => setSheet(null),
  }}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const store = useContext(StoreContext);
  if (!store) throw new Error("StoreProvider is required.");
  return store;
}

/** Holds back a screen until the browser copy is loaded. */
export function StoreReady({ children }: { children: ReactNode }) {
  return useStore().ready ? children : <Runner />;
}
