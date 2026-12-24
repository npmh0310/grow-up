import { isPhotoId, MAX_PHOTO_BYTES } from "@/lib/photo";
import { reply, withRow } from "@/lib/syncServer";

const MAX_PHOTOS = 300;
const idOf = (request: Request) => {
  const id = new URL(request.url).searchParams.get("id");
  return isPhotoId(id) ? id : null;
};

export async function GET(request: Request) {
  const id = idOf(request);
  if (!id) return reply({ error: "Ảnh không đúng." }, 400);
  return withRow(request, async (sql, owner) => {
    const [row] = await sql`select data from sync_photo where owner = ${owner} and id = ${id}`;
    if (!row) return reply({ error: "Chưa có ảnh này." }, 404);
    return new Response(Buffer.from(row.data, "base64"), { headers: { "content-type": "image/jpeg", "x-content-type-options": "nosniff", "cache-control": "no-store" } });
  });
}

/** Stores one JPEG for a code that already has data. */
export async function PUT(request: Request) {
  const id = idOf(request);
  const bytes = Buffer.from(await request.arrayBuffer());
  if (bytes.length > MAX_PHOTO_BYTES) return reply({ error: "Ảnh quá lớn." }, 413);
  if (!id || bytes[0] !== 0xff || bytes[1] !== 0xd8) return reply({ error: "Ảnh không đúng." }, 400);
  return withRow(request, async (sql, owner) => {
    const [row] = await sql`insert into sync_photo (owner, id, data)
      select ${owner}::text, ${id}::text, ${bytes.toString("base64")}::text
      where exists (select 1 from sync_state where id = ${owner}) and (select count(*) from sync_photo where owner = ${owner}) < ${MAX_PHOTOS}::int
      on conflict (owner, id) do update set gone_at = null returning id`;
    return row ? reply({ ok: true }) : reply({ error: "Không lưu thêm ảnh được." }, 409);
  });
}
