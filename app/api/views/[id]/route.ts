import { addView, getCars } from "@/lib/store";
import { clientIp, handle, limited } from "@/lib/api";

// A car page was opened: add one to that car's count for today (for the admin dashboard).
// Sent by the page's script, so most bots aren't counted; each browser counts once per car per day.
export const POST = handle(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  if (limited("view:" + clientIp(req), 30, 60_000)) return Response.json({ error: "Too many requests" }, { status: 429 });
  const { id } = await params;
  const car = (await getCars()).find(c => c.id === id && !c.hidden);
  if (!car) return Response.json({ error: "Not found" }, { status: 404 });
  await addView(car.id);
  return new Response(null, { status: 204 });
});
