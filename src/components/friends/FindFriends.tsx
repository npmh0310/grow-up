"use client";

import { AtSign, LogIn, Search, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button, Dialog, IconButton } from "@/components/ui";
import dialog from "@/components/layout/ProfileSheet.module.css";
import rows from "@/components/ui/Rows.module.css";
import { parseHandle } from "@/lib/handle";
import { newSyncCode } from "@/lib/syncCode";
import { leaveFriend, sendFriend, sendReport } from "@/store/friends";
import { parseFindLink } from "@/store/invite";
import { newId } from "@/store/model";
import type { Ask, Found, Someone } from "@/store/people";
import { withoutSample } from "@/store/seed";
import { useNet, useStore } from "@/store/StoreProvider";
import { Face } from "./Face";
import { SEEN } from "./InviteDialog";
import { Report } from "./Report";
import { ProfileDialog } from "./ProfileDialog";
import styles from "./Friends.module.css";

/** Finds a friend by their exact name, and answers those who asked. Hidden where signing in is not set up. */
export function FindFriends() {
  const { canSignIn } = useStore();
  const { sync, people: { known } } = useNet();
  if (!canSignIn) return null;
  if (sync.account === null) return <Link href="/login" className={styles.first} data-page><LogIn size={18} aria-hidden="true" />Đăng nhập để follow bạn bè</Link>;
  if (!known) return null;
  if (!known.me) return <ProfileDialog trigger={<button type="button" className={styles.first} data-page><AtSign size={18} aria-hidden="true" />Tạo tên riêng để follow bạn bè</button>} />;
  return <><SearchBox />{known.asks.length > 0 && <section aria-labelledby="asks">
    <div className={rows.sectionHead}><h2 id="asks" className={rows.heading}>Follow bạn</h2><span className={rows.count}>{known.asks.length}</span></div>
    <ul role="list" className={styles.list}>{known.asks.map((ask) => <Person key={ask.code} person={ask}><span className={styles.acts}><AcceptButton ask={ask} /><RefuseDialog person={ask} /></span></Person>)}</ul>
  </section>}</>;
}

function Person({ person, children }: { person: Someone; children?: ReactNode }) {
  return <li><Face name={person.name} size={44} />
    <span className={rows.rowText}><b className={styles.name}><span>{person.name}</span></b><span className={rows.muted}>@{person.handle}</span></span>{children}</li>;
}

const STANDING = { me: "Là bạn", friend: "Bạn bè", asked: "Đang follow", blocked: "Đang chặn" };

function SearchBox() {
  const { state, act, fail } = useStore();
  const { people } = useNet();
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<Found | string | null>(null);
  const [busy, setBusy] = useState(false);
  const asked = useRef("");

  const { find } = people;
  const look = useCallback(async (text: string) => {
    const handle = parseHandle(text);
    if (!handle) return setFound("Gõ đủ tên riêng của bạn ấy, ví dụ @lan.chaybo.");
    asked.current = handle;
    setBusy(true);
    const answer = await find(handle);
    if (asked.current !== handle) return;
    setBusy(false);
    setFound(answer);
  }, [find]);
  useEffect(() => {
    const read = () => {
      const handle = parseFindLink(location.hash);
      if (!handle) return;
      history.replaceState(history.state, "", location.pathname);
      setTyped(`@${handle}`);
      void look(handle);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [look]);

  const submit = (event: FormEvent) => { event.preventDefault(); void look(typed); };
  const ask = async ({ handle, name }: Found) => {
    setBusy(true);
    const friend = { id: newId(), code: newSyncCode(), me: newSyncCode(), name: people.known!.me!.name };
    const problem = await sendFriend(withoutSample(state), friend) ?? await people.ask(handle, friend);
    setBusy(false);
    if (problem) { void leaveFriend(friend); return fail(problem); }
    act({ type: "befriend", friend }, { message: `Đang follow ${name}. ${name} follow lại là hai bạn giữ chuỗi cùng nhau.` });
    setFound(null); setTyped("");
  };
  const incoming = typeof found === "object" && found?.standing === "asks" ? people.known!.asks.find((entry) => entry.handle === found.handle) : undefined;
  return <div>
    <form role="search" className={styles.search} onSubmit={submit}>
      <Search size={18} aria-hidden="true" />
      <input type="text" inputMode="search" enterKeyHint="search" aria-label="Tìm bạn theo tên riêng" placeholder="Tìm @tên riêng" value={typed} maxLength={21} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} onChange={(event) => { setTyped(event.target.value); setFound(null); asked.current = ""; setBusy(false); }} />
      {typed.trim() && <Button type="submit" size="sm" loading={busy && !found}>Tìm</Button>}
    </form>
    <div role="status">{typeof found === "string" ? <p className={styles.nobody}>{found}</p> : found && <>
      <ul role="list" className={styles.list}><Person person={found}><span className={styles.acts}>
        {found.standing === "new" ? <Button size="sm" loading={busy} onClick={() => void ask(found)}>Follow</Button>
          : incoming ? <AcceptButton ask={incoming} done={() => { setFound(null); setTyped(""); }} />
          : <span className={rows.muted}>{STANDING[found.standing as keyof typeof STANDING]}</span>}
        {found.standing !== "me" && found.standing !== "blocked" && <Report title={`Báo xấu ${found.name}`} send={(code, reason) => sendReport(code, "person", found.handle, reason)} done={() => { setFound(null); setTyped(""); }} trigger={<Button size="sm" variant="ghost">Báo xấu</Button>} />}
      </span></Person></ul>
      {found.standing === "new" && <p className={styles.nobody}>{SEEN}</p>}
    </>}</div>
  </div>;
}

function AcceptButton({ ask, done }: { ask: Ask; done?: () => void }) {
  const { state, act, fail } = useStore();
  const { people } = useNet();
  const [busy, setBusy] = useState(false);
  const accept = async () => {
    setBusy(true);
    const friend = { id: newId(), code: ask.code, me: newSyncCode(), name: people.known!.me!.name };
    const problem = await sendFriend(withoutSample(state), friend);
    setBusy(false);
    if (problem) return fail(problem);
    // Joining changes the friends, and that asks the server for the list again.
    act({ type: "befriend", friend }, { message: `Từ giờ bạn giữ chuỗi cùng ${ask.name}.` });
    done?.();
  };
  return <Button size="sm" loading={busy} aria-label={`Follow lại ${ask.name}`} onClick={() => void accept()}>Follow lại</Button>;
}

function RefuseDialog({ person }: { person: Someone }) {
  const { notify, fail } = useStore();
  const { people } = useNet();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const settle = async (what: "drop" | "block") => {
    setBusy(true);
    const problem = await people.settle(what, person.handle);
    setBusy(false);
    if (problem) return fail(problem);
    setOpen(false);
    notify(what === "block" ? `Đã chặn ${person.name}.` : `Đã bỏ follow của ${person.name}.`);
  };
  return <Dialog open={open} onOpenChange={setOpen} title={`Bỏ follow của ${person.name}?`} description={`${person.name} không được báo. Chặn thì ${person.name} không tìm và không follow bạn được nữa.`}
    trigger={<IconButton size="sm" icon={<X />} label={`Bỏ follow của ${person.name}`} />}>
    <div className={dialog.sync}>
      <Button disabled={busy} onClick={() => void settle("drop")}>Bỏ</Button>
      <Button variant="danger" disabled={busy} onClick={() => void settle("block")}>Bỏ và chặn</Button>
    </div>
  </Dialog>;
}
