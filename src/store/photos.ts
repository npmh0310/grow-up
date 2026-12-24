import type { AppState } from "./model";
import { getPhoto, photoIds, putPhoto, removePhoto } from "./photoStore";
import { readLink, type SyncResult } from "./sync";

const used = (state: AppState) => state.life.flatMap((item) => item.photo ?? []);
const call = (id: string, code: string, body?: ArrayBuffer) => fetch(`/api/photo?id=${id}`, {
  method: body ? "PUT" : "GET", cache: "no-store", headers: { authorization: `Bearer ${code}` }, body,
});

/** Sends photos taken here that the server does not have yet. Runs after the data itself has synced. */
export async function sendPhotos(state: AppState): Promise<SyncResult> {
  const code = readLink()?.code;
  if (!code) return "ok";
  for (const id of used(state)) {
    try {
      const photo = await getPhoto(id);
      if (!photo || photo.sentTo === code) continue;
      const response = await call(id, code, photo.data);
      if (!response.ok) return "error";
      await putPhoto(id, { ...photo, sentTo: code });
    } catch (error) { return error instanceof TypeError ? "offline" : "error"; }
  }
  return "ok";
}

/** From this device, else from the server and then kept here. Null when neither has it yet. */
export async function openPhoto(id: string): Promise<ArrayBuffer | null> {
  try {
    const kept = await getPhoto(id);
    if (kept) return kept.data;
    const code = readLink()?.code;
    const response = code ? await call(id, code) : null;
    if (!response?.ok) return null;
    const data = await response.arrayBuffer();
    await putPhoto(id, { data, sentTo: code });
    return data;
  } catch { return null; }
}

/** At start-up only, when no undo can bring one back. The sample may stand in for unreadable data, so it never clears anything. */
export async function dropUnusedPhotos(state: AppState) {
  if (state.sample || typeof indexedDB === "undefined") return;
  const keep = new Set(used(state));
  try { for (const id of await photoIds()) if (!keep.has(id)) await removePhoto(id); } catch { /* tried again next time */ }
}
