"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { inApp } from "@/lib/device";
import { useNet, useStore } from "@/store/StoreProvider";
import { listen, openGoogle, type Back } from "./appLogin";
import { markWelcomed } from "./FirstVisit";
import styles from "./LoginView.module.css";

/** `result` is what Google's return trip ended with. */
export function LoginView({ result }: { result?: string }) {
  const { notify, fail } = useStore();
  const { sync } = useNet();
  const router = useRouter();
  const [busy, setBusy] = useState(result === "xong");
  const started = useRef(false);

  const enter = () => { markWelcomed(); router.replace("/"); };
  const finish = async (app?: { ve: string; verifier: string }) => {
    if (!app && result !== "xong") return fail(result === "huy" ? "Bạn chưa đăng nhập. Lúc nào cần thì bấm lại nhé." : "Chưa đăng nhập được, bạn thử lại nhé.");
    const problem = await sync.signIn(app);
    if (problem) { setBusy(false); return fail(problem); }
    enter();
    notify("Đã đăng nhập, dữ liệu sẽ theo bạn qua mọi máy.");
  };
  useEffect(() => {
    if (!result || started.current) return;
    started.current = true;
    // A reload must not finish the same trip twice.
    history.replaceState(null, "", "/login");
    void finish();
  });

  // In the app, Google opens in the phone's browser and the result comes back as a link to the app.
  const handled = useRef(false);
  const signInRef = useRef(finish);
  useEffect(() => { signInRef.current = finish; });
  useEffect(() => {
    if (!inApp()) return;
    let stop = () => {};
    let gone = false;
    void listen((got: Back) => {
      handled.current = true;
      if (got.ve && got.verifier) { setBusy(true); void signInRef.current({ ve: got.ve, verifier: got.verifier }); return; }
      setBusy(false);
      fail(got.result === "huy" ? "Bạn chưa đăng nhập. Lúc nào cần thì bấm lại nhé." : "Chưa đăng nhập được, bạn thử lại nhé.");
    // The link can arrive just after the browser closes itself, so wait a moment before calling it a cancel.
    }, () => setTimeout(() => { if (!handled.current) setBusy(false); }, 800)).then((off) => { if (gone) off(); else stop = off; });
    return () => { gone = true; stop(); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const google = (event: React.MouseEvent) => {
    if (busy) return event.preventDefault();
    setBusy(true);
    if (!inApp()) return;
    event.preventDefault();
    handled.current = false;
    openGoogle().catch(() => { setBusy(false); fail("Chưa mở được trình duyệt, bạn thử lại nhé."); });
  };

  return <main className={styles.page}>
    <div className={styles.head}>
      <h1>Lớn lên từng ngày</h1>
      <p>Đăng nhập để dữ liệu theo bạn qua mọi máy.</p>
    </div>
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.stage}>
        <svg className={styles.stairs} viewBox="0 0 390 260">
          <path d="M-2000 146H56V2000H-2000z" fill="#2a9d8b" /><path d="M-2000 134H56V146H-2000z" fill="#6fcfb8" />
          <path d="M56 84H3000V2000H56z" fill="#35a994" /><path d="M56 84L130 62H275V84z" fill="#5fc6ae" />
          <path d="M275 20H3000V84H275z" fill="#43b49c" /><path d="M275 20L345 0H3000V20z" fill="#6fcfb8" />
        </svg>
        <span className={styles.cat} />
      </div>
    </div>
    <Drawer>
      {/* A plain link: this leaves the app for Google. */}
      <a href="/api/auth/google" className={styles.google} aria-disabled={busy} onClick={google}><GoogleMark />{busy ? "Đang đăng nhập…" : "Tiếp tục với Google"}</a>
      <button type="button" className={styles.skip} disabled={busy} onClick={enter}>Dùng không cần tài khoản</button>
      <p className={styles.note}>Dữ liệu trên máy này được giữ nguyên và gộp vào tài khoản. <Link href="/privacy">Quyền riêng tư</Link></p>
    </Drawer>
  </main>;
}

/** Gives a little when pulled and springs back; it never closes, since the choice has to be made. */
function Drawer({ children }: { children: React.ReactNode }) {
  const from = useRef<number | null>(null);
  const [pull, setPull] = useState(0);
  const move = (event: PointerEvent) => {
    if (from.current === null) return;
    const by = event.clientY - from.current;
    setPull(Math.sign(by) * Math.min(70, Math.abs(by) ** .8));
  };
  const drop = () => { from.current = null; setPull(0); };
  return <section className={styles.drawer} aria-label="Đăng nhập" data-pulled={pull !== 0 || undefined} style={{ translate: `0 ${pull}px` }}
    onPointerDown={(event) => { from.current = event.clientY; }} onPointerMove={move} onPointerUp={drop} onPointerCancel={drop} onPointerLeave={drop}>
    {children}
  </section>;
}

const GoogleMark = () => <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
</svg>;
