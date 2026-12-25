import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Toast } from "@/components/layout/Toast";
import { newSyncCode } from "@/lib/syncCode";
import type { FriendView } from "@/store/friends";
import type { AppState } from "@/store/model";
import { emptyState, sampleState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider, StoreReady } from "@/store/StoreProvider";
import { FriendsStrip } from "./FriendsStrip";
import { FriendsView } from "./FriendsView";
import { PairView } from "./PairView";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/preview/friends" }));

const today = "2026-12-23";
const friend = { id: "f", code: newSyncCode(), me: newSyncCode(), name: "Lan" };
const view = (change: Partial<FriendView> = {}): FriendView => ({ day: today, streak: 5, rescue: 0, savesLeft: 2, late: false, week: [], nudgesLeft: 3, nudge: null, friend: { name: "Nam", done: false, habits: [{ title: "Chạy 3km", done: false }], tasks: { done: 0, total: 2 } }, ...change });
let bodies: unknown[] = [], now: FriendView;
const saved = (): AppState => JSON.parse(localStorage.getItem(STORAGE_KEY)!);

function setup(ui: ReactNode, state: AppState = { ...emptyState(), friends: [friend] }) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render(<StoreProvider initialDay={today}><StoreReady>{ui}</StoreReady><Toast /></StoreProvider>);
  return userEvent.setup();
}
beforeEach(() => {
  localStorage.clear(); push.mockClear(); bodies = []; now = view(); location.hash = "";
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (url !== "/api/friends") return Response.json({});
    if (init?.body) bodies.push(JSON.parse(init.body as string));
    if (init?.method === "PATCH") return Response.json({ views: JSON.parse(init.body as string).pairs.map(() => now) });
    const me = (init?.headers as Record<string, string>)["x-member"];
    return Response.json(me ? { view: now } : { from: "Nam" });
  }));
});
afterEach(() => vi.unstubAllGlobals());

it("the pair page shows the friend's habits, tasks only as a number, and sends a nudge", async () => {
  const user = setup(<PairView id="f" />);
  const theirs = await screen.findByRole("region", { name: "Hôm nay của Nam" });
  expect(theirs).toHaveTextContent("Chạy 3km");
  expect(theirs).toHaveTextContent("0/2 việc riêng");
  await user.click(screen.getByRole("button", { name: "Hối Nam" }));
  await user.click(screen.getByRole("button", { name: "Tới lượt bạn đó" }));
  await user.click(screen.getByRole("button", { name: "Gửi" }));
  expect(bodies).toContainEqual({ nudge: 2 });
  expect(await screen.findByText("Đã hối Nam.")).toBeInTheDocument();
});
it("offers one action that fits: rescue, own turn, or nothing when both are done", async () => {
  now = view({ streak: 0, rescue: 9 });
  const user = setup(<FriendsView />);
  await user.click(await screen.findByRole("button", { name: "Cứu" }));
  expect(bodies).toContainEqual({ rescue: true });
  now = view({ friend: { ...view().friend!, done: true } });
  document.dispatchEvent(new Event("visibilitychange"));
  expect(await screen.findByRole("link", { name: "Làm" })).toHaveAttribute("href", "/preview/today");
});
it("a kept day drops in as a notice over the page", async () => {
  now = view({ streak: 7, week: [today], friend: { ...view().friend!, done: true } });
  setup(<FriendsStrip />);
  const notice = await screen.findByText("Lên lửa hồng");
  expect(notice.parentElement).toHaveTextContent("7 ngày liền");
  expect(push).not.toHaveBeenCalled();
});
it("inviting and joining drop the sample, so its habits never reach a friend", async () => {
  const user = setup(<FriendsStrip />, sampleState(today));
  await user.click(await screen.findByRole("button", { name: "Rủ bạn cùng giữ chuỗi" }));
  await user.type(screen.getByLabelText("Tên bạn bè sẽ thấy"), "Lan{Enter}");
  expect(await screen.findByRole("button", { name: "Gửi lời mời" })).toBeInTheDocument();
  expect(bodies[0]).toMatchObject({ name: "Lan", habits: [] });
  expect(saved()).toMatchObject({ sample: false, habits: [], friends: [{ name: "Lan" }] });
});
it("a link shows who sent it, then joins", async () => {
  location.hash = `#ban=${friend.code}`;
  const user = setup(<FriendsView />, emptyState());
  await user.click(await screen.findByRole("button", { name: "Xem lời mời" }));
  const sheet = await screen.findByRole("dialog", { name: "Nam rủ bạn giữ chuỗi" });
  await user.type(within(sheet).getByLabelText("Tên bạn bè sẽ thấy"), "Lan{Enter}");
  await vi.waitFor(() => expect(push).toHaveBeenCalledWith(`/preview/friends/${saved().friends[0].id}`));
  expect(saved().friends[0].code).toBe(friend.code);
});
it("asks before ending a streak", async () => {
  const user = setup(<PairView id="f" />);
  await screen.findByRole("region", { name: "Hôm nay của Nam" });
  await user.click(screen.getByRole("button", { name: "Hủy kết bạn" }));
  const sheet = screen.getByRole("dialog", { name: "Hủy kết bạn với Nam?" });
  expect(sheet).toHaveTextContent("Chuỗi 5 ngày sẽ mất");
  await user.click(within(sheet).getByRole("button", { name: "Hủy kết bạn" }));
  expect(saved().friends).toEqual([]);
});
