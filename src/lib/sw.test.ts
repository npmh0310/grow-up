import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";

/** Runs public/sw.js in a made-up worker scope. */
function worker(net: (path: string) => Response | Promise<Response>) {
  const stores = new Map<string, Map<string, Response>>([["grow-up-old", new Map()]]);
  const path = (key: string | Request) => typeof key === "string" ? key : new URL(key.url).pathname;
  const open = async (name: string) => {
    const store = stores.get(name) ?? stores.set(name, new Map()).get(name)!;
    return { match: async (key: string) => store.get(path(key))?.clone(), put: async (key: string, value: Response) => { store.set(path(key), value); } };
  };
  const on: Record<string, (event: unknown) => void> = {};
  const self = { location: new URL("http://x/sw.js?v=new"), addEventListener: (name: string, run: never) => { on[name] = run; }, skipWaiting: async () => {}, clients: { claim: async () => {} } };
  const fetcher = vi.fn(async (key: string | Request) => net(path(key)));
  new Function("self", "caches", "fetch", readFileSync("public/sw.js", "utf8"))(self, { open, keys: async () => [...stores.keys()], delete: async (name: string) => stores.delete(name) }, fetcher);
  const fire = async (name: string, more = {}) => {
    const waits: Promise<unknown>[] = []; let answer: Promise<Response> | undefined;
    on[name]({ ...more, waitUntil: (work: Promise<unknown>) => waits.push(work), respondWith: (work: Promise<Response>) => { answer = work; } });
    const response = await answer; await Promise.all(waits); return response;
  };
  return { stores, fire, visit: (url: string, mode = "navigate") => fire("fetch", { request: { url: `http://x${url}`, method: "GET", mode } }) };
}

it("keeps pages with their files, prefers the network, and answers from the kept copy without one", async () => {
  let up = true, stuck = false, release = "một";
  const sw = worker((path) => {
    if (stuck) return new Promise<Response>(() => {});
    if (!up) throw new TypeError("offline");
    if (path.endsWith(".css")) return new Response("src:url(../media/f.woff2)");
    if (path.endsWith("a.js")) return new Response('load(["static/chunks/forms.js","static/chunks/a.js"])');
    return new Response(path.includes(".") ? path : `<script src="/_next/static/chunks/a.js"></script><link href="/_next/static/css/b.css">${release}`);
  });
  await sw.fire("install");
  await sw.fire("activate");
  expect([...sw.stores.keys()]).toEqual(["grow-up-new"]);
  expect([...sw.stores.get("grow-up-new")!.keys()]).toEqual(expect.arrayContaining(["/", "/100-dieu", "/_next/static/chunks/a.js", "/_next/static/chunks/forms.js", "/_next/static/css/b.css", "/_next/static/media/f.woff2"]));
  await sw.fire("message", { data: ["/nam-nay/g1"] });

  release = "hai";
  expect(await (await sw.visit("/"))!.text()).toContain("hai");
  up = false;
  expect(await (await sw.visit("/"))!.text()).toContain("hai");
  expect(await (await sw.visit("/nam-nay/g1"))!.text()).toContain("một");
  expect(await (await sw.visit("/_next/image?url=%2Fbrand%2Fnav-plus.webp&w=64", "no-cors"))!.text()).toBe("/brand/nav-plus.webp");
  // A weak network that never answers must not hold back the kept pictures.
  stuck = true;
  expect(await (await sw.visit("/brand/header-summit.webp", "no-cors"))!.text()).toBe("/brand/header-summit.webp");
  expect(await sw.visit("/api/sync", "cors")).toBeUndefined();
});
