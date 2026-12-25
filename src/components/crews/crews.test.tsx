import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { FriendsView } from "@/components/friends/FriendsView";
import { HabitRow } from "@/components/habits/HabitRow";
import { Toast } from "@/components/layout/Toast";
import { newSyncCode } from "@/lib/syncCode";
import type { Crew, Mate, Note } from "@/store/crews";
import type { AppState } from "@/store/model";
import { emptyState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider, StoreReady, useStore } from "@/store/StoreProvider";
import { writeAccount, writeLink } from "@/store/sync";
import { CrewView } from "./CrewView";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/ban-be" }));

const today = "2026-12-23", code = newSyncCode();
const mate = (name: string, more: Partial<Mate> = {}): Mate => ({ key: name, name, mine: false, rest: false, items: [], hearts: 0, liked: false, nudgesLeft: 3, gave: 0, ...more });
const run = { id: "run", title: "Chạy bộ", icon: "run", since: "2026-12-01", log: [] }, report = { id: "report", title: "Viết báo cáo", day: today, focus: false };
let crew: Crew, notes: Note[], sent: Record<string, unknown>[], refuse: string | null;

function setup(ui: ReactNode) {
  const state: AppState = { ...emptyState(), habits: [run], tasks: [report] };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  writeLink({ code, version: 1, base: state }); writeAccount("lan@example.com");
  render(<StoreProvider initialDay={today} canSignIn><StoreReady>{ui}</StoreReady><Toast /></StoreProvider>);
  return userEvent.setup();
}
const said = (key: string) => sent.filter((body) => key in body);
beforeEach(() => {
  localStorage.clear(); sent = []; notes = []; refuse = null; push.mockClear(); location.hash = ""; window.scrollTo = () => {};
  crew = { id: "crew-1", name: "Hội dậy sớm", unread: 0, streak: 6, kept: false, owner: true, pool: null, before: null, nudge: null, last: null, mates: [mate("Lan", { mine: true }), mate("Thảo", { items: [{ title: "Tập vai", done: true }] }), mate("Hà", { items: [{ title: "Học Anh", done: false }] })] };
  let tag = 0;
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => {
    if (url === "/api/person") return Response.json({ known: { me: { handle: "lan", name: "Lan", open: true }, asks: [], asked: [], blocked: [] } });
    if (!url.startsWith("/api/crew")) return Response.json(url === "/api/post" ? { posts: [] } : { version: 1 });
    if (init.body) {
      const body = JSON.parse(String(init.body));
      sent.push(body);
      if (refuse) return Response.json({ error: refuse }, { status: 409 });
      if (body.ready) crew = { ...crew, mates: crew.mates.map((one) => one.mine ? { ...one, items: body.ready } : one) };
      if (body.seen) crew = { ...crew, unread: 0 };
      if (body.say) notes = [...notes, { id: body.say.id, mine: true, name: "Lan", kind: "text", words: body.say.words, photo: false, at: new Date().toISOString() }];
      if (body.unsay) notes = notes.filter((note) => note.id !== body.unsay);
      if (body.ticks) crew = { ...crew, mates: crew.mates.map((one) => one.mine ? { ...one, items: one.items.map((item) => body.ticks[0].done.includes(item.id) ? { ...item, done: true } : item) } : one) };
    }
    return Response.json({ day: today, crews: [crew], friends: [{ handle: "ha", name: "Hà", crews: ["crew-1"] }, { handle: "nam", name: "Nam", crews: [] }], notes, tag: String(++tag) });
  }));
});
afterEach(() => vi.unstubAllGlobals());

it("each picks their own tasks, then the group sees them and ticks follow by themselves", async () => {
  function Habit() { const { state } = useStore(); return <HabitRow habit={state.habits[0]} day={today} tone={0} />; }
  const user = setup(<><CrewView id="crew-1" /><Habit /></>);
  expect(await screen.findByText("2/3 người sẵn sàng")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Sẵn sàng" }));
  expect(said("ready")).toEqual([]);
  await user.click(screen.getByRole("button", { name: /Chạy bộ\s*Thói quen/ }));
  await user.click(screen.getByRole("button", { name: "Sẵn sàng" }));
  expect(said("ready")).toMatchObject([{ crew: "crew-1", ready: [{ id: "run", title: "Chạy bộ", done: false }] }]);
  expect(await screen.findByText("1/3 người đã xong phần mình")).toBeInTheDocument();
  expect(screen.getByText("Còn Học Anh")).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Xong: Chạy bộ" }));
  await waitFor(() => expect(said("ticks")).toMatchObject([{ ticks: [{ crew: "crew-1", day: today, done: ["run"], open: [] }] }]), { timeout: 4000 });
  expect(await screen.findByText("2/3 người đã xong phần mình")).toBeInTheDocument();
});
it("does not ask over and over when the server keeps another answer", async () => {
  crew.mates[0].items = [{ id: "run", title: "Chạy bộ", done: true }];
  setup(<CrewView id="crew-1" />);
  await waitFor(() => expect(said("ticks")).toMatchObject([{ ticks: [{ done: [], open: ["run"] }] }]), { timeout: 4000 });
  await act(() => new Promise((done) => setTimeout(done, 1500)));
  expect(said("ticks")).toHaveLength(1);
});
it("last time's habits are picked again, its tasks are not", async () => {
  crew.before = { day: "2026-12-22", open: false, items: [{ id: "run", title: "Chạy bộ", done: true }, { id: "report", title: "Viết báo cáo", done: false }] };
  setup(<CrewView id="crew-1" />);
  expect(await screen.findByRole("button", { name: /Chạy bộ\s*Thói quen/ })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: /Viết báo cáo/ })).toHaveAttribute("aria-pressed", "false");
});
it("cheers who is done and nudges who is not", async () => {
  crew.mates[0].rest = true;
  const user = setup(<CrewView id="crew-1" />);
  await user.click(await screen.findByRole("button", { name: "Thả tim cho Thảo, 0 tim" }));
  await user.click(screen.getByRole("button", { name: "Hối" }));
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Gửi" }));
  await waitFor(() => expect(said("nudge")).toMatchObject([{ nudge: "Hà", words: 0 }]));
  expect(said("heart")).toMatchObject([{ heart: "Thảo", on: true }]);
});
it("chats, keeps the words when sending fails, and takes back only one's own", async () => {
  crew.unread = 1;
  notes = [{ id: "n1", mine: false, name: "Hà", kind: "text", words: "Dậy chưa", photo: false, at: "2026-12-23T02:50:00Z" }, { id: "n2", mine: false, name: "Thảo", kind: "done", words: "3", photo: false, at: "2026-12-23T02:51:00Z" }];
  const user = setup(<CrewView id="crew-1" />);
  await user.click(await screen.findByRole("button", { name: /^Chat/ }));
  expect(await screen.findByText("Dậy chưa")).toBeInTheDocument();
  expect(screen.getByText("Thảo xong hết 3 việc")).toBeInTheDocument();
  await waitFor(() => expect(said("seen")).toHaveLength(1));
  refuse = "Không gửi được.";
  await user.type(screen.getByLabelText("Nhắn cho nhóm"), "Đang nè{Enter}");
  expect(await screen.findByText("Không gửi được.")).toBeInTheDocument();
  refuse = null;
  await user.click(screen.getByRole("button", { name: "Gửi" }));
  const mine = await screen.findByRole("button", { name: "Đang nè" });
  expect(screen.getByLabelText("Nhắn cho nhóm")).toHaveValue("");
  const [first, again] = said("say") as unknown as { say: { id: string } }[];
  expect(again.say.id).toBe(first.say.id);
  await user.click(mine); await user.click(screen.getByRole("button", { name: "Gỡ" }));
  await waitFor(() => expect(screen.queryByText("Đang nè")).not.toBeInTheDocument());
});
it("a kept day is announced once, and groups are in the third tab", async () => {
  crew = { ...crew, streak: 7, kept: true };
  const user = setup(<FriendsView />);
  expect(await screen.findByText("Hội dậy sớm: ai cũng xong phần mình")).toBeInTheDocument();
  expect(JSON.parse(localStorage.getItem("growup:crews")!).told["crew-1"].lit).toBe(today);
  await user.click(screen.getByRole("button", { name: "Nhóm" }));
  expect(screen.getByRole("link", { name: /Hội dậy sớm/ })).toHaveAttribute("href", "/ban-be/nhom/crew-1");
  await user.click(screen.getByRole("button", { name: "Nhóm mới" }));
  await user.type(screen.getByLabelText("Tên nhóm"), "Chạy sông");
  await user.click(screen.getByRole("button", { name: /Nam/ }));
  await user.click(screen.getByRole("button", { name: "Tạo nhóm" }));
  await waitFor(() => expect(push).toHaveBeenCalled());
  expect(said("create")).toMatchObject([{ create: { name: "Chạy sông", add: ["nam"] } }]);
  // Signing out leaves nothing of the others behind.
  writeAccount(null);
  expect(localStorage.getItem("growup:crews")).toBeNull();
});
