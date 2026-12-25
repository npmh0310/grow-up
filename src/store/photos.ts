import { photosOf, type AppState } from "./model";
import { getPhoto, photoIds, putPhoto, removePhoto } from "./photoStore";
import { readLink, type SyncResult } from "./sync";

const call = (id: string, code: string, body?: ArrayBuffer) => fetch(`/api/photo?id=${id}`, {
  method: body ? "PUT" : "GET", cache: "no-store", headers: { authorization: `Bearer ${code}` }, body,
});

/** Code and number of photos when the server said it is full: not worth sending again until some are gone. */
let refused = { code: "", count: 0 };

/** Sends photos taken here that the server does not have yet. Runs after the data itself has synced. */
export async function sendPhotos(state: AppState): Promise<SyncResult> {
  const code = readLink()?.code;
  if (!code) return "ok";
  const ids = photosOf(state);
  let result: SyncResult = "ok";
  for (const id of ids) {
    try {
      const photo = await getPhoto(id);
      if (!photo || photo.sentTo === code) continue;
      if (refused.code === code && ids.length >= refused.count) return "photosFull";
      const response = await call(id, code, photo.data);
      if (response.status === 409) { refused = { code, count: ids.length }; return "photosFull"; }
      if (response.status === 429 || response.status >= 500) return "error";
      // Only this photo is wrong; the others can still go.
      if (!response.ok) { result = "error"; continue; }
      await putPhoto(id, { ...photo, sentTo: code });
    } catch (error) { return error instanceof TypeError ? "offline" : "error"; }
  }
  return result;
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
  const keep = new Set(photosOf(state));
  try { for (const id of await photoIds()) if (!keep.has(id)) await removePhoto(id); } catch { /* tried again next time */ }
}

/** After the code changed: what the server already has under the old one moved along, so it need not go again. */
export async function movePhotos(state: AppState, from: string, to: string) {
  try {
    for (const id of photosOf(state)) {
      const photo = await getPhoto(id);
      if (photo?.sentTo === from) await putPhoto(id, { ...photo, sentTo: to });
    }
  } catch { /* they are sent once more */ }
}
