// Shared by the API routes: input checks, error responses, rate limits and the admin password.
import { isAdmin } from "./auth";
import { StorageError, isPhoto } from "./store";
import type { Car } from "./cars";

export class InputError extends Error {}

export const clean = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max);
// Text shown on the site: trimmed, length-capped, and without < > so it can't inject markup.
export const text = (v: unknown, max: number) => clean(v, max).replace(/[<>]/g, "");
export function int(v: unknown, name: string, min: number, max: number) {
  const n = Number(String(v ?? "").replace(/[,$\s]/g, ""));
  if (!Number.isInteger(n) || n < min || n > max) throw new InputError(`Check the ${name}`);
  return n;
}

// Runs a route handler and turns thrown errors into the right JSON reply.
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A) => {
    try { return await fn(...args); }
    catch (err) {
      if (err instanceof InputError) return Response.json({ error: err.message }, { status: 400 });
      if (err instanceof StorageError) return Response.json({ error: err.userMessage }, { status: 503 });
      console.error(err);
      return Response.json({ error: "Something went wrong on our end" }, { status: 500 });
    }
  };
}

// Reads a small JSON body (public forms get 10 KB, the admin car form 50 KB).
export async function readJson(req: Request, limit = 10_000): Promise<Record<string, unknown>> {
  const raw = await req.text();
  if (raw.length > limit) throw new InputError("That's too much text");
  try {
    const body = JSON.parse(raw || "{}");
    return body && typeof body === "object" && !Array.isArray(body) ? body : {};
  } catch { throw new InputError("Something was wrong with that request. Refresh the page and try again"); }
}

export const clientIp = (req: Request) =>
  (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";

// Simple per-IP limit so the forms can't be flooded.
const buckets = new Map<string, number[]>();
export function limited(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const recent = (buckets.get(key) || []).filter(t => now - t < windowMs);
  if (recent.length >= max) return true;
  recent.push(now);
  buckets.set(key, recent);
  return false;
}

// ---------- Admin-only routes ----------
export function adminOnly<A extends unknown[]>(fn: (req: Request, ...rest: A) => Promise<Response>) {
  return handle(async (req: Request, ...rest: A) => {
    if (!process.env.ADMIN_PASSWORD) return Response.json({ error: "Not found" }, { status: 404 });
    if (!isAdmin(req.headers.get("authorization"))) {
      return Response.json({ error: "Password required" }, { status: 401, headers: { "WWW-Authenticate": 'Basic realm="MJs Auto Hub staff"' } });
    }
    return fn(req, ...rest);
  });
}

// ---------- Cars from the admin form ----------
const BODIES = ["Hatchback", "Sedan", "Station Wagon", "SUV", "Ute", "People Mover", "Coupe"];
const ORIGINS = ["NZ New", "Import"];

// Star ratings from Rightcar: blank means not rated. Safety is whole stars 1 to 5; the others 0.5 to 6 in halves.
function stars(v: unknown, name: string, max: number, halves: boolean) {
  if (v === "" || v == null) return undefined;
  const n = Number(v);
  const ok = Number.isFinite(n) && n > 0 && n <= max && (halves ? Number.isInteger(n * 2) : Number.isInteger(n));
  if (!ok) throw new InputError(`Check the ${name} rating`);
  return n;
}

// Record when a car is marked sold (used for "sold this month" and "days to sell"); clear it if it goes back on sale.
export function setSoldDate(car: Car, before: Partial<Car> = {}) {
  if (car.status === "sold") car.soldAt = before.status === "sold" && before.soldAt ? before.soldAt : new Date().toISOString();
  else delete car.soldAt;
  if (car.status === "sold") delete car.featured; // sold cars don't belong in "Highlighted cars"
}

export function carFromInput(b: Record<string, unknown>, existing: Partial<Car> = {}): Car {
  const car: Car = {
    ...(existing as Car),
    year: int(b.year, "year", 1950, 2100),
    make: text(b.make, 40),
    model: text(b.model, 40),
    trim: text(b.trim, 40),
    body: BODIES.includes(String(b.body)) ? String(b.body) : b.body === "Truck" ? "Ute" : "Sedan",
    price: int(b.price, "price", 0, 10_000_000),
    km: int(b.km, "kms", 0, 2_000_000),
    color: /^#[0-9a-f]{6}$/i.test(String(b.color)) ? String(b.color) : "#b8bcc2",
    colorName: text(b.colorName, 40),
    engine: text(b.engine, 40),
    trans: text(b.trans, 30),
    drive: text(b.drive, 10),
    econ: text(b.econ, 30),
    owners: b.owners === "" || b.owners == null ? 1 : int(b.owners, "number of owners", 0, 20),
    origin: ORIGINS.includes(String(b.origin)) ? String(b.origin) : "NZ New",
    tag: text(b.tag, 20),
    note: text(b.note, 1500),
    photos: Array.isArray(b.photos) ? b.photos.filter(isPhoto).slice(0, 30) : [],
    hidden: !!b.hidden,
    featured: !!b.featured,
    status: b.status === "sold" ? "sold" : "available",
    plate: clean(b.plate, 10).toUpperCase().replace(/[^A-Z0-9]/g, ""),
    safetyStars: stars(b.safetyStars, "safety", 5, false),
    economyStars: stars(b.economyStars, "energy economy", 6, true),
    co2Stars: stars(b.co2Stars, "carbon emissions", 6, true),
    ratingSystem: text(b.ratingSystem, 40),
    energyUse: text(b.energyUse, 20),
    fuelCost: b.fuelCost === "" || b.fuelCost == null ? undefined : int(b.fuelCost, "yearly fuel cost", 0, 50_000),
    co2Grams: b.co2Grams === "" || b.co2Grams == null ? undefined : int(b.co2Grams, "carbon emissions (grams per km)", 0, 1000),
  };
  delete (car as { airStars?: number }).airStars;
  // "Last checked" date: updated whenever any Rightcar figure changes
  const RC = ["plate", "safetyStars", "economyStars", "co2Stars", "ratingSystem", "energyUse", "fuelCost", "co2Grams"] as const;
  const blank = (v: unknown) => v === undefined || v === "";
  if (RC.slice(1).every(k => blank(car[k]))) delete car.ratingsCheckedAt;
  else if (RC.some(k => (blank(car[k]) ? "" : String(car[k])) !== (blank(existing[k]) ? "" : String(existing[k])))) car.ratingsCheckedAt = new Date().toISOString();
  setSoldDate(car, existing);
  if (!car.make) throw new InputError("Enter the make, like Toyota");
  if (!car.model) throw new InputError("Enter the model, like Corolla");
  if (car.plate && !/^[A-Z0-9]{1,6}$/.test(car.plate)) throw new InputError("Check the number plate: up to 6 letters and numbers");
  for (const k of RC) if (car[k] === undefined || car[k] === "") delete car[k];
  if (!car.tag) delete car.tag;
  if (!car.featured) delete car.featured;
  return car;
}
