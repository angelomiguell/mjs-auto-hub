import crypto from "crypto";
import { addTo, getCars } from "@/lib/store";
import { carName } from "@/lib/cars";
import { clean, clientIp, handle, limited, readJson } from "@/lib/api";

const TOPICS = ["Buying a car", "Finance", "Trade-in", "Selling my car", "Something else"];
const METHODS = ["Call", "Text", "Email"];

// General enquiries from the Contact page and car pages.
export const POST = handle(async (req: Request) => {
  if (limited("form:" + clientIp(req), 5, 10 * 60_000)) {
    return Response.json({ error: "Too many requests. Please call us instead" }, { status: 429 });
  }
  const b = await readJson(req);
  const bad = (error: string) => Response.json({ error }, { status: 400 });
  const msg = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    name: clean(b.name, 80),
    phone: clean(b.phone, 30),
    email: clean(b.email, 120),
    topic: TOPICS.includes(String(b.topic)) ? String(b.topic) : "Something else",
    carId: clean(b.carId, 20),
    method: METHODS.includes(String(b.method)) ? String(b.method) : "Call",
    message: clean(b.message, 2000),
    car: "",
  };
  if (!msg.name) return bad("Enter your name");
  const hasPhone = msg.phone.replace(/\D/g, "").length >= 7;
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(msg.email);
  if (msg.email && !hasEmail) return bad("Check the email address");
  if (!hasPhone && !hasEmail) return bad("Enter a phone number or email so we can reply");
  if (msg.method === "Email" && !hasEmail) return bad("Enter an email address, or choose call or text");
  if (msg.method !== "Email" && !hasPhone) return bad("Enter a phone number, or choose email");
  if (!msg.message) return bad("Write a short message");
  msg.car = carName((await getCars()).find(c => c.id === msg.carId));
  await addTo("messages", msg);
  console.log(`New message from ${msg.name} about ${msg.topic.toLowerCase()} (reply by ${msg.method.toLowerCase()})`);
  return Response.json({ ok: true }, { status: 201 });
});
