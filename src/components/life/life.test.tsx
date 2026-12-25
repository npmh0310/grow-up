import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toast } from "@/components/layout/Toast";
import { DayLine } from "@/components/lines/Lines";
import { SheetHost } from "@/components/sheets/SheetHost";
import { vietnamDate } from "@/lib/dates";
import { birthdayAt, SHOW_LINKS, type AppState } from "@/store/model";
import { emptyState, sampleState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider, StoreReady } from "@/store/StoreProvider";
import { LetterDue } from "./Letters";
import { LifeView } from "./LifeView";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/preview/life" }));

const today = vietnamDate(new Date());
const saved = (): AppState => JSON.parse(localStorage.getItem(STORAGE_KEY)!);

function setup(state: AppState = sampleState(today)) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render(<StoreProvider initialDay={today}><StoreReady><LifeView /></StoreReady><SheetHost /><Toast /></StoreProvider>);
  return userEvent.setup();
}
const filter = (name: RegExp) => within(screen.getByRole("group", { name: "Lọc theo trạng thái" })).getByRole("button", { name });
const items = () => screen.getAllByRole("button", { name: /^(Muốn làm|Đang làm|Đã làm):/ }).map((item) => item.textContent);

beforeEach(() => {
  localStorage.clear();
  push.mockClear();
});

describe("LifeView", () => {
  it("counts lived items, filters by status and adds from the button beside the title", async () => {
    const user = setup();
    expect(screen.getByText("/100 đã làm")).toHaveTextContent("1/100");
    expect(screen.getByText("Đã viết 3 điều")).toBeInTheDocument();
    await user.click(filter(/^Muốn/));
    expect(items()).toHaveLength(2);
    expect(items()[0]).not.toContain("Chạy 10km");
    await user.click(filter(/^Đã/));
    expect(items()[0]).toContain("Nấu một bữa cơm");

    await user.click(screen.getByRole("button", { name: "Thêm điều muốn làm" }));
    await user.type(screen.getByRole("textbox", { name: "Điều muốn làm" }), "Lặn ngắm san hô{Enter}");
    expect(saved().life.at(-1)?.title).toBe("Lặn ngắm san hô");
    // Back to all, so the new item is in view.
    expect(filter(/^Tất cả/)).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("/100 đã làm")).toHaveTextContent("1/100");
    expect(screen.getByText("Đã viết 4 điều")).toBeInTheDocument();
  });

  it("empty: six suggestions, one tap adds", async () => {
    const user = setup(emptyState());
    const suggestions = screen.getAllByRole("listitem");
    expect(suggestions).toHaveLength(6);
    await user.click(screen.getByRole("button", { name: "Bơi được 1km" }));
    expect(saved().life).toMatchObject([{ title: "Bơi được 1km", area: "Sức khỏe" }]);
    expect(items()).toHaveLength(1);
  });
});

describe("LifeForm", () => {
  it.skipIf(!SHOW_LINKS)("turns an item into a goal with its name and link", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: /Ngắm cực quang/ }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Đưa vào Năm nay" }));
    const sheet = screen.getByRole("dialog", { name: "Mục tiêu mới" });
    expect(within(sheet).getByLabelText("Tên mục tiêu")).toHaveValue("Ngắm cực quang một lần trong đời");
    await user.click(within(sheet).getByRole("button", { name: "Tạo mục tiêu" }));
    const goal = saved().goals.at(-1)!;
    expect(goal).toMatchObject({ title: "Ngắm cực quang một lần trong đời", lifeId: "l-aurora", status: "active" });
    expect(push).toHaveBeenCalledWith(`/preview/year/${goal.id}`);
    expect(items().find((text) => text?.includes("cực quang"))).toContain("→ Ngắm cực quang");
  });

  it("marks lived with a memory, reopens, edits and deletes with undo", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: /Ngắm cực quang/ }));
    let sheet = screen.getByRole("dialog");
    await user.type(within(sheet).getByLabelText(/Ghi một kỷ niệm/), "Trời xanh lá");
    await user.click(within(sheet).getByRole("button", { name: "Đã làm" }));
    expect(saved().life.find((item) => item.id === "l-aurora")).toMatchObject({ doneAt: today, memory: "Trời xanh lá" });
    expect(screen.getByText("/100 đã làm")).toHaveTextContent("2/100");
    expect(screen.getByText("Đã viết 3 điều")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Ngắm cực quang/ }));
    sheet = screen.getByRole("dialog");
    await user.selectOptions(within(sheet).getByLabelText("Lĩnh vực"), "Tinh thần");
    await user.click(within(sheet).getByRole("button", { name: "Lưu" }));
    expect(saved().life.find((item) => item.id === "l-aurora")?.area).toBe("Tinh thần");

    await user.click(screen.getByRole("button", { name: /Ngắm cực quang/ }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Mở lại" }));
    expect(saved().life.find((item) => item.id === "l-aurora")?.doneAt).toBeUndefined();

    await user.click(screen.getByRole("button", { name: /Ngắm cực quang/ }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Xóa" }));
    expect(saved().life.some((item) => item.id === "l-aurora")).toBe(false);
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(saved().life.some((item) => item.id === "l-aurora")).toBe(true);
  });

  it.skipIf(!SHOW_LINKS)("links to the goal it became", async () => {
    const user = setup();
    await user.click(screen.getByRole("button", { name: /Leo Fansipan/ }));
    const sheet = screen.getByRole("dialog");
    expect(within(sheet).getByRole("link", { name: "Chạy 10km không nghỉ" })).toHaveAttribute("href", "/preview/year/g-run");
    // Already being pursued, so no second "turn into goal".
    expect(within(sheet).queryByRole("button", { name: "Đưa vào Năm nay" })).not.toBeInTheDocument();
  });
});

describe("daily line and life map", () => {
  it("writes today's line, then opens the current year on the map with it", async () => {
    const user = setup(emptyState());
    render(<StoreProvider initialDay={today}><StoreReady><DayLine day={today} /></StoreReady><SheetHost /></StoreProvider>);
    await user.click(await screen.findByRole("button", { name: /Hôm nay có gì đáng nhớ/ }));
    await user.type(screen.getByLabelText("Điều đáng nhớ"), "Gọi cho mẹ.");
    await user.click(screen.getByRole("button", { name: "Lưu" }));
    expect(saved().lines).toEqual([{ id: today, text: "Gọi cho mẹ." }]);
  });
  it("asks for a birth date once, then opens a year from the map", async () => {
    const user = setup({ ...emptyState(), lines: [{ id: today, text: "Gọi cho mẹ." }] });
    await user.click(filter(/^Bản đồ/));
    await user.click(screen.getByRole("button", { name: "Xem bản đồ" }));
    expect(saved().birth).toBeUndefined();
    fireEvent.change(screen.getByLabelText("Ngày sinh"), { target: { value: "2002-04-10" } });
    await user.click(screen.getByRole("button", { name: "Xem bản đồ" }));
    expect(saved().birth).toBe("2002-04-10");
    screen.getByRole("button", { name: /^Bản đồ 80 năm/ }).focus();
    await user.keyboard("{Enter}");
    expect(await screen.findByText("Gọi cho mẹ.")).toBeInTheDocument();
  });
  it("locks a letter until its day", async () => {
    const user = setup(emptyState());
    await user.click(filter(/^Bản đồ/));
    await user.click(screen.getByRole("button", { name: "Viết thư" }));
    await user.type(screen.getByLabelText("Gửi mình của sau này"), "Bí mật nhỏ");
    await user.click(screen.getByRole("button", { name: /^Khóa tới/ }));
    const [letter] = saved().letters;
    expect(letter.opensOn).toBe(birthdayAt(today, 1));
    await user.click(screen.getByRole("button", { name: /^Mở ngày/ }));
    expect(screen.getByRole("dialog", { name: "Thư đang khóa" })).toBeInTheDocument();
    expect(screen.queryByText("Bí mật nhỏ")).not.toBeInTheDocument();
    expect(saved().letters[0].openedAt).toBeUndefined();
  });
  it("offers a due letter on Home until it is opened", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...emptyState(), letters: [{ id: "a", text: "Bí mật nhỏ", writtenOn: "2025-01-01", opensOn: today }] }));
    render(<StoreProvider initialDay={today}><StoreReady><LetterDue /></StoreReady><SheetHost /></StoreProvider>);
    await userEvent.click(await screen.findByRole("button", { name: /gửi thư/ }));
    expect(screen.getByText("Bí mật nhỏ")).toBeInTheDocument();
    expect(saved().letters[0].openedAt).toBe(today);
    expect(screen.queryByRole("button", { name: /gửi thư/, hidden: true })).not.toBeInTheDocument();
  });
});
