import crypto from "crypto";
import { addTo, getCars } from "@/lib/store";
import { carName } from "@/lib/cars";
import { clean, clientIp, handle, limited, readJson } from "@/lib/api";

// Test-drive requests from the Contact page and car pages.
export const POST = handle(async (req: Request) => {
  if (limited("form:" + clientIp(req), 5, 10 * 60_000)) {
    return Response.json({ error: "Too many requests. Please call us instead" }, { status: 429 });
  }
  const b = await readJson(req);
  const lead = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    name: clean(b.name, 80),
    phone: clean(b.phone, 30),
    carId: clean(b.carId, 20),
    date: clean(b.date, 10),
    time: clean(b.time, 20),
    message: clean(b.message, 1000),
    car: "",
  };
  if (!lead.name) return Response.json({ error: "Enter your name" }, { status: 400 });
  if (lead.phone.replace(/\D/g, "").length < 7) return Response.json({ error: "Enter a phone number we can call" }, { status: 400 });
  if (lead.date && !/^\d{4}-\d{2}-\d{2}$/.test(lead.date)) lead.date = "";
  lead.car = carName((await getCars()).find(c => c.id === lead.carId));
  await addTo("leads", lead);
  console.log(`New test-drive request from ${lead.name} (${lead.phone})${lead.car ? " for " + lead.car : ""}`);
  return Response.json({ ok: true }, { status: 201 });
});
