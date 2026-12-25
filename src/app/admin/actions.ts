"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { ADMIN, signedInAdmin } from "@/lib/admin";
import { database } from "@/lib/syncServer";

/** Actions can be called without opening the page, so each one checks who is asking. Answers with what went wrong, or null. */
async function change(id: number, work: (sql: Awaited<ReturnType<typeof database>>) => Promise<unknown>) {
  if (!await signedInAdmin()) return "Phiên quản trị đã hết, tải lại trang để đăng nhập nhé.";
  if (!Number.isInteger(id)) return "Mã không đúng.";
  try {
    await work(database());
  } catch (error) {
    console.error("admin change failed", error);
    return "Chưa lưu được, thử lại sau nhé.";
  }
  refresh();
  return null;
}

export async function setDone(id: number, done: boolean) {
  return change(id, (sql) => sql`update feedback set done_at = ${done ? new Date().toISOString() : null}::timestamptz where id = ${id}`);
}
export async function removeMessage(id: number) {
  return change(id, (sql) => sql`delete from feedback where id = ${id}`);
}
/** `remove` takes the reported post or chat line away, or hides the person's name; either way the report is done. */
export async function settleReport(id: number, remove: boolean) {
  return change(id, (sql) => sql.transaction([
    ...remove ? [
      sql`delete from post using report r where r.id = ${id} and r.handled_at is null and r.kind = 'post' and post.id = r.target`,
      sql`delete from crew_note using report r where r.id = ${id} and r.handled_at is null and r.kind = 'note' and crew_note.id = r.target`,
      sql`update person set name = 'Đã gỡ', open = false from report r where r.id = ${id} and r.handled_at is null and r.kind = 'person' and person.id = r.target`,
    ] : [],
    sql`update report set handled_at = now() where id = ${id} and handled_at is null`,
  ]));
}
export async function signOut() {
  (await cookies()).delete({ name: ADMIN, path: "/admin" });
}
