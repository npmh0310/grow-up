import { bodyOf, text } from "@/lib/input";
import { isPhotoId, MAX_SHARED_BYTES } from "@/lib/photo";
import { reply, tooManyTries, withAccount, type Sql } from "@/lib/syncServer";

const GONE = "Ảnh này không còn nữa.";
const POSTS_A_DAY = 10;
/** Base64 takes a third more. */
const MAX_BODY = MAX_SHARED_BYTES * 1.4 + 2000;

/** Whose posts `me` may see: their own, and people who follow each other, which is what a pair is. Nobody across a block. */
const authors = (sql: Sql, me: string) => sql`select ${me} as id union
  select b.account from friend_mate a join friend_mate b on b.pair = a.pair and b.member <> a.member
  where a.account = ${me} and b.account is not null and not exists (
    select 1 from person_block where (person = ${me} and blocked = b.account) or (person = b.account and blocked = ${me}))`;
const seen = async (sql: Sql, me: string) => (await authors(sql, me)).map((row) => row.id as string);

/** The last 30 days without the pictures; `?id=` answers one picture. */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  return withAccount(request, async (sql, me) => {
    const who = await seen(sql, me);
    if (id) {
      const [row] = await sql`select photo from post where id = ${id} and author = any(${who}::text[]) and photo is not null`;
      return row ? new Response(Buffer.from(row.photo, "base64"), { headers: { "content-type": "image/jpeg", "x-content-type-options": "nosniff", "cache-control": "no-store" } }) : reply({ error: GONE }, 404);
    }
    // shortcut: the newest 60, add paging when people have that many friends.
    const posts = await sql`select o.id, p.name, p.handle, o.author = ${me} as mine, o.title, o.words, o.photo is not null as photo, o.streak, o.created_at::text as at,
        (select count(*)::int from post_like where post = o.id) as likes, exists (select 1 from post_like where post = o.id and person = ${me}) as liked
      from post o join person p on p.id = o.author where o.author = any(${who}::text[]) and o.created_at > now() - interval '30 days' order by o.created_at desc limit 60`;
    return reply({ posts });
  });
}

/** Shows friends a photo of something finished: `{ id, title, words, photo }`, the photo a small JPEG in base64. */
export async function PUT(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_BODY) return reply({ error: "Ảnh quá lớn." }, 413);
  const body = await bodyOf(request);
  const id = body?.id, title = text(body?.title, 120), words = text(body?.words, 140);
  const photo = Buffer.from(typeof body?.photo === "string" ? body.photo : "", "base64");
  if (photo.length > MAX_SHARED_BYTES) return reply({ error: "Ảnh quá lớn." }, 413);
  if (!isPhotoId(id) || !title || photo[0] !== 0xff || photo[1] !== 0xd8) return reply({ error: "Ảnh không đúng." }, 400);
  return withAccount(request, async (sql, me) => {
    const busy = await tooManyTries(sql, `dang:${me}`, 30);
    if (busy) return busy;
    const [[person], , [kept]] = await sql.transaction([
      // Held to the end, so photos sent at the same moment are counted one after another.
      sql`select 1 from person where id = ${me} for update`,
      sql`delete from post where created_at < now() - interval '30 days'`,
      // The same photo sent twice, after a lost answer, is one post.
      sql`insert into post (id, author, title, words, photo) select ${id as string}, id, ${title}, ${words}, ${photo.toString("base64")} from person where id = ${me}
        and (exists (select 1 from post where id = ${id as string}) or (select count(*) from post where author = ${me} and photo is not null and created_at > now() - interval '1 day') < ${POSTS_A_DAY}::int)
        on conflict (id) do update set id = excluded.id where post.author = excluded.author returning id`,
    ]);
    if (!person) return reply({ error: "Bạn tạo tên riêng trước nhé." }, 409);
    if (!kept) return reply({ error: `Mỗi ngày đăng tối đa ${POSTS_A_DAY} ảnh.` }, 409);
    return reply({ ok: true });
  });
}

/** `{ like: id, on }`. */
export async function POST(request: Request) {
  const body = await bodyOf(request);
  const id = body?.like, on = body?.on;
  if (typeof id !== "string" || typeof on !== "boolean") return reply({ error: "Dữ liệu không đúng dạng." }, 400);
  return withAccount(request, async (sql, me) => {
    if (!on) await sql`delete from post_like where post = ${id} and person = ${me}`;
    else {
      const who = await seen(sql, me);
      const [post] = await sql`select 1 from post where id = ${id} and author = any(${who}::text[])`;
      if (!post) return reply({ error: GONE }, 404);
      await sql`insert into post_like (post, person) select ${id}, id from person where id = ${me} on conflict do nothing`;
    }
    return reply({ ok: true });
  });
}

/** `?id=`, one of the person's own. */
export async function DELETE(request: Request) {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  return withAccount(request, async (sql, me) => {
    await sql`delete from post where id = ${id} and author = ${me}`;
    return reply({ ok: true });
  });
}
