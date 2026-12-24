import { vietnamDate } from "@/lib/dates";
import { healthNumber } from "@/lib/healthNumber";
import { withDb } from "@/lib/syncServer";

const say = (text: string, status = 200) => new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

/**
 * Called by the phone's Shortcut with today's totals. A plain link because that is the least to set up by hand;
 * calling it again is harmless, and its code can neither read nor change anything else.
 */
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const sender = query.get("ma") ?? "";
  if (!/^[0-9a-f]{32}$/.test(sender)) return say("Mã không đúng. Chép lại liên kết trong Grow Up nhé.", 401);
  const steps = healthNumber(query.get("buoc"), 200_000, true);
  const km = healthNumber(query.get("km"), 500, false);
  if (steps === null || km === null || (steps === undefined && km === undefined)) return say("Không đọc được con số. Kiểm tra lại biến trong Phím tắt nhé.", 400);
  return withDb(request, async (sql) => {
    // shortcut: hashes every row to find the sender, store the code in a column when there are thousands of people.
    const [owner] = await sql`select id from sync_state where left(encode(sha256(convert_to('gui-so:' || id, 'UTF8')), 'hex'), 32) = ${sender}`;
    if (!owner) return say("Mã này không còn dùng.", 401);
    // Totals only grow during a day, so a smaller late report is ignored.
    await sql`insert into sync_health (owner, day, steps, km) values (${owner.id}, ${vietnamDate(new Date())}, ${steps ?? null}, ${km ?? null})
      on conflict (owner, day) do update set steps = greatest(sync_health.steps, excluded.steps), km = greatest(sync_health.km, excluded.km), updated_at = now()
      where excluded.steps > coalesce(sync_health.steps, -1) or excluded.km > coalesce(sync_health.km, -1)`;
    return say("Đã gửi sang Grow Up.");
  });
}
