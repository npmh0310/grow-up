"use client";

import { useState, type ReactNode } from "react";
import { Button, Dialog, DialogClose } from "@/components/ui";
import type { Friend } from "@/store/model";
import { useStore } from "@/store/StoreProvider";

/** Ends a pair, or takes back a follow nobody answered yet. */
export function Unfollow({ friend, name, days, trigger, done }: { friend: Friend; name: string; days: number; trigger: ReactNode; done?: () => void }) {
  const { act } = useStore();
  const [open, setOpen] = useState(false);
  // No undo: the server drops the streak at once.
  const leave = () => { act({ type: "remove", list: "friends", id: friend.id }, { message: `Đã bỏ follow ${name}.` }); done?.(); };
  return <Dialog open={open} onOpenChange={setOpen} title={`Bỏ follow ${name}?`} trigger={trigger}
    description={days > 0 ? `Chuỗi ${days} ngày sẽ mất và không lấy lại được.` : "Hai bạn không xem được của nhau nữa."}
    footer={<><DialogClose asChild><Button variant="secondary">Giữ lại</Button></DialogClose><Button variant="danger" onClick={leave}>Bỏ follow</Button></>} />;
}
