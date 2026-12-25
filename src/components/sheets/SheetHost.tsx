"use client";

import { ItemIcon } from "@/components/ui/ItemIcon";
import { useState } from "react";
import { Dialog } from "@/components/ui";
import { useOverlay, useStore } from "@/store/StoreProvider";
import { formatDay } from "@/store/model";
import { LineForm, LineList } from "@/components/lines/Lines";
import { LifeYear } from "@/components/life/LifeMap";
import { LetterForm, letterTitle, LetterView } from "@/components/life/Letters";
import { GoalForm } from "./GoalForm";
import { HabitForm } from "./HabitForm";
import { LifeAdd, LifeAsk, LifeForm } from "./LifeForm";
import { PostForm } from "@/components/friends/PostForm";
import { MetricForm } from "./MetricForm";
import { TaskForm } from "./TaskForm";
import styles from "./Sheets.module.css";

/** The one app-wide sheet, driven by `openSheet`. */
export function SheetHost() {
  const { state, today, closeSheet, sheetOpener } = useStore();
  const { sheet: wanted } = useOverlay();
  // Keeps the last sheet filled while it slides away.
  const [sheet, setSheet] = useState(wanted);
  if (wanted && wanted !== sheet) setSheet(wanted);
  const content = () => {
    switch (sheet?.kind) {
      case "add": return sheet.tab === "life" ? ["Thêm điều muốn làm", <LifeAdd key="life" />] as const : sheet.tab === "goal"
        ? ["Mục tiêu mới", <GoalForm key="goal" lifeId={sheet.lifeId} />] as const
        : [sheet.tab === "habit" ? "Thêm thói quen" : "Thêm việc", <TaskForm key="add" repeats={sheet.tab === "habit"} goalId={sheet.goalId} milestoneId={sheet.milestoneId} day={sheet.day} />] as const;
      case "task": { const task = state.tasks.find((entry) => entry.id === sheet.id); return task && (["Chi tiết việc", <TaskForm key={task.id} task={task} />] as const); }
      case "habit": { const habit = state.habits.find((entry) => entry.id === sheet.id); return habit && ([<span key="title" className={styles.titleIcon}><ItemIcon icon={habit.icon} size={22} />{habit.title}</span>, <HabitForm key={habit.id} habit={habit} />] as const); }
      case "goal": { const goal = state.goals.find((entry) => entry.id === sheet.id); return goal && (["Sửa mục tiêu", <GoalForm key={goal.id} goal={goal} />] as const); }
      case "line": return [sheet.day === today ? "Một dòng hôm nay" : `Một dòng ngày ${formatDay(sheet.day, { day: "numeric", month: "numeric", year: "numeric" })}`, <LineForm key={sheet.day} day={sheet.day} />] as const;
      case "lines": return ["Những dòng đã viết", <LineList key="lines" />] as const;
      case "letter": {
        if (!sheet.id) return ["Thư gửi tương lai", <LetterForm key="letter" />] as const;
        const letter = state.letters.find((entry) => entry.id === sheet.id);
        return letter && ([letter.opensOn > today ? "Thư đang khóa" : letterTitle(letter), <LetterView key={letter.id} letter={letter} />] as const);
      }
      case "age": return [`${sheet.age} tuổi`, <LifeYear key="age" age={sheet.age} />] as const;
      case "life": { const item = state.life.find((entry) => entry.id === sheet.id); return item && (["Điều muốn làm", <LifeForm key={item.id} item={item} />] as const); }
      case "lifeAsk": { const item = state.life.find((entry) => entry.id === sheet.id); return item && (["Chúc mừng!", <LifeAsk key={item.id} item={item} />] as const); }
      case "post": return [sheet.title ?? "Khoe với bạn bè", <PostForm key="post" title={sheet.title} photo={sheet.photo} />] as const;
      case "metric": { const goal = state.goals.find((entry) => entry.id === sheet.goalId && entry.metric); return goal && (["Ghi số đo", <MetricForm key={goal.id} goal={goal} />] as const); }
    }
  };
  const [title, body] = content() ?? [];
  return <Dialog open={!!wanted && !!body} onOpenChange={(open) => { if (!open) closeSheet(); }} title={title ?? ""} finalFocusRef={sheetOpener}>{body}</Dialog>;
}
