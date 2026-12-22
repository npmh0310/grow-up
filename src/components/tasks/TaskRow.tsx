"use client";

import { MoreHorizontal, Star, StarOff } from "lucide-react";
import { Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, IconButton } from "@/components/ui";
import type { TodayTask } from "@/fixtures/today";
import styles from "./TaskRow.module.css";

export interface TaskRowProps {
  task: TodayTask;
  goalTitle?: string;
  onToggleDone: (id: string) => void;
  onToggleFocus: (id: string) => void;
  /** Opens the detail view. Only the title area triggers it, never the checkbox or menu. */
  onOpen: (id: string) => void;
}

export function TaskRow({ task, goalTitle, onToggleDone, onToggleFocus, onOpen }: TaskRowProps) {
  return (
    <li id={`task-${task.id}`} className={styles.row}>
      <Checkbox
        hideLabel
        label={`Hoàn thành: ${task.title}`}
        checked={task.done}
        onChange={() => onToggleDone(task.id)}
      />
      <button
        type="button"
        data-task-open={task.id}
        className={[styles.open, task.done && styles.done].filter(Boolean).join(" ")}
        onClick={() => onOpen(task.id)}
      >
        <span><span className="visually-hidden">Xem chi tiết:</span> {task.title}</span>
        {goalTitle && <span aria-hidden="true" className={styles.context}>{goalTitle}</span>}
      </button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <IconButton data-task-menu={task.id} label={`Tùy chọn cho ${task.title}`} icon={<MoreHorizontal />} size="sm" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem
            icon={task.focus ? <StarOff /> : <Star />}
            onSelect={() => onToggleFocus(task.id)}
          >
            {task.focus ? "Bỏ khỏi việc trọng tâm" : "Đặt làm việc trọng tâm"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </li>
  );
}
