import { useEffect, useSyncExternalStore } from "react";
import { newId } from "./model";

/** What /api/post answers. `streak` is set on a flame that reached its next colour; every other post has a photo. */
export interface Post { id: string; name: string; handle: string; mine: boolean; title: string; words: string; photo: boolean; streak: number | null; at: string; likes: number; liked: boolean }

const FAILED = "Chưa kết nối được, kiểm tra mạng rồi thử lại nhé.";
// Kept while the app is open, so going back to the page shows it at once. Nothing is written to the device: these are other people's photos.
let shown: { code: string; posts: Post[] } | null = null;
const pictures = new Map<string, Promise<string | null>>();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
function show(next: typeof shown) {
  shown = next;
  for (const [id, picture] of pictures) if (!next?.posts.some((post) => post.id === id)) {
    pictures.delete(id);
    void picture.then((url) => { if (url) URL.revokeObjectURL(url); });
  }
  listeners.forEach((listener) => listener());
}

const call = (code: string, method = "GET", path = "", body?: unknown) =>
  fetch(`/api/post${path}`, { method, cache: "no-store", headers: { authorization: `Bearer ${code}`, "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
/** An error message, or null when it worked. */
async function send(...asked: Parameters<typeof call>) {
  try {
    const response = await call(...asked);
    return response.ok ? null : ((await response.json().catch(() => null)) as { error?: string } | null)?.error ?? FAILED;
  } catch { return FAILED; }
}

export async function loadPosts(code: string) {
  try {
    const response = await call(code);
    const { posts } = await response.json() as { posts?: Post[] };
    if (response.ok && posts) show({ code, posts });
  } catch { /* what is shown stays */ }
  // Offline before the first answer: an empty page, not an endless wait.
  if (shown?.code !== code) show({ code, posts: [] });
}
export async function sendPost(code: string, title: string, words: string, photo: Blob) {
  const bytes = new Uint8Array(await photo.arrayBuffer());
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  const problem = await send(code, "PUT", "", { id: newId(), title, words, photo: btoa(text) });
  if (!problem) await loadPosts(code);
  return problem;
}
/** Shown at once, taken back when the server refuses. */
export async function likePost(code: string, id: string, on: boolean) {
  const mark = (liked: boolean) => { if (shown) show({ ...shown, posts: shown.posts.map((post) => post.id === id && post.liked !== liked ? { ...post, liked, likes: post.likes + (liked ? 1 : -1) } : post) }); };
  mark(on);
  const problem = await send(code, "POST", "", { like: id, on });
  if (problem) mark(!on);
  return problem;
}
export async function removePost(code: string, id: string) {
  const problem = await send(code, "DELETE", `?id=${id}`);
  if (!problem && shown) show({ ...shown, posts: shown.posts.filter((post) => post.id !== id) });
  return problem;
}
/** The address of a picture in memory; null when it cannot be had now. */
export function openPicture(code: string, id: string) {
  let picture = pictures.get(id);
  if (!picture) {
    picture = call(code, "GET", `?id=${id}`).then(async (response) => response.ok ? URL.createObjectURL(await response.blob()) : null).catch(() => null);
    pictures.set(id, picture);
    // Asked again next time.
    void picture.then((url) => { if (!url) pictures.delete(id); });
  }
  return picture;
}

/** Null until the first answer. Asks again whenever the page or the app is opened. */
export function usePosts(code: string | null) {
  const all = useSyncExternalStore(subscribe, () => shown, () => null);
  useEffect(() => {
    if (!code) return;
    const wake = () => { if (!document.hidden) void loadPosts(code); };
    wake();
    document.addEventListener("visibilitychange", wake);
    return () => document.removeEventListener("visibilitychange", wake);
  }, [code]);
  return all && all.code === code ? all.posts : null;
}
