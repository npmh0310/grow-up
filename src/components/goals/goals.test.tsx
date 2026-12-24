import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Toast } from "@/components/layout/Toast";
import { SheetHost } from "@/components/sheets/SheetHost";
import { vietnamDate } from "@/lib/dates";
import { SHOW_LINKS, SHOW_MILESTONES, shiftDay, type AppState } from "@/store/model";
import { emptyState, sampleState } from "@/store/seed";
import { STORAGE_KEY } from "@/store/storage";
import { StoreProvider, StoreReady } from "@/store/StoreProvider";
import { GoalView } from "./GoalView";
import { YearView } from "./YearView";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/preview/year" }));

const today = vietnamDate(new Date());
const year = Number(today.slice(0, 4));
const saved = (): AppState => JSON.parse(localStorage.getItem(STORAGE_KEY)!);

function setup(ui: ReactNode, state: AppState = sampleState(today)) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render(<StoreProvider initialDay={today}><StoreReady>{ui}</StoreReady><SheetHost /><Toast /></StoreProvider>);
  return userEvent.setup();
}

beforeEach(() => {
  localStorage.clear();
  push.mockClear();
});

describe("YearView", () => {
  it("lists active goals with priority, progress and current stage; old unfinished goals stay visible; paused and done are folded", async () => {
    const state = sampleState(today);
    state.goals.push(
      { id: "g-old", title: "Học xong khóa tiếng Anh", year: year - 1, status: "active" },
      { id: "g-pause", title: "Tập đàn", year, status: "paused" },
      { id: "g-done", title: "Bỏ đường", year, status: "done" },
    );
    setup(<YearView />, state);
    const run = screen.getByRole("link", { name: /Chạy 10km không nghỉ/ });
    expect(run).toHaveAttribute("href", "/preview/year/g-run");
    expect(run).toHaveTextContent("Quan trọng:");
    expect(run).toHaveTextContent("3/10 km");
    expect(screen.getByRole("link", { name: /Học xong khóa tiếng Anh/ })).toHaveTextContent(`Năm ${year - 1}`);
    expect(screen.getByText(/3 mục tiêu đang làm/)).toBeInTheDocument();
    expect(screen.getByText("Tạm dừng (1)").closest("details")).not.toHaveAttribute("open");
    expect(screen.getByText("Đã xong (1)").closest("details")).toContainElement(screen.getByRole("link", { name: /Bỏ đường/, hidden: true }));
  });

  it("the first goal created becomes the priority and opens its page", async () => {
    const user = setup(<YearView />, emptyState());
    await user.click(screen.getByRole("button", { name: "Mục tiêu mới" }));
    const sheet = screen.getByRole("dialog", { name: "Mục tiêu mới" });
    await user.type(within(sheet).getByLabelText("Tên mục tiêu"), "Giảm cân");
    await user.click(within(sheet).getByRole("button", { name: "Theo con số" }));
    await user.clear(within(sheet).getByLabelText("Bắt đầu"));
    await user.type(within(sheet).getByLabelText("Bắt đầu"), "70");
    await user.type(within(sheet).getByLabelText("Đích"), "70");
    await user.type(within(sheet).getByLabelText("Đơn vị"), "kg");
    await user.click(within(sheet).getByRole("button", { name: "Tạo mục tiêu" }));
    expect(within(sheet).getByText("Đích phải khác số bắt đầu.")).toBeInTheDocument();

    await user.clear(within(sheet).getByLabelText("Đích"));
    await user.type(within(sheet).getByLabelText("Đích"), "65,5");
    expect(within(sheet).getByText(/Giảm dần/)).toBeInTheDocument();
    await user.click(within(sheet).getByRole("button", { name: "Tạo mục tiêu" }));
    const goal = saved().goals[0];
    expect(goal).toMatchObject({ title: "Giảm cân", year, status: "active", metric: { start: 70, target: 65.5, unit: "kg" } });
    expect(saved().priorityGoalId).toBe(goal.id);
    expect(push).toHaveBeenCalledWith(`/preview/year/${goal.id}`);
  });
});

describe("GoalView", () => {
  it("an unknown id says so and links back to Năm nay", () => {
    setup(<GoalView id="nope" />);
    expect(screen.getByRole("heading", { level: 1, name: "Không tìm thấy mục tiêu này" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Về Năm nay" })).toHaveAttribute("href", "/preview/year");
  });

  it.skipIf(!SHOW_LINKS)("lists every task of the goal, adds one without a day and brings it into today", async () => {
    const user = setup(<GoalView id="g-run" />);
    const section = screen.getByRole("region", { name: "Việc cần làm" });
    // Done work goes last; milestones stay hidden but keep their data.
    expect(within(section).getAllByRole("listitem").at(-1)).toHaveTextContent("Mua giày chạy vừa chân");
    expect(screen.queryByText("Chạy liên tục 5km")).not.toBeInTheDocument();
    await user.type(within(section).getByLabelText("Thêm việc cho mục tiêu"), "Tập giãn cơ{Enter}");
    expect(saved().tasks.at(-1)).toMatchObject({ title: "Tập giãn cơ", goalId: "g-run" });
    expect(saved().tasks.at(-1)?.day).toBeUndefined();
    expect(saved().milestones).toHaveLength(6);
    await user.click(within(section).getByRole("button", { name: "Đưa vào Hôm nay: Tập giãn cơ" }));
    expect(saved().tasks.at(-1)?.day).toBe(today);
    expect(within(section).getByRole("button", { name: "Quan trọng: Tập giãn cơ" })).toBeInTheDocument();
  });

  it("stands alone: no tasks, habits or 100 things; a goal without a number is just marked done", async () => {
    const state = sampleState(today);
    state.goals[0] = { ...state.goals[0], metric: undefined };
    const user = setup(<GoalView id="g-run" />, state);
    for (const text of ["Việc cần làm", "Thói quen", /100 điều/, "Chạy chậm 4km"]) expect(screen.queryByText(text)).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Đánh dấu xong mục tiêu" }));
    expect(saved().goals[0]).toMatchObject({ status: "done", lifeId: "l-fansipan" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it.skipIf(!SHOW_LINKS)("finishing a goal asks about the thing it came from, and only a yes marks it", async () => {
    const user = setup(<GoalView id="g-run" />);
    const life = () => saved().life.find((item) => item.id === "l-fansipan");
    const finish = async () => {
      await user.click(screen.getByRole("button", { name: "Tùy chọn mục tiêu" }));
      await user.click(screen.getByRole("menuitem", { name: "Đánh dấu xong" }));
    };
    await finish();
    expect(saved().goals[0].status).toBe("done");
    expect(screen.getByRole("dialog", { name: "Chúc mừng!" })).toHaveTextContent("Leo Fansipan bằng chân của mình");
    await user.click(screen.getByRole("button", { name: "Chưa, để sau" }));
    expect(life()?.doneAt).toBeUndefined();

    await user.click(screen.getByRole("button", { name: "Tùy chọn mục tiêu" }));
    await user.click(screen.getByRole("menuitem", { name: "Mở lại" }));
    await finish();
    await user.type(screen.getByLabelText("Ghi một kỷ niệm"), "Mây đẹp");
    await user.click(screen.getByRole("button", { name: "Đã làm" }));
    expect(life()).toMatchObject({ doneAt: today, memory: "Mây đẹp" });
  });

  it.skipIf(!SHOW_MILESTONES)("nests tasks under their stage and adds a step with the stage preset", async () => {
    const user = setup(<GoalView id="g-run" />);
    const stage = screen.getByRole("list", { name: "Việc của chặng Chạy liên tục 5km" });
    expect(within(stage).getByText("Chạy chậm 4km")).toBeInTheDocument();
    expect(within(stage).getByText("Chạy thử 5km cuối tuần")).toBeInTheDocument();
    // Tasks without a stage are listed apart.
    expect(screen.getByRole("region", { name: "Việc khác" })).toHaveTextContent("Mua giày chạy vừa chân");
    expect(screen.getByRole("region", { name: "Thói quen" })).toHaveTextContent("Đi bộ 15 phút");

    await user.click(screen.getByRole("button", { name: "Thêm việc cho chặng Chạy liên tục 8km" }));
    const sheet = screen.getByRole("dialog", { name: "Thêm việc" });
    expect(within(sheet).getByLabelText("Thuộc mục tiêu")).toHaveValue("g-run");
    expect(within(sheet).getByLabelText("Chặng")).toHaveValue("m-run-3");
  });

  it.skipIf(!SHOW_MILESTONES)("ticks, adds, renames, moves and deletes stages; tick and delete can be undone", async () => {
    const user = setup(<GoalView id="g-run" />);
    await user.click(screen.getByRole("button", { name: "Xong chặng: Chạy liên tục 5km" }));
    expect(saved().milestones.find((entry) => entry.id === "m-run-2")?.doneAt).toBe(today);
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(saved().milestones.find((entry) => entry.id === "m-run-2")?.doneAt).toBeUndefined();

    await user.type(screen.getByLabelText("Thêm chặng"), "Chạy giải 10km{Enter}");
    expect(saved().milestones.filter((entry) => entry.goalId === "g-run").at(-1)?.title).toBe("Chạy giải 10km");
    expect(screen.getByLabelText("Thêm chặng")).toHaveValue("");

    await user.click(screen.getByRole("button", { name: "Tùy chọn chặng: Chạy liên tục 8km" }));
    await user.click(screen.getByRole("menuitem", { name: "Đổi tên" }));
    const name = screen.getByLabelText("Tên chặng");
    await user.clear(name);
    await user.type(name, "Chạy 7km{Enter}");
    expect(saved().milestones.find((entry) => entry.id === "m-run-3")?.title).toBe("Chạy 7km");

    await user.click(screen.getByRole("button", { name: "Tùy chọn chặng: Chạy 7km" }));
    await user.click(screen.getByRole("menuitem", { name: "Lên trên" }));
    expect(saved().milestones.filter((entry) => entry.goalId === "g-run").map((entry) => entry.id).slice(0, 3)).toEqual(["m-run-1", "m-run-3", "m-run-2"]);

    await user.click(screen.getByRole("button", { name: "Tùy chọn chặng: Chạy liên tục 5km" }));
    await user.click(screen.getByRole("menuitem", { name: /Xóa chặng/ }));
    expect(saved().milestones.some((entry) => entry.id === "m-run-2")).toBe(false);
    // Its tasks stay in the goal, now without a stage.
    expect(saved().tasks.find((task) => task.id === "t1")).toMatchObject({ goalId: "g-run" });
    expect(saved().tasks.find((task) => task.id === "t1")?.milestoneId).toBeUndefined();
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(saved().tasks.find((task) => task.id === "t1")?.milestoneId).toBe("m-run-2");
  });

  it("sets priority and pauses from the menu; deleting goes back to Năm nay and keeps tasks and habits", async () => {
    const user = setup(<GoalView id="g-read" />);
    await user.click(screen.getByRole("button", { name: "Đánh dấu quan trọng" }));
    expect(saved().priorityGoalId).toBe("g-read");

    await user.click(screen.getByRole("button", { name: "Tùy chọn mục tiêu" }));
    await user.click(screen.getByRole("menuitem", { name: "Tạm dừng" }));
    expect(saved().goals.find((goal) => goal.id === "g-read")?.status).toBe("paused");
    expect(screen.getByText(/Đang tạm dừng/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Tùy chọn mục tiêu" }));
    await user.click(screen.getByRole("menuitem", { name: /Xóa mục tiêu/ }));
    expect(push).toHaveBeenCalledWith("/preview/year");
    expect(screen.getByRole("status")).toHaveTextContent("Đã xóa");
    expect(saved().goals.some((goal) => goal.id === "g-read")).toBe(false);
    expect(saved().tasks.find((task) => task.id === "t2")?.goalId).toBeUndefined();
    expect(saved().habits.find((habit) => habit.id === "h3")?.goalId).toBeUndefined();
  });

  it("records a measurement: no future day, reaching the target only suggests finishing", async () => {
    const user = setup(<GoalView id="g-run" />);
    await user.click(screen.getByRole("button", { name: "Ghi số đo" }));
    const sheet = screen.getByRole("dialog", { name: "Ghi số đo" });
    await user.type(within(sheet).getByLabelText("Giá trị (km)"), "10");
    expect(within(sheet).getByText(/Chạm đích rồi/)).toBeInTheDocument();
    const day = within(sheet).getByLabelText("Ngày đo");
    await user.clear(day);
    await user.type(day, shiftDay(today, 1));
    await user.click(within(sheet).getByRole("button", { name: "Ghi số đo" }));
    expect(day).toHaveAccessibleDescription(/chưa tới/);

    await user.clear(day);
    await user.type(day, today);
    await user.type(within(sheet).getByLabelText("Ghi chú"), "Mệt nhưng vui");
    await user.click(within(sheet).getByRole("button", { name: "Ghi số đo" }));
    expect(saved().metricLogs.at(-1)).toMatchObject({ goalId: "g-run", day: today, value: 10, note: "Mệt nhưng vui" });
    expect(saved().goals.find((goal) => goal.id === "g-run")?.status).toBe("active");
    expect(screen.getByText("10/10 km · 100%")).toBeInTheDocument();
  });

  it("edits and deletes a measurement from the history", async () => {
    const user = setup(<GoalView id="g-run" />);
    const history = screen.getByRole("region", { name: "Lịch sử số đo" });
    await user.click(within(history).getByRole("button", { name: /Sửa số đo .*: 3 km/ }));
    const value = within(history).getByLabelText("Giá trị (km)");
    await user.clear(value);
    await user.type(value, "3,5");
    await user.click(within(history).getByRole("button", { name: "Lưu" }));
    expect(saved().metricLogs.find((log) => log.id === "r2")?.value).toBe(3.5);

    await user.click(within(history).getByRole("button", { name: /Sửa số đo .*: 2 km/ }));
    await user.click(within(history).getByRole("button", { name: "Xóa" }));
    expect(saved().metricLogs.some((log) => log.id === "r1")).toBe(false);
    await user.click(screen.getByRole("button", { name: "Hoàn tác" }));
    expect(saved().metricLogs.some((log) => log.id === "r1")).toBe(true);
  });
});
