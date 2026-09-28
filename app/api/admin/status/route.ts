import { useBlob, useRedis } from "@/lib/store";
import { adminOnly } from "@/lib/api";

// Tells the admin page whether online storage is connected (shown as a warning if not)
export const GET = adminOnly(async () => Response.json({ onVercel: !!process.env.VERCEL, database: useRedis, photos: useBlob }));
