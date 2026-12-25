// Keeps the app opening without a network. Data is not here: it lives in localStorage and syncs through /api/sync.
// Registered as /sw.js?v=<commit>, so each release fills its own cache and drops the older ones.
const CACHE = `grow-up-${new URL(self.location.href).searchParams.get("v")}`;
const PAGES = ["/", "/hom-nay", "/nam-nay", "/100-dieu", "/nhin-lai-tuan", "/tong-ket", "/ban-be", "/ho-so"];
const ART = ["grow-up-symbol.webp", "grow-up-apple-icon.png", "header-summit.webp", "nav-plus.webp", "ginger-run.webp", "ginger-step.webp", "mascot-cheer.webp", "mascot-goal.webp", "mascot-reach.webp", "mascot-rest.webp"].map((name) => `/brand/${name}`);
const SLOW = 4000;

const get = (request) => caches.open(CACHE).then((cache) => cache.match(request, { ignoreVary: true }));
async function load(path) {
  const response = await fetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`${path}: ${response.status}`);
  return response;
}
async function keepFile(cache, path) {
  if (await cache.match(path)) return;
  const response = await load(path);
  await cache.put(path, response.clone());
  // Fonts are only named inside the stylesheet.
  if (path.includes(".css")) {
    const urls = [...(await response.text()).matchAll(/url\(["']?([^"')]+\.woff2[^"')]*)/g)].map((found) => new URL(found[1], new URL(path, self.location.origin)).pathname);
    await Promise.all(urls.map((url) => keepFile(cache, url)));
  }
  // Parts fetched later, such as the forms, are only named inside the scripts.
  if (path.endsWith(".js")) await Promise.all([...new Set((await response.text()).match(/static\/chunks\/[\w.~-]+\.(?:js|css)/g))].map((file) => keepFile(cache, `/_next/${file}`)));
}
/** A page together with every script and style it names. */
async function keepPage(cache, path) {
  const response = await load(path);
  const files = new Set((await response.clone().text()).match(/\/_next\/static\/[^"'\\\s?<>]+/g));
  await Promise.all([...files].map((file) => keepFile(cache, file)));
  await cache.put(path, response);
}

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.all([...PAGES.map((path) => keepPage(cache, path)), ...ART.map((path) => keepFile(cache, path))])).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys()
    .then((names) => Promise.all(names.filter((name) => name.startsWith("grow-up-") && name !== CACHE).map((name) => caches.delete(name))))
    .then(() => self.clients.claim()));
});
// The page names its goal pages, which only it knows.
self.addEventListener("message", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => Promise.allSettled(event.data.map(async (path) => {
    if (!await cache.match(path)) await keepPage(cache, path);
  }))));
});

/** The network's page when it answers in time, else the kept one. */
async function page(event) {
  const { pathname } = new URL(event.request.url);
  const online = fetch(event.request).then((response) => {
    if (response.status >= 500) throw new Error(String(response.status));
    // A kept sign-in page would carry the result of an older trip, a kept admin page would open after signing out.
    if (response.ok && !response.redirected && pathname !== "/login" && !pathname.startsWith("/admin")) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(pathname, copy)));
    }
    return response;
  });
  const kept = await get(pathname);
  if (kept) return Promise.race([online, new Promise((_, reject) => setTimeout(reject, SLOW))]).catch(() => kept);
  return online.catch(async (error) => {
    const home = await get("/");
    if (!home) throw error;
    return Response.redirect("/");
  });
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/api/")) return;
  if (request.mode === "navigate") event.respondWith(page(event));
  // Names carry a hash of the content, so a kept file is never out of date.
  else if (url.pathname.startsWith("/_next/static/")) event.respondWith(get(url.pathname).then((kept) => kept ?? fetch(request)));
  else if (url.pathname.startsWith("/brand/")) event.respondWith(fetch(request).catch(async (error) => await get(url.pathname) ?? Promise.reject(error)));
  // Resized pictures fall back to the original.
  else if (url.pathname === "/_next/image") event.respondWith(fetch(request).catch(async (error) => await get(url.searchParams.get("url")) ?? Promise.reject(error)));
});
