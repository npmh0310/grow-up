/** Other people's photos, in memory only while the app is open. `path` is where the server answers one. */
const pictures = new Map<string, Promise<string | null>>();

/** The address of a picture in memory; null when it cannot be had now. */
export function openPicture(code: string, path: string) {
  let picture = pictures.get(path);
  if (!picture) {
    picture = fetch(path, { cache: "no-store", headers: { authorization: `Bearer ${code}` } }).then(async (response) => response.ok ? URL.createObjectURL(await response.blob()) : null).catch(() => null);
    pictures.set(path, picture);
    // Asked again next time.
    void picture.then((url) => { if (!url) pictures.delete(path); });
  }
  return picture;
}
/** Gives back the memory of those under `start` that are no longer shown. */
export function dropPictures(start: string, keep: Set<string>) {
  for (const [path, picture] of pictures) if (path.startsWith(start) && !keep.has(path)) {
    pictures.delete(path);
    void picture.then((url) => { if (url) URL.revokeObjectURL(url); });
  }
}
