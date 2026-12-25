import { beforeEach, expect, it, vi } from "vitest";
import { listen, openGoogle } from "./appLogin";

/* The app plugins are mocked: the browser opens, the link comes back by `appUrlOpen` or, after Android killed the app, by `getLaunchUrl`. */
const app = vi.hoisted(() => ({ handlers: {} as Record<string, (event: { url: string }) => void>, launch: undefined as { url: string } | undefined }));
const browser = vi.hoisted(() => ({ open: vi.fn(async () => {}), close: vi.fn(async () => {}) }));
vi.mock("@capacitor/app", () => ({ App: {
  addListener: async (name: string, handler: (event: { url: string }) => void) => { app.handlers[name] = handler; return { remove: async () => {} }; },
  getLaunchUrl: async () => app.launch,
} }));
vi.mock("@capacitor/browser", () => ({ Browser: { ...browser, addListener: async () => ({ remove: async () => {} }) } }));

const kept = () => JSON.parse(localStorage.getItem("gu_app_verifier") ?? "{}") as { verifier?: string; challenge?: string };
const verifierSent = () => kept().verifier;
/** The link the server sends back for the sign-in now kept on the phone. */
const link = (query: string, ch = kept().challenge) => `growup://login?${query}&ch=${ch}`;
beforeEach(() => { localStorage.clear(); app.handlers = {}; app.launch = undefined; browser.close.mockClear() });

it("opens the browser with the verifier's hash only, and gives the verifier back once with the link", async () => {
  await openGoogle();
  const url = (browser.open.mock.calls[0] as unknown as [{ url: string }])[0].url;
  const verifier = verifierSent()!;
  expect(url).not.toContain(verifier);
  expect(url).toContain(`app=${kept().challenge}`);
  const back = vi.fn();
  await listen(back, () => {});
  app.handlers.appUrlOpen({ url: link("ve=t") });
  app.handlers.appUrlOpen({ url: link("ve=t") });
  expect(back).toHaveBeenCalledOnce();
  expect(back).toHaveBeenCalledWith({ ve: "t", verifier, result: undefined });
  expect(browser.close).toHaveBeenCalledOnce();
});

it("takes the link the app was relaunched with, and not twice if the same link also arrives as an event", async () => {
  await openGoogle();
  app.launch = { url: link("ve=t") };
  const back = vi.fn();
  await listen(back, () => {});
  app.handlers.appUrlOpen({ url: link("ve=t") });
  expect(back).toHaveBeenCalledOnce();
  await listen(back, () => {});
  expect(back).toHaveBeenCalledOnce();
});

it("ignores a link after ten minutes, one it did not start, and other links; passes cancel and error", async () => {
  await openGoogle();
  const old = kept().challenge;
  const now = vi.spyOn(Date, "now").mockReturnValue(Date.now() + 11 * 60_000);
  const back = vi.fn();
  await listen(back, () => {});
  app.handlers.appUrlOpen({ url: link("ve=t", old) });
  app.handlers.appUrlOpen({ url: link("ket-qua=huy", old) });
  now.mockRestore();
  await openGoogle();
  app.handlers.appUrlOpen({ url: "growup://other?ve=t" });
  app.handlers.appUrlOpen({ url: link("ve=t", old) });
  expect(back).not.toHaveBeenCalled();
  app.handlers.appUrlOpen({ url: link("ket-qua=huy") });
  expect(back).toHaveBeenCalledWith(expect.objectContaining({ result: "huy" }));
});

it("a late link of sign-in A, arriving during sign-in B, changes nothing, and B still signs in", async () => {
  await openGoogle();
  const a = kept().challenge;
  await openGoogle();
  const verifier = verifierSent();
  const back = vi.fn();
  app.launch = { url: link("ket-qua=loi", a) };
  await listen(back, () => {});
  app.handlers.appUrlOpen({ url: link("ve=old", a) });
  app.handlers.appUrlOpen({ url: "growup://login?ve=old" });
  expect(back).not.toHaveBeenCalled();
  expect(browser.close).not.toHaveBeenCalled();
  expect(verifierSent()).toBe(verifier);
  app.handlers.appUrlOpen({ url: link("ve=new") });
  expect(back).toHaveBeenCalledWith({ ve: "new", verifier, result: undefined });
});

it("shows a sign-in as waiting without taking its verifier", async () => {
  const { waiting, cameBack } = await import("./appLogin");
  expect(waiting()).toBe(false);
  await openGoogle();
  app.launch = { url: link("ve=t") };
  expect([waiting(), await cameBack(), waiting()]).toEqual([true, true, true]);
  app.launch = { url: link("ve=t", "other") };
  expect(await cameBack()).toBe(false);
});
