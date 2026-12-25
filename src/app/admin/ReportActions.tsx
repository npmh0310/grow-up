"use client";

import { useState, useTransition } from "react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/shadcn/alert-dialog";
import { Button } from "@/components/shadcn/button";
import { settleReport } from "./actions";

export function ReportActions({ id, kind }: { id: number; kind: string }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const run = (remove: boolean) => start(async () => {
    setProblem(await settleReport(id, remove).catch(() => "Mất kết nối, thử lại nhé."));
  });
  return <div className="flex shrink-0 items-center gap-1">
    {problem && <p role="alert" className="max-w-40 text-xs text-destructive">{problem}</p>}
    <Button variant="ghost" size="sm" className="text-muted-foreground" disabled={busy} onClick={() => run(false)}>Bỏ qua</Button>
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant="ghost" size="sm" className="text-destructive" disabled={busy}>Gỡ nội dung</Button></AlertDialogTrigger>
      <AlertDialogContent className="max-w-xs! gap-3 p-5">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">Gỡ nội dung này?</AlertDialogTitle>
          <AlertDialogDescription className="text-[13px]">{kind === "person" ? "Tên hồ sơ đổi thành “Đã gỡ” và không tìm thấy được nữa." : "Mọi người không còn thấy, không lấy lại được."}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="sm">Giữ lại</AlertDialogCancel>
          <AlertDialogAction size="sm" variant="destructive" onClick={() => run(true)}>Gỡ</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
