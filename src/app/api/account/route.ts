import { bodyOf, text } from "@/lib/input";
import { appWho, cookieOf, googleReady, lock, unlock, unseal, WHO, type Who } from "@/lib/googleLogin";
import { leave } from "@/lib/leave";
import { parseSyncCode } from "@/lib/syncCode";
import { reply, sha, withDb, withRow } from "@/lib/syncServer";

/** Right after signing in: the first device gives the account its code, every later one receives it. The app shows its ticket and verifier instead of the cookie. */
export async function POST(request: Request) {
  const body = await bodyOf(request);
  const ticket = text(body?.ve, 600);
  const app = !googleReady() || !ticket ? null : appWho(ticket, text(body?.verifier, 200));
  const who = !googleReady() ? null : ticket ? app?.who : unseal<Who>("who", cookieOf(request, WHO));
  if (!who) return reply({ error: "Phiên đăng nhập đã hết, bạn đăng nhập lại nhé." }, 401);
  const offered = parseSyncCode(String(body?.code ?? ""));
  if (!offered) return reply({ error: "Mã không đúng." }, 400);
  const id = sha(`google:${who.sub}`);
  return withDb(request, async (sql) => {
    if (app) {
      // A ticket works once, counted by the random id sealed inside it (not the text, which can carry extras); kept a day, it lives two minutes.
      const [first] = await sql`insert into app_login (id) values (${sha(app.id)}) on conflict do nothing returning id`;
      await sql`delete from app_login where at < now() - interval '1 day'`;
      if (!first) return reply({ error: "Phiên đăng nhập đã hết, bạn đăng nhập lại nhé." }, 401);
    }
    await sql`insert into account (id, owner, code) values (${id}, ${sha(offered)}, ${lock(offered, id)}) on conflict (id) do nothing`;
    const [row] = await sql`select code from account where id = ${id}`;
    return reply({ code: unlock(row.code, id), email: who.email });
  }, "Chưa đăng nhập được, thử lại sau nhé.");
}

/** Removes everything kept under the request's code, and the account it belongs to: all of it or, on an error, nothing. */
export async function DELETE(request: Request) {
  return withRow(request, async (sql, id) => {
    const sides = await sql`select pair, member from friend_mate where account in (select id from account where owner = ${id})`;
    await sql.transaction([
      ...leave(sql, sides.map((side) => side.pair), sides.map((side) => side.member)),
      // The profile, invitations and blocks go with it.
      sql`delete from account where owner = ${id}`,
      // The data first: photos and steps are only accepted while it exists.
      sql`delete from sync_state where id = ${id}`,
      sql`delete from sync_photo where owner = ${id}`,
      sql`delete from sync_health where owner = ${id}`,
      sql`delete from ai_use where owner = ${id}`,
    ]);
    return reply({ ok: true });
  });
}
