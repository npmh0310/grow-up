"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type Context, type ReactNode, type RefObject } from "react";
import { Runner } from "@/components/ui";
import { vietnamDate } from "@/lib/dates";
import type { AppState, Day } from "./model";
import { reducer, type Action } from "./reducer";
import { emptyState, sampleState } from "./seed";
import { BACKUP_KEY, parseState, STORAGE_KEY } from "./storage";
import { dropUnusedPhotos } from "./photos";
import { forgetBase, type Device } from "./sync";
import { FULL, useSync, type Sync } from "./useSync";
import { useCrews, type Crews } from "./crews";
import { useFriends, type Friends } from "./friends";
import { usePeople, type People } from "./people";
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
  /** A photo for friends; without a title the form asks which finished thing it is of. */
  | { kind: "post"; title?: string; photo: Blob }
  /** Record a new measurement of a goal. */
  | { kind: "metric"; goalId: string };

interface Toast { message: string; undo?: AppState; error?: boolean; /** Something was just finished: friends may see a photo of it. */ share?: string }

interface Store {
  /** False until the browser copy is read; `state` is empty before that. */
  ready: boolean;
  state: AppState;
  today: Day;
  /**
   * Applies and saves. Returns false when the action was rejected.
   * `message` shows a toast; `undo` adds "Hoàn tác" to it, `share` a camera for what was finished.
   */
  act: (action: Action, feedback?: { message: string; undo?: boolean; share?: string | false }) => boolean;
  notify: (message: string) => void;
  /** Error toast. Forms show no error text of their own; the first field marked `error` turns red and gets the focus. */
  fail: (message: string) => void;
  /** Google sign-in is set up on the server. */
  canSignIn: boolean;
  /** Opens the app-wide sheet; focus returns to the element that had it. */
  openSheet: (sheet: SheetState) => void;
  closeSheet: () => void;
  sheetOpener: RefObject<HTMLElement | null>;
}
/** What lies over the page. */
interface Overlay {
  toast: Toast | null;
  closeToast: () => void;
  undo: () => void;
  /** Set while the browser refuses to save. */
  saveFailed: boolean;
  sheet: SheetState | null;
}
/** What the network brings. */
interface Net { sync: Sync; friends: Friends; people: People; crews: Crews }

// Three, so a message, a form or an answer from the server does not draw the whole page again.
const StoreContext = createContext<Store | null>(null);
const OverlayContext = createContext<Overlay | null>(null);
const NetContext = createContext<Net | null>(null);

export function StoreProvider({ initialDay, canSignIn = false, children }: { initialDay: Day; canSignIn?: boolean; children: ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const latest = useRef<AppState | null>(null);
  // What this tab last read or wrote; a different stored value means another tab saved since.
  const synced = useRef<string | null>(null);
  const [today, setToday] = useState(initialDay);
  const [toast, setToast] = useState<Toast | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const sheetOpen = useRef(false);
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
    setToast({ message: FULL[sync.status], error: true });
  }, [sync.status]);
  const friends = useFriends(state);
  const signedIn = sync.account === null ? null : sync.code;
  const people = usePeople(state, signedIn);
  const crews = useCrews(state, signedIn, today);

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

  const act = useCallback<Store["act"]>((action, feedback) => {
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
    setToast(feedback ? { message: feedback.message, undo: feedback.undo ? before : undefined, share: feedback.share || undefined } : null);
    return true;
  }, [commit, newer, show]);

  const store = useMemo<Store>(() => ({
    ready: state !== null,
    state: state ?? emptyState(),
    today, act, canSignIn, sheetOpener,
    notify: (message) => setToast({ message }),
    fail: (message) => {
      setToast({ message, error: true });
      queueMicrotask(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
    },
    openSheet: (next) => {
      if (!sheetOpen.current) sheetOpener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      sheetOpen.current = true;
      setSheet(next);
      setToast(null); // it would cover the form
    },
    closeSheet: () => { sheetOpen.current = false; setSheet(null); },
  }), [state, today, act, canSignIn]);
  const overlay = useMemo<Overlay>(() => ({
    toast, sheet, saveFailed,
    closeToast: () => setToast(null),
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
  }), [toast, sheet, saveFailed, commit, newer, show]);
  const net = useMemo<Net>(() => ({ sync, friends, people, crews }), [sync, friends, people, crews]);

  return <StoreContext.Provider value={store}><OverlayContext.Provider value={overlay}><NetContext.Provider value={net}>{children}</NetContext.Provider></OverlayContext.Provider></StoreContext.Provider>;
}

function useRequired<Value>(context: Context<Value | null>) {
  const value = useContext(context);
  if (!value) throw new Error("StoreProvider is required.");
  return value;
}
/** The person's data and everything that changes it. */
export const useStore = () => useRequired(StoreContext);
/** The toast and the open sheet. */
export const useOverlay = () => useRequired(OverlayContext);
/** Syncing between devices, and friends. */
export const useNet = () => useRequired(NetContext);

/** Holds back a screen until the browser copy is loaded. */
export function StoreReady({ children }: { children: ReactNode }) {
  return useStore().ready ? children : <Runner />;
}
