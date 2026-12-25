import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Toast } from "@/components/layout/Toast";
import { newSyncCode } from "@/lib/syncCode";
import type { AppState } from "@/store/model";
import type { Known } from "@/store/people";
import { emptyState, sampleState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import type { Post } from "@/store/posts";
import { HabitRow } from "@/components/habits/HabitRow";
import { LateSheets } from "@/components/sheets/LateSheets";
import { StoreProvider, StoreReady, useStore } from "@/store/StoreProvider";
import { writeAccount, writeLink } from "@/store/sync";
import { FriendsView } from "./FriendsView";
import { ProfileView } from "./ProfileView";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/ban-be" }));

vi.mock("@/lib/photo", async (real) => ({ ...await real<object>(), shrinkPhoto: async () => new Blob([new Uint8Array([255, 216])], { type: "image/jpeg" }) }));

const today = "2026-12-23", code = newSyncCode(), nam = { handle: "nam.chay", name: "Nam" };
let posts: Post[] = [], friendIn = false;
let known: Known, answers: Record<string, unknown>, sent: { url: string; method: string; body: Record<string, unknown> }[];
const saved = (): AppState => JSON.parse(localStorage.getItem(STORAGE_KEY)!);
const people = () => sent.filter((one) => one.url === "/api/person" && one.method !== "PATCH").map((one) => one.body);
const joined = () => sent.filter((one) => one.url === "/api/friends" && one.method === "PUT");

function setup(ui: ReactNode, state = emptyState(), signedIn = true) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (signedIn) { writeLink({ code, version: 1, base: state }); writeAccount("lan@example.com"); }
  render(<StoreProvider initialDay={today} canSignIn><StoreReady>{ui}</StoreReady><Toast /><LateSheets /></StoreProvider>);
  return userEvent.setup();
}
beforeEach(() => {
  localStorage.clear(); sent = []; posts = []; friendIn = false; URL.createObjectURL = () => "blob:x"; URL.revokeObjectURL = () => {}; location.hash = ""; answers = {};
  known = { me: { handle: "lan", name: "Lan", open: true }, asks: [], asked: [], blocked: [] };
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit = {}) => {
    const body = init.body ? JSON.parse(String(init.body)) : {};
    sent.push({ url, method: init.method ?? "GET", body });
    if (url === "/api/sync") return Response.json({ version: 1 });
    if (url === "/api/friends") return Response.json(init.method === "PATCH" ? { views: body.pairs.map(() => friendIn ? { day: today, streak: 1, rescue: 0, savesLeft: 2, late: false, week: [], nudgesLeft: 3, nudge: null, friend: { name: "Nam", done: false, habits: [], tasks: { done: 0, total: 0 } } } : null) } : {});
    if (url === "/api/post" && !init.method?.match(/PUT|POST/)) return Response.json({ posts });
    if (url !== "/api/person") return Response.json({});
    const key = Object.keys(answers).find((name) => name in body);
    return key ? Response.json(answers[key], { status: (answers[key] as { error?: string }).error ? 409 : 200 }) : Response.json({ known });
  }));
});
afterEach(() => vi.unstubAllGlobals());

it("without an account there is only the way to sign in", async () => {
  setup(<FriendsView />, emptyState(), false);
  expect(await screen.findByRole("link", { name: /Đăng nhập để follow/ })).toHaveAttribute("href", "/login");
  expect(sent.some((one) => one.url === "/api/person")).toBe(false);
});
it("makes a name, with a suggestion, and says when it is taken", async () => {
  known.me = null; answers.name = { error: "Tên riêng này đã có người dùng." };
  const user = setup(<ProfileView />);
  await user.click(await screen.findByRole("button", { name: "Tạo tên riêng" }));
  await user.type(screen.getByLabelText("Tên bạn bè sẽ thấy"), "Lan Đỗ");
  expect(screen.getByLabelText("Tên riêng")).toHaveValue("@lan.do");
  await user.click(screen.getByRole("button", { name: "Lưu" }));
  expect((await screen.findAllByText("Tên riêng này đã có người dùng.")).length).toBeGreaterThan(0);
  expect(people()).toEqual([{ name: "Lan Đỗ", handle: "lan.do", open: true }]);
});
it("finds someone from a shared link and asks; the sample never goes along", async () => {
  answers.find = { found: { ...nam, standing: "new" } };
  location.hash = "#tim=nam.chay";
  const user = setup(<FriendsView />, sampleState(today));
  await user.click(await screen.findByRole("button", { name: "Follow" }));
  await waitFor(() => expect(saved().friends).toHaveLength(1));
  const [friend] = saved().friends;
  expect(people()).toEqual([{ find: "nam.chay" }, { ask: "nam.chay", code: friend.code, me: friend.me }]);
  expect([joined()[0].body.habits, saved().habits]).toEqual([[], []]);
});
it("stays on the people after a first follow", async () => {
  answers.find = { found: { ...nam, standing: "new" } };
  const user = setup(<FriendsView />, emptyState());
  await user.type(await screen.findByLabelText("Tìm bạn theo tên riêng"), "nam.chay{Enter}");
  await user.click(await screen.findByRole("button", { name: "Follow" }));
  await waitFor(() => expect(saved().friends).toHaveLength(1));
  expect(screen.getByRole("button", { name: "Mọi người" })).toHaveAttribute("aria-pressed", "true");
});
it("keeps nothing when asking fails, and gives the pair up again", async () => {
  answers.find = { found: { ...nam, standing: "new" } }; answers.ask = { error: "Bạn đã mời người này rồi." };
  const user = setup(<FriendsView />);
  await user.type(await screen.findByLabelText("Tìm bạn theo tên riêng"), "@Nam.Chay{Enter}");
  await user.click(await screen.findByRole("button", { name: "Follow" }));
  expect(await screen.findByText("Bạn đã mời người này rồi.")).toBeInTheDocument();
  expect(saved().friends).toEqual([]);
  expect(sent.some((one) => one.url === "/api/friends" && one.method === "DELETE")).toBe(true);
});
it("accepts with the pair that came along, or refuses and blocks", async () => {
  const ask = { ...nam, code: newSyncCode() }; known.asks = [ask, { handle: "ha", name: "Hà", code: newSyncCode() }];
  const user = setup(<FriendsView />);
  await user.click(await screen.findByRole("button", { name: "Bỏ follow của Hà" }));
  known = { ...known, asks: [ask] };
  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Bỏ và chặn" }));
  await waitFor(() => expect(screen.queryByText("@ha")).not.toBeInTheDocument());
  expect(people()).toEqual([{ block: "ha" }]);
  await user.click(screen.getByRole("button", { name: "Follow lại Nam" }));
  await waitFor(() => expect(saved().friends).toMatchObject([{ code: ask.code, name: "Lan" }]));
});
const pal = { id: "f", code: newSyncCode(), me: newSyncCode(), name: "Lan" };
const habit = { id: "h", title: "Đi bộ", icon: "book", days: [0, 1, 2, 3, 4, 5, 6], since: today, log: [] } as unknown as AppState["habits"][number];
it("finishing something offers a camera, and the photo goes out with its name", async () => {
  friendIn = true;
  const user = setup(<FirstHabit />, { ...emptyState(), habits: [habit], friends: [pal] });
  await waitFor(() => expect(sent.some((one) => one.url === "/api/friends")).toBe(true));
  await user.click(await screen.findByRole("button", { name: /Đi bộ/, pressed: false }).catch(() => screen.getByRole("checkbox", { name: /Đi bộ/ })));
  await user.click(await screen.findByRole("button", { name: "Chụp khoe bạn bè" }));
  await user.upload(screen.getByLabelText("Chọn ảnh khoe bạn bè"), new File(["x"], "a.jpg", { type: "image/jpeg" }));
  await user.type(await screen.findByLabelText("Viết một dòng"), "Vui");
  await user.click(screen.getByRole("button", { name: "Khoe với bạn bè" }));
  await waitFor(() => expect(sent.find((one) => one.url === "/api/post" && one.method === "PUT")?.body).toMatchObject({ title: "Đi bộ", words: "Vui", photo: "/9g=" }));
});
function FirstHabit() { const { state } = useStore(); return <ul><HabitRow habit={state.habits[0]} day={today} tone={0} /></ul>; }
it("shows friends' photos and new flames, and a like is sent", async () => {
  posts = [
    { id: "p1", name: "Nam", handle: "nam.chay", mine: false, title: "Chạy 4km", words: "Mệt", photo: true, streak: null, at: `${today}T03:00:00Z`, likes: 2, liked: false },
    { id: "p2", name: "Nam", handle: "nam.chay", mine: false, title: "flame", words: "", photo: false, streak: 7, at: `${today}T02:00:00Z`, likes: 0, liked: false },
  ];
  const user = setup(<FriendsView />, { ...emptyState(), friends: [pal] });
  expect(await screen.findByText(/lên lửa hồng, 7 ngày/)).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Thả tim, 2 tim" }));
  expect(screen.getByRole("button", { name: "Thả tim, 3 tim", pressed: true })).toBeInTheDocument();
  expect(sent.find((one) => one.url === "/api/post" && one.method === "POST")?.body).toEqual({ like: "p1", on: true });
  await user.click(screen.getByRole("button", { name: "Xem ảnh của Nam: Chạy 4km" }));
  expect(within(screen.getByRole("dialog", { name: "Chạy 4km" })).getByText("Mệt")).toBeInTheDocument();
});
