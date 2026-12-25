import type { AppState } from "./model";
import { CREWS_KEY } from "./crews";
import { PEOPLE_KEY } from "./people";
import { emptyState, lists, withoutSample, type ListKey } from "./seed";
import { MAX_SYNC_LENGTH, parseState } from "./storage";

const LINK_KEY = "growup:sync";
/**
 * `base` is the copy this device and the server last agreed on; null before the first exchange.
 * `next` is a new code asked for but not confirmed: written first, so an answer lost on the way cannot lose the code.
 */
export interface Link { code: string; version: number; base: AppState | null; next?: string }

export function readLink(): Link | null {
  try {
    const link = JSON.parse(localStorage.getItem(LINK_KEY) ?? "null") as Link | null;
    return link && { code: link.code, next: link.next, version: link.version, base: link.base && parseState(JSON.stringify(link.base)) };
  } catch { return null; }
}
export function writeLink(link: Link | null) {
  try {
    if (link) localStorage.setItem(LINK_KEY, JSON.stringify(link)); else localStorage.removeItem(LINK_KEY);
  } catch { /* an older base only means merging again next time */ }
}
const ACCOUNT_KEY = "growup:account";
/** The signed-in address, only to show it. */
export function readAccount() { try { return localStorage.getItem(ACCOUNT_KEY); } catch { return null; } }
export function writeAccount(email: string | null) {
  try { if (email === null) { localStorage.removeItem(ACCOUNT_KEY); localStorage.removeItem(PEOPLE_KEY); localStorage.removeItem(CREWS_KEY); } else localStorage.setItem(ACCOUNT_KEY, email); } catch { /* only not shown */ }
}
/** For when this device's data is gone: without this, everything missing here would be deleted on the other devices. */
export function forgetBase() {
  const link = readLink();
  if (link) writeLink({ ...link, version: 0, base: null });
}

const same = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
type Item = { id: string } & Record<string, unknown>;

/** Three-way: a side that did not change gives way; when both changed, this device wins. */
const pick = <T,>(base: T, mine: T, theirs: T) => (same(mine, base) ? theirs : mine);

function mergeItem(base: Item | undefined, mine: Item, theirs: Item): Item {
  // Taken whole when only one side changed, so both devices settle on the very same copy and stop sending.
  if (same(mine, base)) return theirs;
  if (same(theirs, base)) return mine;
  const merged: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    if (key === "log") {
      // Habit days ticked on both devices add up; a day either one removed stays removed.
      const [old, a, b] = [base?.log ?? [], mine.log, theirs.log] as string[][];
      merged.log = [...new Set([...a, ...b])].filter((day) => !old.includes(day) || (a.includes(day) && b.includes(day)));
    } else {
      const value = pick(base?.[key], mine[key], theirs[key]);
      if (value !== undefined) merged[key] = value;
    }
  }
  return merged as Item;
}

function mergeList(base: Item[], mine: Item[], theirs: Item[]): Item[] {
  const [old, a, b] = [base, mine, theirs].map((list) => new Map(list.map((item) => [item.id, item])));
  return [...new Set([...b.keys(), ...a.keys()])].flatMap((id) => {
    const [was, here, there] = [old.get(id), a.get(id), b.get(id)];
    if (here && there) return [mergeItem(was, here, there)];
    const only = (here ?? there)!;
    // Missing on one side: new if it was never shared, deleted if it was, unless the other side has edited it since.
    return !was || !same(only, was) ? [only] : [];
  });
}

export function mergeStates(base: AppState, mine: AppState, theirs: AppState): AppState {
  const merged: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(theirs), ...Object.keys(mine)]) as Set<keyof AppState>) {
    const [old, a, b] = [base[key], mine[key], theirs[key]];
    const value = Array.isArray(a) && Array.isArray(b) ? mergeList(old as unknown as Item[], a as unknown as Item[], b as unknown as Item[]) : pick(old, a, b);
    if (value !== undefined) merged[key] = value;
  }
  return merged as unknown as AppState;
}

/** First exchange: everything the user made here is new to the other side; the sample is not worth carrying over. */
function joinBase(mine: AppState): AppState {
  // A birth date set here must survive joining a copy that has none.
  const base = { ...mine, ...lists(emptyState()), birth: undefined, lifeYears: undefined };
  if (!mine.sample) return base;
  const own = withoutSample(mine);
  for (const key of Object.keys(lists(mine)) as ListKey[]) {
    const kept = new Set<unknown>(own[key]);
    Object.assign(base, { [key]: mine[key].filter((item) => !kept.has(item)) });
  }
  return base;
}

/** `version`: the one this device has; when nothing is newer the answer comes without the data. */
export const callSync = (code: string, body?: string, version = 0) => fetch("/api/sync", {
  method: body ? "PUT" : "GET", cache: "no-store",
  headers: { authorization: `Bearer ${code}`, "content-type": "application/json", "x-version": String(version) },
  body,
});

/** "full": the data is too long to send. "photosFull": the data is in step, but the server takes no more photos. */
export type SyncResult = "ok" | "offline" | "error" | "full" | "photosFull";
export interface Device {
  state: () => AppState;
  /** Shows and stores; false when the browser refuses to store. */
  save: (state: AppState) => boolean;
}

/** Sends local changes and takes in remote ones until both sides agree. */
export async function syncOnce(device: Device): Promise<SyncResult> {
  for (let round = 0; round < 5; round++) {
    const link = readLink();
    if (!link) return "ok";
    const sent = device.state();
    const dirty = !link.base || !same(sent, link.base);
    // The stored copy must never be older than the base: it would look like deletions after a reload.
    if (dirty && !device.save(sent)) return "error";
    const text = dirty ? JSON.stringify({ version: link.version, state: sent }) : undefined;
    if (text && text.length > MAX_SYNC_LENGTH) return "full";
    let response: Response, body;
    try {
      response = await callSync(link.code, text, link.version);
      body = await response.json();
    } catch { return "offline"; }
    if (readLink()?.code !== link.code) return "ok"; // stopped meanwhile
    // The code was changed after all, only the answer never came.
    if (response.status === 404 && link.next) { writeLink({ ...link, code: link.next, next: undefined }); continue; }
    // Deleted from the server, or moved to a new code, on another device: this one goes back to being on its own, data intact.
    if (response.status === 404 && link.version) { writeLink(null); writeAccount(null); return "ok"; }
    if (dirty && response.ok) {
      writeLink({ ...link, version: body.version, base: sent });
      if (same(device.state(), sent)) return "ok";
      continue;
    }
    if (!response.ok && response.status !== 409) return "error";
    if (!dirty && body.version === link.version) return "ok";
    const theirs = parseState(JSON.stringify(body.state));
    if (!theirs) return "error";
    const mine = device.state();
    if (!device.save(mergeStates(link.base ?? joinBase(mine), mine, theirs))) return "error";
    writeLink({ ...link, version: body.version, base: theirs });
  }
  return "error";
}
