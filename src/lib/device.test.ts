import { afterEach, beforeEach, expect, it, vi } from "vitest";

const native = vi.hoisted(() => ({ on: false }));
vi.mock("@capacitor/core", () => ({ Capacitor: { isNativePlatform: () => native.on } }));
const Share = vi.hoisted(() => ({ share: vi.fn() }));
const Filesystem = vi.hoisted(() => ({ writeFile: vi.fn() }));
const Haptics = vi.hoisted(() => ({ impact: vi.fn() }));
const Keyboard = vi.hoisted(() => ({ setStyle: vi.fn() }));
const remove = vi.hoisted(() => vi.fn());
const App = vi.hoisted(() => ({ addListener: vi.fn(), minimizeApp: vi.fn() }));
vi.mock("@capacitor/share", () => ({ Share }));
vi.mock("@capacitor/filesystem", () => ({ Filesystem, Directory: { Cache: "CACHE" } }));
vi.mock("@capacitor/haptics", () => ({ Haptics, ImpactStyle: { Light: "LIGHT" } }));
vi.mock("@capacitor/keyboard", () => ({ Keyboard, KeyboardStyle: { Dark: "DARK", Light: "LIGHT", Default: "DEFAULT" } }));
vi.mock("@capacitor/app", () => ({ App }));

import { inApp, keyboardLike, minimizeApp, onBack, share, shareImage, tap } from "./device";

const blob = new Blob(["x"], { type: "image/png" });
beforeEach(() => {
  native.on = false;
  vi.clearAllMocks();
  Filesystem.writeFile.mockResolvedValue({ uri: "file:///cache/a.png" });
  App.addListener.mockResolvedValue({ remove });
});
afterEach(() => vi.unstubAllGlobals());

it("tells the app from the browser", () => {
  expect(inApp()).toBe(false);
  native.on = true;
  expect(inApp()).toBe(true);
});

it("web: share uses the browser sheet, else copies, and a closed sheet is no error", async () => {
  vi.stubGlobal("navigator", { share: vi.fn().mockResolvedValue(undefined) });
  expect(await share({ text: "t", url: "u" })).toBe("shared");
  vi.stubGlobal("navigator", { share: vi.fn().mockRejectedValue(Object.assign(new Error("x"), { name: "AbortError" })) });
  expect(await share({ text: "t", url: "u" })).toBe("cancelled");
  vi.stubGlobal("navigator", { share: vi.fn().mockRejectedValue(new Error("boom")) });
  await expect(share({ text: "t", url: "u" })).rejects.toThrow("boom");
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  expect(await share({ text: "t", url: "u" })).toBe("copied");
  expect(writeText).toHaveBeenCalledWith("t u");
  expect(Share.share).not.toHaveBeenCalled();
});

it("app: share goes through the plugin; cancel is quiet; a broken plugin falls back to the web way", async () => {
  native.on = true;
  Share.share.mockResolvedValueOnce({});
  expect(await share({ text: "t", url: "u" })).toBe("shared");
  expect(Share.share).toHaveBeenCalledWith({ text: "t", url: "u" });
  Share.share.mockRejectedValueOnce(new Error("Share canceled"));
  expect(await share({ text: "t", url: "u" })).toBe("cancelled");
  Share.share.mockRejectedValueOnce(new Error("plugin broke"));
  const writeText = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { clipboard: { writeText } });
  expect(await share({ text: "t", url: "u" })).toBe("copied");
});

it("app: a picture is written to the cache and its file shared; cancel is quiet", async () => {
  native.on = true;
  Share.share.mockResolvedValueOnce({});
  expect(await shareImage(blob, "a.png")).toBe("shared");
  expect(Filesystem.writeFile).toHaveBeenCalledWith({ path: "a.png", data: "eA==", directory: "CACHE" });
  expect(Share.share).toHaveBeenCalledWith({ files: ["file:///cache/a.png"] });
  Share.share.mockRejectedValueOnce(new Error("Share canceled"));
  expect(await shareImage(blob, "a.png")).toBe("cancelled");
});

it("app: a broken plugin leaves the web way for a picture", async () => {
  native.on = true;
  Filesystem.writeFile.mockRejectedValueOnce(new Error("disk"));
  const share = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("navigator", { share, canShare: () => true });
  expect(await shareImage(blob, "a.png")).toBe("shared");
  expect(share).toHaveBeenCalled();
});

it("web: a picture is shared with files, or downloaded", async () => {
  vi.stubGlobal("navigator", { share: vi.fn().mockRejectedValue(Object.assign(new Error("x"), { name: "AbortError" })), canShare: () => true });
  expect(await shareImage(blob, "a.png")).toBe("cancelled");
  vi.stubGlobal("navigator", {});
  URL.createObjectURL = vi.fn(() => "blob:x");
  URL.revokeObjectURL = vi.fn();
  const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  expect(await shareImage(blob, "a.png")).toBe("saved");
  expect(click).toHaveBeenCalled();
  click.mockRestore();
});

it("tap buzzes only in the app and never throws", async () => {
  await tap();
  expect(Haptics.impact).not.toHaveBeenCalled();
  native.on = true;
  await tap();
  expect(Haptics.impact).toHaveBeenCalledWith({ style: "LIGHT" });
  Haptics.impact.mockRejectedValueOnce(new Error("no motor"));
  await expect(tap()).resolves.toBeUndefined();
});

it("onBack listens only in the app and stops on request", async () => {
  onBack(() => {})();
  expect(App.addListener).not.toHaveBeenCalled();
  native.on = true;
  const handler = vi.fn();
  const stop = onBack(handler);
  await vi.waitFor(() => expect(App.addListener).toHaveBeenCalledWith("backButton", handler));
  await Promise.resolve();
  stop();
  expect(remove).toHaveBeenCalled();
});

it("onBack stopped before the plugin is ready still removes the listener", async () => {
  native.on = true;
  onBack(() => {})();
  await vi.waitFor(() => expect(remove).toHaveBeenCalled());
});

it("minimizeApp and keyboardLike work in the app, are quiet elsewhere or on failure", async () => {
  await minimizeApp();
  await keyboardLike("dark");
  expect(Keyboard.setStyle).not.toHaveBeenCalled();
  native.on = true;
  await keyboardLike("dark");
  await keyboardLike("light");
  await keyboardLike("system");
  expect(Keyboard.setStyle.mock.calls.map(([option]) => option.style)).toEqual(["DARK", "LIGHT", "DEFAULT"]);
  Keyboard.setStyle.mockRejectedValueOnce(new Error("x"));
  await expect(keyboardLike("dark")).resolves.toBeUndefined();
  App.minimizeApp.mockRejectedValueOnce(new Error("x"));
  await expect(minimizeApp()).resolves.toBeUndefined();
});
