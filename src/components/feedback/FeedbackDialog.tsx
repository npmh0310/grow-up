"use client";

import { MessageSquareHeart, Send } from "lucide-react";
import { usePathname } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Dialog, InlineAlert, Textarea } from "@/components/ui";
import { FEEDBACK_MAX, parseFeedback } from "@/lib/feedback";
import styles from "@/components/tasks/NewTaskSheet.module.css";

/** "Góp ý" button + bottom sheet: friends send a short note, stored via /api/feedback. */
export function FeedbackDialog() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");

  const change = (next: boolean) => {
    setOpen(next);
    if (!next) { setError(null); if (state === "sent") { setState("idle"); setMessage(""); } }
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = parseFeedback({ message, page: pathname });
    if ("error" in parsed) return setError(parsed.error);
    setError(null);
    setState("sending");
    try {
      const res = await fetch("/api/feedback", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(parsed) });
      if (!res.ok) throw new Error((await res.json().catch(() => null))?.error ?? "Chưa gửi được, thử lại sau nhé.");
      setState("sent");
    } catch (e) {
      setState("idle");
      setError(e instanceof Error ? e.message : "Chưa gửi được, thử lại sau nhé.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={change} title="Góp ý cho Grow Up"
      description="Thấy chỗ nào khó dùng, xấu hay thiếu, cứ viết thẳng."
      trigger={<Button variant="secondary" fullWidth><MessageSquareHeart aria-hidden="true" size={18} />Góp ý</Button>}>
      {state === "sent" ? (
        <InlineAlert tone="success" title="Đã nhận góp ý, cảm ơn bạn!" />
      ) : (
        <form onSubmit={submit} noValidate className={styles.form}>
          <Textarea label="Góp ý của bạn" value={message} error={error} rows={5} maxLength={FEEDBACK_MAX}
            onChange={(e) => setMessage(e.target.value)} placeholder="Ví dụ: Nút thêm việc khó thấy quá" data-autofocus />
          <Button type="submit" loading={state === "sending"}><Send aria-hidden="true" size={18} />Gửi góp ý</Button>
        </form>
      )}
    </Dialog>
  );
}
