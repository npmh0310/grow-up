import { render, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { StoreProvider, StoreReady } from "@/store/StoreProvider";
import { writeAccount } from "@/store/sync";
import { FirstVisit } from "./FirstVisit";

/* Android killed the app during Google sign-in and reopened it on Home with the link in `getLaunchUrl`. */
const replace = vi.hoisted(() => vi.fn());
const native = vi.hoisted(() => ({ on: true, launch: undefined as { url: string } | undefined }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("@/lib/device", () => ({ inApp: () => native.on }));
vi.mock("@capacitor/app", () => ({ App: { getLaunchUrl: async () => native.launch } }));

const home = () => render(<StoreProvider initialDay="2026-12-25" canSignIn={false}><StoreReady><FirstVisit>Trang chủ</FirstVisit></StoreReady></StoreProvider>);
const started = (until = Date.now() + 60_000) => localStorage.setItem("gu_app_verifier", JSON.stringify({ verifier: "v", challenge: "c", until }));
const later = () => new Promise((done) => setTimeout(done, 50));
beforeEach(() => { localStorage.clear(); replace.mockClear(); native.on = true; native.launch = { url: "growup://login?ve=t&ch=c" }; });

it("goes to /login when the app is relaunched by a live sign-in link", async () => {
  started();
  home();
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/login"));
});

it.each([
  ["on the web", () => { native.on = false; started(); }],
  ["with an old verifier", () => started(Date.now() - 1)],
  ["with no sign-in started", () => {}],
  ["when opened some other way", () => { started(); native.launch = undefined; }],
  ["when the link is from an older try", () => { started(); native.launch = { url: "growup://login?ve=t&ch=old" }; }],
  ["when already signed in", () => { started(); writeAccount("an@example.com"); }],
])("stays on Home %s", async (_, setup) => {
  setup();
  home();
  await later();
  expect(replace).not.toHaveBeenCalled();
});
