import { afterEach, expect, it, vi } from "vitest";
import { drawCard } from "./card";
import { yearStats } from "./yearStats";
import { emptyState } from "@/store/seed";

vi.mock("@/lib/photo", () => ({ loadImage: async () => null }));
afterEach(() => { Reflect.deleteProperty(document, "fonts"); });

it("still draws the card when the phone cannot load a fallback font", async () => {
  Object.defineProperty(document, "fonts", { configurable: true, value: { load: async () => { throw new Error("NetworkError"); } } });
  const picture = new Blob(["x"]);
  const ctx = new Proxy({}, { get: () => () => {}, set: () => true });
  const canvas = { getContext: () => ctx, toBlob: (done: (blob: Blob) => void) => done(picture) } as unknown as HTMLCanvasElement;
  expect(await drawCard(canvas, yearStats(emptyState(), 2026, "2026-12-25"))).toBe(picture);
});
