import { parseHandle } from "@/lib/handle";
import { bodyOf, text } from "@/lib/input";
import { mutuals } from "@/lib/mutual";
import { REASONS } from "@/lib/words";
import { reply, tooManyTries, withAccount } from "@/lib/syncServer";

const KINDS = ["post", "person", "note"];
const GONE = "Không thấy nội dung này nữa.";

/**
 * The copy kept is "Name @handle", then the words, as the reporter saw them.
 * `{ kind: "post" | "person" | "note", id, reason }`: a post or a chat line by id, a person by handle. Only what the reporter can see, once each.
 * The reporter does not see it afterwards; reporting a person also blocks them.
 */
export async function POST(request: Request) {
  const body = await bodyOf(request);
  const kind = body?.kind, reason = body?.reason, asked = text(body?.id, 64);
  const id = kind === "person" ? parseHandle(asked) : asked;
  if (typeof kind !== "string" || !KINDS.includes(kind) || typeof reason !== "string" || !REASONS.some((one) => one.id === reason) || !asked) return reply({ error: "Dữ liệu không đúng dạng." }, 400);
  if (!id) return reply({ error: GONE }, 404);
  return withAccount(request, async (sql, me) => {
    const busy = await tooManyTries(sql, `bao:${me}`, 20);
    if (busy) return busy;
    const [profile] = await sql`select 1 from person where id = ${me}`;
    if (!profile) return reply({ error: "Bạn tạo tên riêng trước nhé." }, 409);
    const friends = await mutuals(sql, me);
    const fresh = kind === "post"
      ? await sql`insert into report (reporter, about, kind, target, reason, copy)
        select ${me}, o.author, 'post', o.id, ${reason}, p.name || ' @' || p.handle || E'\n' || o.title || E'\n' || o.words || case when o.photo is not null then E'\n[có ảnh]' else '' end
        from post o join person p on p.id = o.author where o.id = ${id} and o.author = any(${friends}::text[]) and o.author <> ${me} and o.created_at > now() - interval '30 days' on conflict do nothing returning id`
      : kind === "note"
        ? await sql`insert into report (reporter, about, kind, target, reason, copy)
          select ${me}, n.author, 'note', n.id, ${reason}, p.name || ' @' || p.handle || E'\n' || n.words || case when n.photo is not null then E'\n[có ảnh]' else '' end
          from crew_note n join person p on p.id = n.author join crew_mate m on m.crew = n.crew and m.person = ${me} and n.seq > m.since
          where n.id = ${id} and n.kind = 'text' and n.author <> ${me} and n.created_at > now() - interval '30 days'
            and not exists (select 1 from person_block where (person = ${me} and blocked = n.author) or (person = n.author and blocked = ${me})) on conflict do nothing returning id`
        : await sql`insert into report (reporter, about, kind, target, reason, copy)
          select ${me}, p.id, 'person', p.id, ${reason}, p.name || ' @' || p.handle from person p where p.handle = ${id} and p.id <> ${me}
            and not exists (select 1 from person_block where (person = ${me} and blocked = p.id) or (person = p.id and blocked = ${me}))
            and (p.open or p.id = any(${friends}::text[]) or exists (select 1 from crew_mate a join crew_mate b on b.crew = a.crew where a.person = ${me} and b.person = p.id))
          on conflict do nothing returning id`;
    // Sent again after a lost answer, or by a second tap: still one report.
    if (!fresh.length) {
      const [had] = await sql`select 1 from report where reporter = ${me} and kind = ${kind} and target = case when ${kind}::text = 'person' then (select id from person where handle = ${id}::text) else ${id}::text end`;
      if (!had) return reply({ error: GONE }, 404);
    }
    if (kind === "person") await sql.transaction([
      sql`insert into person_block (person, blocked) select ${me}, id from person where handle = ${id} and id <> ${me} on conflict do nothing`,
      sql`update friend_ask set dropped = true where receiver = ${me} and sender = (select id from person where handle = ${id})`,
    ]);
    return reply({ ok: true });
  });
}
