"use client";

import { useState, useTransition } from "react";
import { Check, RotateCcw, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/shadcn/alert-dialog";
import { Button } from "@/components/shadcn/button";
import { removeMessage, setDone } from "./actions";

export function MessageActions({ id, done }: { id: number; done: boolean }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const run = (work: () => Promise<string | null>) => start(async () => {
    setProblem(await work().catch(() => "Mất kết nối, thử lại nhé."));
  });
  return <div className="flex shrink-0 items-center">
    {problem && <p role="alert" className="max-w-40 text-xs text-destructive">{problem}</p>}
    <Button variant="ghost" size="icon-sm" className={done ? "text-muted-foreground" : "text-primary"} disabled={busy} aria-label={done ? "Mở lại" : "Xong"} title={done ? "Mở lại" : "Xong"} onClick={() => run(() => setDone(id, !done))}>
      {done ? <RotateCcw aria-hidden /> : <Check aria-hidden />}
    </Button>
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon-sm" className="text-muted-foreground" disabled={busy} aria-label="Xóa góp ý" title="Xóa"><Trash2 aria-hidden /></Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-xs! gap-3 p-5">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-base">Xóa góp ý này?</AlertDialogTitle>
          <AlertDialogDescription className="text-[13px]">Không lấy lại được.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel size="sm">Giữ lại</AlertDialogCancel>
          <AlertDialogAction size="sm" variant="destructive" onClick={() => run(() => removeMessage(id))}>Xóa</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
