"use client";

import { Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Face } from "@/components/friends/Face";
import { Button, Dialog, DialogClose, IconButton } from "@/components/ui";
import rows from "@/components/ui/Rows.module.css";
import type { Crew } from "@/store/crews";
import { useNet, useStore } from "@/store/StoreProvider";
import styles from "./Crews.module.css";
import { PeoplePicker } from "./NewCrew";

/** Who is in, who can come, and the way out. */
export function CrewMenu({ crew }: { crew: Crew }) {
  const { fail, notify } = useStore();
  const { crews } = useNet();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [add, setAdd] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const send = async (body: object, then: () => void) => {
    setBusy(true);
    const problem = await crews.send({ crew: crew.id, ...body });
    setBusy(false);
    if (problem) fail(problem); else then();
  };
  const others = crews.view!.friends.filter((friend) => !friend.crews.includes(crew.id));
  return <Dialog open={open} onOpenChange={setOpen} title={crew.name} trigger={<IconButton label="Người trong nhóm" icon={<Users size={20} />} />}>
    <ul role="list" className={styles.picker}>{crew.mates.map((mate) => <li key={mate.key}>
      <Face name={mate.mine ? undefined : mate.name} size={36} /><span className={rows.rowTitle}>{mate.mine ? "Bạn" : mate.name}</span>
      {crew.owner && !mate.mine && <Sure title={`Mời ${mate.name} ra?`} description="Phần việc của người này trong nhóm sẽ mất. Chuỗi của nhóm vẫn còn." action="Mời ra" busy={busy}
        run={(close) => void send({ remove: mate.key }, () => { close(); notify(`${mate.name} đã ra khỏi nhóm.`); })} trigger={<Button size="sm" variant="ghost">Mời ra</Button>} />}
    </li>)}</ul>
    {others.length > 0 && <div className={styles.add}>
      <h3 className={rows.heading}>Thêm người</h3>
      <PeoplePicker people={others} picked={add} onPick={(handle) => setAdd((shown) => shown.includes(handle) ? shown.filter((one) => one !== handle) : [...shown, handle])} />
      {add.length > 0 && <Button fullWidth loading={busy} onClick={() => void send({ add }, () => { setAdd([]); setOpen(false); notify("Đã thêm vào nhóm."); })}>Thêm {add.length} người</Button>}
    </div>}
    <Sure title={`Rời ${crew.name}?`} description={crew.mates.length > 1 ? "Phần việc của bạn trong nhóm sẽ mất. Muốn vào lại phải có người thêm." : "Bạn là người cuối, nhóm và chuỗi sẽ mất."} action="Rời nhóm" busy={busy}
      run={() => void send({ leave: true }, () => router.push("/ban-be/nhom"))} trigger={<Button variant="ghost" fullWidth>Rời nhóm</Button>} />
  </Dialog>;
}

function Sure({ title, description, action, busy, run, trigger }: { title: string; description: string; action: string; busy: boolean; run: (close: () => void) => void; trigger: ReactNode }) {
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen} title={title} description={description} trigger={trigger}
    footer={<><DialogClose asChild><Button variant="secondary">Thôi</Button></DialogClose><Button variant="danger" loading={busy} onClick={() => run(() => setOpen(false))}>{action}</Button></>} />;
}
