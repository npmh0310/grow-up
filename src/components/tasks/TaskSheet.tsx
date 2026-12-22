"use client";

import type { RefObject } from "react";
import { Button, Dialog, DialogClose } from "@/components/ui";
import type { TodayTask } from "@/fixtures/today";

/** Task detail drawer (bottom sheet on phones), opened in place from any tab via openTask(). */
export function TaskSheet({ task, open, onOpenChange, finalFocusRef }: {
  task: TodayTask | undefined;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  finalFocusRef: RefObject<HTMLElement | null>;
}) {
  return (
    <Dialog
      open={open && task !== undefined}
      onOpenChange={onOpenChange}
      finalFocusRef={finalFocusRef}
      title={task?.title ?? ""}
      description={task?.done ? "Đã hoàn thành" : "Chưa hoàn thành"}
      footer={<DialogClose asChild><Button variant="secondary">Đóng</Button></DialogClose>}
    >
      <p>{task?.note ?? "Chưa có ghi chú."}</p>
    </Dialog>
  );
}
