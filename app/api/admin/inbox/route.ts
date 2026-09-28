import { getList } from "@/lib/store";
import { adminOnly } from "@/lib/api";

export const GET = adminOnly(async () => {
  const [leads, messages] = await Promise.all([getList("leads"), getList("messages")]);
  return Response.json({ leads: leads.reverse(), messages: messages.reverse() });
});
