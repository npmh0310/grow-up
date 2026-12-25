import { useEffect, useSyncExternalStore } from "react";
import { toBase64 } from "@/lib/photo";
import { sendReport } from "./friends";
import { newId } from "./model";
import { dropPictures } from "./pictures";

/** What /api/post answers. `streak` is set on a flame that reached its next colour; every other post has a photo. */
export interface Post { id: string; name: string; handle: string; mine: boolean; title: string; words: string; photo: boolean; streak: number | null; at: string; likes: number; liked: boolean }

export const photoPath = (post: Pick<Post, "id">) => `/api/post?id=${post.id}`;

const FAILED = "Chưa kết nối được, kiểm tra mạng rồi thử lại nhé.";
// Kept while the app is open, so going back to the page shows it at once. Nothing is written to the device: these are other people's photos.
let shown: { code: string; posts: Post[] } | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
function show(next: typeof shown) {
  shown = next;
  dropPictures("/api/post?id=", new Set(next?.posts.map(photoPath)));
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
  const problem = await send(code, "PUT", "", { id: newId(), title, words, photo: await toBase64(photo) });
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
/** The server hides it from this person at once; so does the page. */
export async function reportPost(code: string, id: string, reason: string) {
  const problem = await sendReport(code, "post", id, reason);
  if (!problem && shown) show({ ...shown, posts: shown.posts.filter((post) => post.id !== id) });
  return problem;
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
