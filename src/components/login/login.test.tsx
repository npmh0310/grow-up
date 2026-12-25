import { act, render, screen, waitFor } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { newSyncCode } from "@/lib/syncCode";
import { emptyState } from "@/store/seed";
import { StoreProvider, StoreReady, useNet, useOverlay } from "@/store/StoreProvider";
import { STORAGE_KEY } from "@/store/storage";
import { readAccount, readLink, writeLink } from "@/store/sync";
import { FirstVisit } from "./FirstVisit";
import { LoginView } from "./LoginView";

const replace = vi.hoisted(() => vi.fn());
const router = vi.hoisted(() => ({ replace }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const task = (id: string) => ({ id, title: id, focus: false });
const stored = () => JSON.parse(localStorage.getItem(STORAGE_KEY)!).tasks.map((entry: { id: string }) => entry.id).sort();
const ShowToast = () => <p>{useOverlay().toast?.message}</p>;
const login = (result?: string) => render(<StoreProvider initialDay="2026-12-25" canSignIn><StoreReady><LoginView result={result} /></StoreReady><ShowToast /></StoreProvider>);

/** The server: one account, and the data under each code. */
let account: string | null;
let data: Map<string, { version: number; state: unknown }>;
beforeEach(() => {
  localStorage.clear(); replace.mockClear(); account = null; data = new Map();
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => {
    if (init.method === "DELETE") { account = null; data.clear(); return Response.json({ ok: true }); }
    if (url === "/api/account") { account ??= JSON.parse(String(init.body)).code; return Response.json({ code: account, email: "an@example.com" }); }
    if (!url.startsWith("/api/sync")) return Response.json({});
    const code = new Headers(init.headers).get("authorization")!.replace("Bearer ", "");
    const row = data.get(code);
    if (init.method !== "PUT") return row ? Response.json(row) : Response.json({}, { status: 404 });
    const sent = JSON.parse(String(init.body));
    if ((row?.version ?? 0) !== sent.version) return Response.json(row, { status: 409 });
    data.set(code, { version: sent.version + 1, state: sent.state });
    return Response.json({ version: sent.version + 1 });
  }));
});
afterEach(() => vi.unstubAllGlobals());

it("signing in brings the account's data and keeps what this device had", async () => {
  account = newSyncCode();
  data.set(account, { version: 3, state: { ...emptyState(), tasks: [task("cu")] } });
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyState(), tasks: [task("moi")] }));
  writeLink({ code: newSyncCode(), version: 0, base: null });
  login("xong");
  await waitFor(() => expect(replace).toHaveBeenCalledWith("/"));
  expect(stored()).toEqual(["cu", "moi"]);
  expect([readLink()?.code, readAccount()]).toEqual([account, "an@example.com"]);
});

it("the first device keeps its own code", async () => {
  const mine = newSyncCode();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyState(), tasks: [task("moi")] }));
  writeLink({ code: mine, version: 0, base: null });
  login("xong");
  await waitFor(() => expect(replace).toHaveBeenCalled());
  expect([account, readLink()?.code]).toEqual([mine, mine]);
});

it("a failed sync leaves the old code in place", async () => {
  const mine = newSyncCode();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyState(), tasks: [task("moi")] }));
  writeLink({ code: mine, version: 0, base: null });
  account = newSyncCode();
  const answer = vi.mocked(fetch).getMockImplementation()!;
  vi.mocked(fetch).mockImplementation(async (url, init) => String(url).startsWith("/api/sync") ? Promise.reject(new TypeError("offline")) : answer(url, init));
  login("xong");
  await screen.findByText(/Chưa đồng bộ được/);
  expect([readLink()?.code, readAccount(), stored().join()]).toEqual([mine, null, "moi"]);
  expect(replace).not.toHaveBeenCalled();
});

it("says so when Google was cancelled, and lets the person in without an account", async () => {
  login("huy");
  await screen.findByText(/Bạn chưa đăng nhập/);
  screen.getByRole("button", { name: "Dùng không cần tài khoản" }).click();
  expect(replace).toHaveBeenCalledWith("/");
});

it("deleting the account keeps this device's data, and other devices stop syncing with theirs", async () => {
  const mine = newSyncCode();
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyState(), tasks: [task("moi")] }));
  writeLink({ code: mine, version: 0, base: null });
  let store!: ReturnType<typeof useNet>;
  const Peek = () => { const now = useNet(); useEffect(() => { store = now; }); return <p>{now.sync.code ? "đang nối" : "một mình"}</p>; };
  const view = render(<StoreProvider initialDay="2026-12-25" canSignIn><StoreReady><Peek /></StoreReady></StoreProvider>);
  await waitFor(() => expect(data.size).toBe(1), { timeout: 3000 });
  await waitFor(() => expect(readLink()?.version).toBe(1));
  const elsewhere = localStorage.getItem("growup:sync")!;
  await act(async () => { expect(await store.sync.forget()).toBeNull(); });
  expect([readLink(), stored().join(), data.size]).toEqual([null, "moi", 0]);
  view.unmount();
  // The other device still holds the old link.
  localStorage.setItem("growup:sync", elsewhere);
  render(<StoreProvider initialDay="2026-12-25" canSignIn><StoreReady><Peek /></StoreReady></StoreProvider>);
  await screen.findByText("đang nối");
  await screen.findByText("một mình", {}, { timeout: 3000 });
  expect([readLink(), stored().join(), data.size]).toEqual([null, "moi", 0]);
});

it("greets only someone new, once, and only when sign-in is set up", async () => {
  const home = (canSignIn: boolean) => render(<StoreProvider initialDay="2026-12-25" canSignIn={canSignIn}><StoreReady><FirstVisit>Trang chủ</FirstVisit></StoreReady></StoreProvider>);
  let view = home(false); await screen.findByText("Trang chủ"); view.unmount();
  view = home(true); await waitFor(() => expect(replace).toHaveBeenCalledWith("/login")); view.unmount();
  replace.mockClear();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(emptyState()));
  view = home(true); await screen.findByText("Trang chủ"); view.unmount();
  localStorage.removeItem(STORAGE_KEY); localStorage.setItem("growup:welcomed", "1");
  home(true); await screen.findByText("Trang chủ");
  expect(replace).not.toHaveBeenCalled();
});
