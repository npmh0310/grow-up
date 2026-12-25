import { cookies } from "next/headers";
import { googleReady, unseal } from "./googleLogin";
import type { Sql } from "./syncServer";

export const ADMIN = "gu_admin";
export const ADMIN_SECONDS = 12 * 3600;

/** The admin page does not exist until ADMIN_EMAIL names its owner. */
export const adminReady = () => googleReady() && !!process.env.ADMIN_EMAIL?.trim();
export const isAdminEmail = (email: string) => adminReady() && email.toLowerCase() === process.env.ADMIN_EMAIL!.trim().toLowerCase();

/** The signed-in admin's email, or null. Checked again on every read and every action, so changing ADMIN_EMAIL ends old sessions. */
export async function signedInAdmin() {
  if (!adminReady()) return null;
  const session = unseal<{ email: string }>("admin", (await cookies()).get(ADMIN)?.value);
  return session && isAdminEmail(session.email) ? session.email : null;
}

export interface Message { id: number; message: string; page: string | null; user_agent: string | null; created_at: Date; done_at: Date | null }
export interface Person { id: string; google: boolean; updated_at: Date; bytes: number; photos: number }
export interface Numbers { people: number; active: number; accounts: number; photos: number; photo_bytes: number; open: number; messages: number; shares: number; ai: number; database_bytes: number }

/** How many rows each list shows. */
export const SHOWN = 100;

/** Sizes, dates and counts only: what people write stays out of the admin page. */
export async function readAdmin(sql: Sql) {
  const [numbers, messages, people] = await Promise.all([
    sql`select
      (select count(*)::int from sync_state) as people,
      (select count(*)::int from sync_state where updated_at > now() - interval '7 days') as active,
      (select count(*)::int from account) as accounts,
      (select count(*)::int from sync_photo where gone_at is null) + (select count(*)::int from post where photo is not null) as photos,
      (select coalesce(sum(octet_length(data)), 0)::float8 from sync_photo) + (select coalesce(sum(octet_length(photo)), 0)::float8 from post) as photo_bytes,
      (select count(*)::int from feedback where done_at is null) as open,
      (select count(*)::int from feedback) as messages,
      (select count(*)::int from goal_share) as shares,
      (select coalesce(sum(count), 0)::int from ai_use) as ai,
      pg_database_size(current_database())::float8 as database_bytes`,
    sql`select id, message, page, user_agent, created_at, done_at from feedback order by done_at is not null, created_at desc limit ${SHOWN}::int`,
    sql`select left(s.id, 6) as id, exists (select 1 from account a where a.owner = s.id) as google, s.updated_at, octet_length(s.state) as bytes,
      (select count(*)::int from sync_photo p where p.owner = s.id and p.gone_at is null) as photos
      from sync_state s order by s.updated_at desc limit ${SHOWN}::int`,
  ]);
  return { numbers: numbers[0] as Numbers, messages: messages as Message[], people: people as Person[] };
}

export function sizeText(bytes: number) {
  const [value, unit] = bytes < 1024 * 1024 ? [bytes / 1024, "KB"] : [bytes / 1024 / 1024, "MB"];
  return `${value.toLocaleString("vi-VN", { maximumFractionDigits: value < 10 ? 1 : 0 })} ${unit}`;
}
const clock = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });
/** "25/12 07:51"; the year only when it is not this one. */
export function timeText(date: Date) {
  const part = (of: Date) => Object.fromEntries(clock.formatToParts(of).map(({ type, value }) => [type, value]));
  const { day, month, year, hour, minute } = part(date);
  return `${day}/${month}${year === part(new Date()).year ? "" : `/${year}`} ${hour}:${minute}`;
}
export const deviceText = (agent: string | null) => ["iPhone", "iPad", "Android", "Windows", "Mac"].find((name) => agent?.includes(name)) ?? "Máy khác";
