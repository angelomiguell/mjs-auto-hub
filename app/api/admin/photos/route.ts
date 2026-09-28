import { EXT, savePhoto, useBlob } from "@/lib/store";
import { InputError, adminOnly } from "@/lib/api";

// Photos are shrunk in the browser (to 1600px), then sent as a raw image body.
// Vercel accepts request bodies up to 4.5 MB, well above a shrunk photo.
export const POST = adminOnly(async (req: Request) => {
  const type = (req.headers.get("content-type") || "").split(";")[0].trim();
  if (!EXT[type]) throw new InputError("Upload a JPEG, PNG or WebP photo");
  if (Number(req.headers.get("content-length") || 0) > 4 * 1024 * 1024) return Response.json({ error: "That file is too big" }, { status: 413 });
  const buffer = Buffer.from(await req.arrayBuffer());
  if (!buffer.length) throw new InputError("Upload a JPEG, PNG or WebP photo");
  if (buffer.length > 4 * 1024 * 1024) return Response.json({ error: "That file is too big" }, { status: 413 });
  if (process.env.VERCEL && !useBlob) throw new InputError("Photo storage isn't connected yet. In Vercel, connect a public Blob store to this project and redeploy");
  return Response.json({ path: await savePhoto(buffer, type) }, { status: 201 });
});
