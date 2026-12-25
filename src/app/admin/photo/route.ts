import { signedInAdmin } from "@/lib/admin";
import { database } from "@/lib/syncServer";

/** The picture of a report, read from the post or chat line while it is still there; only the admin gets it. */
export async function GET(request: Request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!await signedInAdmin() || !Number.isInteger(id)) return new Response(null, { status: 404 });
  const [row] = await database()`select coalesce(o.photo, n.photo) as photo from report r left join post o on r.kind = 'post' and o.id = r.target
    left join crew_note n on r.kind = 'note' and n.id = r.target where r.id = ${id} and coalesce(o.photo, n.photo) is not null`;
  return row ? new Response(Buffer.from(row.photo, "base64"), { headers: { "content-type": "image/jpeg", "x-content-type-options": "nosniff", "cache-control": "private, no-store" } }) : new Response(null, { status: 404 });
}
