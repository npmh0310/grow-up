"use client";

import { ClipboardPaste, UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button, Dialog, Input } from "@/components/ui";
import dialog from "@/components/layout/ProfileSheet.module.css";
import rows from "@/components/ui/Rows.module.css";
import { showSyncCode } from "@/lib/syncCode";
import { parseInvite, type InviteKind } from "@/store/invite";
import { useStore } from "@/store/StoreProvider";
import { NameForm } from "./NameForm";

interface Props<Found> {
  kind: InviteKind;
  title: string;
  /** The page of an invitation already taken. */
  mine: (code: string) => string | undefined;
  /** What the invitation is for, or an error message. */
  look: (code: string) => Promise<Found | string>;
  show: (found: Found) => { title: string; description: string; before?: ReactNode };
  /** Returns the page to open, or an error message. */
  join: (code: string, found: Found, name: string) => Promise<{ page: string } | string>;
}

/** Takes an invitation from a link (#moi=…, #ban=…) or a pasted code: first shows what it is, then asks for a name. */
export function JoinInvite<Found extends object>({ kind, title, mine, look, show, join }: Props<Found>) {
  const { fail } = useStore();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [found, setFound] = useState<{ code: string; about: Found } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const read = () => {
      const code = location.hash.includes(`${kind}=`) && parseInvite(kind, location.hash);
      if (!code) return;
      history.replaceState(history.state, "", location.pathname);
      setTyped(showSyncCode(code));
      setFound(null);
      setOpen(true);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [kind]);

  const stop = (problem: string) => { setError(problem); fail(problem); };
  const go = (page: string) => { setOpen(false); router.push(page); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    let text = typed;
    if (!text.trim()) {
      try { text = (await navigator.clipboard.readText()).slice(0, 300); } catch { /* not allowed: asked to paste by hand below */ }
      if (!text.trim()) return stop("Chưa có gì để dán. Bạn sao chép lời mời trước, hoặc dán tay vào ô nhé.");
      setTyped(text);
    }
    const code = parseInvite(kind, text);
    if (!code) return stop("Lời mời chưa đúng, bạn dán lại cả liên kết nhé.");
    const page = mine(code);
    if (page) return go(page);
    setBusy(true);
    const about = await look(code);
    setBusy(false);
    if (typeof about === "string") return stop(about);
    setError(null);
    setFound({ code, about });
  };
  const shown = found && show(found.about);

  return <Dialog open={open} onOpenChange={(next) => { setOpen(next); if (!next) { setFound(null); setTyped(""); setError(null); } }}
    title={shown?.title ?? title}
    description={shown?.description ?? "Sao chép liên kết bạn bè gửi, rồi dán vào đây."}
    trigger={<button type="button" className={rows.more}><UserPlus size={15} strokeWidth={2.4} aria-hidden="true" />Nhập lời mời</button>}>
    {found
      ? <NameForm label="Tham gia" before={shown?.before} send={async (name) => {
          const joined = await join(found.code, found.about, name);
          if (typeof joined === "string") return joined;
          go(joined.page);
          return null;
        }} />
      : <form noValidate className={dialog.sync} onSubmit={(event) => void submit(event)}>
          <Input label="Lời mời" value={typed} error={error} maxLength={300} autoComplete="off" spellCheck={false} placeholder="Liên kết hoặc mã" onChange={(event) => { setTyped(event.target.value); setError(null); }} />
          <Button type="submit" loading={busy}>{typed.trim() ? "Xem lời mời" : <><ClipboardPaste size={18} aria-hidden="true" />Dán lời mời</>}</Button>
        </form>}
  </Dialog>;
}
