import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { GET, PUT } from "@/app/api/photo/route";
import { newSyncCode } from "@/lib/syncCode";
import type { StoredPhoto } from "./photoStore";
import { dropUnusedPhotos, openPhoto, sendPhotos } from "./photos";
import { emptyState, sampleState } from "./seed";
import { parseState } from "./storage";
import { writeLink } from "./sync";

const server = vi.hoisted(() => new Map<string, string>());
vi.mock("@neondatabase/serverless", () => ({ neon: () => async (parts: TemplateStringsArray, ...values: string[]) => {
  const text = parts.join("?");
  if (text.includes("api_use")) return [{ count: 1 }];
  if (text.startsWith("insert")) { server.set(`${values[0]} ${values[1]}`, values[2]); return [{ id: values[1] }]; }
  if (text.startsWith("select")) { const data = server.get(`${values[0]} ${values[1]}`); return data ? [{ data }] : []; }
  return [];
} }));
const local = vi.hoisted(() => new Map<string, StoredPhoto>());
vi.mock("./photoStore", () => ({ getPhoto: async (id: string) => local.get(id), putPhoto: async (id: string, photo: StoredPhoto) => { local.set(id, photo); }, removePhoto: async (id: string) => { local.delete(id); }, photoIds: async () => [...local.keys()] }));

const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3]).buffer;
const state = { ...emptyState(), life: [{ id: "l", title: "Leo núi", photo: "photo-0001" }] };
beforeEach(() => {
  server.clear(); local.clear(); localStorage.clear();
  vi.stubEnv("DATABASE_URL", "postgres://test"); vi.stubGlobal("indexedDB", {});
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => (init.method === "PUT" ? PUT : GET)(new Request(`http://x${url}`, { method: init.method, headers: init.headers, body: init.body }))));
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

it("a photo goes up once and opens on another device with the same code only", async () => {
  const code = newSyncCode();
  local.set("photo-0001", { data: jpeg });
  expect(await sendPhotos(state)).toBe("ok");
  expect(fetch).not.toHaveBeenCalled(); // not linked: stays here
  writeLink({ code, version: 1, base: null });
  expect([await sendPhotos(state), await sendPhotos(state)]).toEqual(["ok", "ok"]);
  expect(fetch).toHaveBeenCalledTimes(1);

  local.clear();
  writeLink({ code: newSyncCode(), version: 1, base: null });
  expect(await openPhoto("photo-0001")).toBeNull();
  writeLink({ code, version: 1, base: null });
  expect([...new Uint8Array((await openPhoto("photo-0001"))!)]).toEqual([0xff, 0xd8, 1, 2, 3]);
  expect(local.get("photo-0001")?.sentTo).toBe(code);
});

it("the server takes only small JPEGs", async () => {
  const put = async (id: string, body: BodyInit) => (await PUT(new Request(`http://x/api/photo?id=${id}`, { method: "PUT", headers: { authorization: `Bearer ${newSyncCode()}` }, body }))).status;
  expect(await put("photo-0001", "<svg onload=alert(1)>")).toBe(400);
  expect(await put("../x", jpeg)).toBe(400);
  expect(await put("photo-0001", new Uint8Array(600_001))).toBe(413);
});

it("start-up clears photos nothing points to, but never because of the sample", async () => {
  local.set("photo-0001", { data: jpeg }).set("photo-0002", { data: jpeg });
  await dropUnusedPhotos(sampleState("2026-12-24"));
  expect(local.size).toBe(2);
  await dropUnusedPhotos(state);
  expect([...local.keys()]).toEqual(["photo-0001"]);
  expect(parseState(JSON.stringify(state))).toEqual(state);
});

it("a wrong photo does not hold up the next one, and a full server is asked only once", async () => {
  writeLink({ code: newSyncCode(), version: 1, base: null });
  const two = { ...state, life: [...state.life, { id: "m", title: "Bơi", photo: "photo-0002" }] };
  local.set("photo-0001", { data: new Uint8Array([1]).buffer }).set("photo-0002", { data: jpeg });
  expect(await sendPhotos(two)).toBe("error");
  expect([...server.keys()].map((key) => key.split(" ")[1])).toEqual(["photo-0002"]);

  local.set("photo-0001", { data: jpeg });
  vi.mocked(fetch).mockClear().mockResolvedValue(new Response("{}", { status: 409 }));
  expect([await sendPhotos(two), await sendPhotos(two)]).toEqual(["photosFull", "photosFull"]);
  expect(fetch).toHaveBeenCalledTimes(1);
  await sendPhotos(state); // one photo fewer: worth asking again
  expect(fetch).toHaveBeenCalledTimes(2);
});
