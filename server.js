const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const DATA = path.join(__dirname, "data");
const LEADS_FILE = path.join(DATA, "leads.json");
const MESSAGES_FILE = path.join(DATA, "messages.json");
const CARS_FILE = path.join(DATA, "cars.json");
const PHOTO_DIR = path.join(__dirname, "public", "cars");

app.disable("x-powered-by");
// Public forms get a small JSON limit; the admin API sets its own.
const smallJson = express.json({ limit: "10kb" });
app.use((req, res, next) => req.path.startsWith("/api/admin/") ? next() : smallJson(req, res, next));
// Each car's own page, e.g. /car/MJ1044-2018-toyota-hilux-sr5 (the words after the id are optional).
// The title, description and photo are filled in here so links shared on Facebook show the right car.
const attr = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
app.get(/^\/car\/([A-Za-z0-9]+)(?:-[A-Za-z0-9-]*)?\/?$/, async (req, res, next) => {
  try {
    const [template, cars] = await Promise.all([
      fs.readFile(path.join(__dirname, "public", "car.html"), "utf8"),
      readJson(CARS_FILE, []),
    ]);
    const car = cars.find(c => c.id === req.params[0] && !c.hidden);
    const origin = `${req.protocol}://${req.get("host")}`;
    let title = "Car not available · MJ's Auto Hub";
    let desc = "This car has sold or is no longer listed. See what's in stock now at MJ's Auto Hub, Avondale, Auckland.";
    let extra = '<meta name="robots" content="noindex">';
    if (car) {
      const name = `${car.year} ${car.make} ${car.model} ${car.trim || ""}`.trim();
      const price = "$" + Number(car.price).toLocaleString("en-NZ");
      title = `${name} · ${price} · MJ's Auto Hub`;
      desc = [`${name} for ${price}`, `${Number(car.km).toLocaleString("en-NZ")} km`, car.engine, car.trans, car.origin].filter(Boolean).join(", ") + ". Inspected, PPSR checked, current WOF and rego. MJ's Auto Hub, Avondale, Auckland.";
      const photo = (car.photos || [])[0];
      const ld = {
        "@context": "https://schema.org", "@type": "Car", name, brand: car.make, model: car.model,
        vehicleModelDate: String(car.year), bodyType: car.body, color: car.colorName || undefined,
        mileageFromOdometer: { "@type": "QuantitativeValue", value: car.km, unitCode: "KMT" },
        image: photo ? origin + photo : undefined, description: car.note || undefined,
        offers: { "@type": "Offer", price: car.price, priceCurrency: "NZD", availability: "https://schema.org/InStock",
          seller: { "@type": "AutoDealer", name: "MJ's Auto Hub", telephone: "+64 22 529 4271" } },
      };
      extra = (photo ? `<meta property="og:image" content="${attr(origin + photo)}">\n` : "") +
        `<meta property="og:url" content="${attr(origin + req.path)}">\n` +
        `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
    }
    res.status(car ? 200 : 404).type("html").send(template
      .replaceAll("__TITLE__", attr(title))
      .replaceAll("__DESC__", attr(desc))
      .replace("__OG_EXTRA__", extra));
  } catch (err) { next(err); }
});

// car.html is only a template for the route above.
app.get(["/car", "/car/", "/car.html"], (req, res) => res.redirect(301, "/cars"));

// The stock page shares its name with the public/cars photo folder, so route it explicitly.
app.get(["/cars", "/cars/"], (req, res) => res.sendFile(path.join(__dirname, "public", "cars.html")));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, "utf8")); }
  catch (err) { if (err.code === "ENOENT") return fallback; throw err; }
}

// Cars and business info are read fresh on every request,
// so edits to data/cars.json or data/site.json show up without a restart.
app.get("/api/cars", async (req, res, next) => {
  try { res.json((await readJson(CARS_FILE, [])).filter(c => !c.hidden)); } catch (err) { next(err); }
});
app.get("/api/site", async (req, res, next) => {
  try { res.json(await readJson(path.join(DATA, "site.json"), {})); } catch (err) { next(err); }
});

// Simple per-IP limit so the booking form can't be flooded.
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now(), windowMs = 10 * 60 * 1000, max = 5;
  const list = (hits.get(req.ip) || []).filter(t => now - t < windowMs);
  if (list.length >= max) return res.status(429).json({ error: "Too many requests. Please call us instead" });
  list.push(now); hits.set(req.ip, list); next();
}

// Writes are queued so two bookings at once can't overwrite each other.
let writeQueue = Promise.resolve();
function appendTo(file, entry) {
  const job = writeQueue.then(async () => {
    const list = await readJson(file, []);
    list.push(entry);
    await fs.writeFile(file, JSON.stringify(list, null, 2));
  });
  writeQueue = job.catch(() => {});
  return job;
}
const saveLead = lead => appendTo(LEADS_FILE, lead);
// Read-modify-write on a JSON file, in the same queue as appendTo.
function updateJson(file, fallback, change) {
  const job = writeQueue.then(async () => {
    const data = await readJson(file, fallback);
    const result = await change(data);
    await fs.writeFile(file, JSON.stringify(data, null, 2) + "\n");
    return result;
  });
  writeQueue = job.catch(() => {});
  return job;
}

const clean = (v, max) => String(v ?? "").trim().slice(0, max);

app.post("/api/leads", rateLimit, async (req, res, next) => {
  const b = req.body || {};
  const lead = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    name: clean(b.name, 80),
    phone: clean(b.phone, 30),
    carId: clean(b.carId, 20),
    date: clean(b.date, 10),
    time: clean(b.time, 20),
    message: clean(b.message, 1000),
  };
  if (!lead.name) return res.status(400).json({ error: "Enter your name" });
  if (lead.phone.replace(/\D/g, "").length < 7) return res.status(400).json({ error: "Enter a phone number we can call" });
  if (lead.date && !/^\d{4}-\d{2}-\d{2}$/.test(lead.date)) lead.date = "";
  try {
    const cars = await readJson(path.join(DATA, "cars.json"), []);
    const car = cars.find(c => c.id === lead.carId);
    lead.car = car ? `${car.year} ${car.make} ${car.model} ${car.trim}` : "";
    await saveLead(lead);
    console.log(`New test-drive request from ${lead.name} (${lead.phone})${lead.car ? " for " + lead.car : ""}`);
    res.status(201).json({ ok: true });
  } catch (err) { next(err); }
});

// General enquiries from the Contact page.
const TOPICS = ["Buying a car", "Finance", "Trade-in", "Selling my car", "Something else"];
const METHODS = ["Call", "Text", "Email"];
app.post("/api/messages", rateLimit, async (req, res, next) => {
  const b = req.body || {};
  const msg = {
    id: crypto.randomUUID(),
    receivedAt: new Date().toISOString(),
    name: clean(b.name, 80),
    phone: clean(b.phone, 30),
    email: clean(b.email, 120),
    topic: TOPICS.includes(b.topic) ? b.topic : "Something else",
    carId: clean(b.carId, 20),
    method: METHODS.includes(b.method) ? b.method : "Call",
    message: clean(b.message, 2000),
  };
  if (!msg.name) return res.status(400).json({ error: "Enter your name" });
  const hasPhone = msg.phone.replace(/\D/g, "").length >= 7;
  const hasEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(msg.email);
  if (msg.email && !hasEmail) return res.status(400).json({ error: "Check the email address" });
  if (!hasPhone && !hasEmail) return res.status(400).json({ error: "Enter a phone number or email so we can reply" });
  if (msg.method === "Email" && !hasEmail) return res.status(400).json({ error: "Enter an email address, or choose call or text" });
  if (msg.method !== "Email" && !hasPhone) return res.status(400).json({ error: "Enter a phone number, or choose email" });
  if (!msg.message) return res.status(400).json({ error: "Write a short message" });
  try {
    const cars = await readJson(path.join(DATA, "cars.json"), []);
    const car = cars.find(c => c.id === msg.carId);
    msg.car = car ? `${car.year} ${car.make} ${car.model} ${car.trim}` : "";
    await appendTo(MESSAGES_FILE, msg);
    console.log(`New message from ${msg.name} about ${msg.topic.toLowerCase()} (reply by ${msg.method.toLowerCase()})`);
    res.status(201).json({ ok: true });
  } catch (err) { next(err); }
});

// Admin area: manage cars and photos, read requests and messages. Only turned on when ADMIN_PASSWORD is set.
function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) return res.status(404).send("Not found");
  const [scheme, encoded] = (req.headers.authorization || "").split(" ");
  const pass = scheme === "Basic" && encoded ? Buffer.from(encoded, "base64").toString().split(":").slice(1).join(":") : "";
  const a = Buffer.from(pass), b = Buffer.from(ADMIN_PASSWORD);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  res.set("WWW-Authenticate", 'Basic realm="MJs Auto Hub staff"').status(401).send("Password required");
}

const BODIES = ["Hatchback", "Sedan", "Station Wagon", "SUV", "Ute", "People Mover", "Coupe"];
const ORIGINS = ["NZ New", "Import"];
const PHOTO_PATH = /^\/cars\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/;
class InputError extends Error {}
// Text shown on the site: trimmed, length-capped, and without < > so it can't inject markup.
const text = (v, max) => clean(v, max).replace(/[<>]/g, "");
function int(v, name, min, max) {
  const n = Number(String(v ?? "").replace(/[,$\s]/g, ""));
  if (!Number.isInteger(n) || n < min || n > max) throw new InputError(`Check the ${name}`);
  return n;
}
function carFromInput(b, existing = {}) {
  const car = {
    ...existing,
    year: int(b.year, "year", 1950, 2100),
    make: text(b.make, 40),
    model: text(b.model, 40),
    trim: text(b.trim, 40),
    body: BODIES.includes(b.body) ? b.body : b.body === "Truck" ? "Ute" : "Sedan",
    price: int(b.price, "price", 0, 10000000),
    km: int(b.km, "kms", 0, 2000000),
    color: /^#[0-9a-f]{6}$/i.test(b.color) ? b.color : "#b8bcc2",
    colorName: text(b.colorName, 40),
    engine: text(b.engine, 40),
    trans: text(b.trans, 30),
    drive: text(b.drive, 10),
    econ: text(b.econ, 30),
    owners: b.owners === "" || b.owners == null ? 1 : int(b.owners, "number of owners", 0, 20),
    origin: ORIGINS.includes(b.origin) ? b.origin : "NZ New",
    tag: text(b.tag, 20),
    note: text(b.note, 1500),
    photos: Array.isArray(b.photos) ? b.photos.filter(p => PHOTO_PATH.test(p)).slice(0, 30) : [],
    hidden: !!b.hidden,
    featured: !!b.featured,
  };
  if (!car.make) throw new InputError("Enter the make, like Toyota");
  if (!car.model) throw new InputError("Enter the model, like Corolla");
  if (!car.tag) delete car.tag;
  if (!car.featured) delete car.featured;
  return car;
}
async function deletePhotos(paths) {
  for (const p of paths) {
    if (!PHOTO_PATH.test(p)) continue;
    await fs.unlink(path.join(PHOTO_DIR, path.basename(p))).catch(() => {});
  }
}

const admin = express.Router();
admin.use(requireAdmin);

admin.get("/api/admin/cars", async (req, res, next) => {
  try { res.json(await readJson(CARS_FILE, [])); } catch (err) { next(err); }
});

admin.post("/api/admin/cars", express.json({ limit: "50kb" }), async (req, res, next) => {
  try {
    const car = await updateJson(CARS_FILE, [], cars => {
      const nums = cars.map(c => +String(c.id).replace(/\D/g, "")).filter(Number.isFinite);
      const id = "MJ" + (Math.max(1000, ...nums) + 1);
      const newest = Math.min(0, ...cars.map(c => Number(c.added) || 0));
      const car = { id, ...carFromInput(req.body || {}), added: newest - 1 };
      cars.unshift(car);
      return car;
    });
    res.status(201).json(car);
  } catch (err) { next(err); }
});

admin.put("/api/admin/cars/:id", express.json({ limit: "50kb" }), async (req, res, next) => {
  try {
    let removed = [];
    const car = await updateJson(CARS_FILE, [], cars => {
      const i = cars.findIndex(c => c.id === req.params.id);
      if (i < 0) throw new InputError("That car no longer exists. Refresh the page");
      const updated = carFromInput(req.body || {}, cars[i]);
      removed = (cars[i].photos || []).filter(p => !updated.photos.includes(p));
      cars[i] = updated;
      return updated;
    });
    await deletePhotos(removed);
    res.json(car);
  } catch (err) { next(err); }
});

admin.delete("/api/admin/cars/:id", async (req, res, next) => {
  try {
    const car = await updateJson(CARS_FILE, [], cars => {
      const i = cars.findIndex(c => c.id === req.params.id);
      if (i < 0) throw new InputError("That car no longer exists. Refresh the page");
      return cars.splice(i, 1)[0];
    });
    await deletePhotos(car.photos || []);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Photos are resized in the browser, then sent as a raw image body.
const PHOTO_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
admin.post("/api/admin/photos", express.raw({ type: Object.keys(PHOTO_TYPES), limit: "12mb" }), async (req, res, next) => {
  try {
    const ext = PHOTO_TYPES[req.headers["content-type"]];
    if (!ext || !Buffer.isBuffer(req.body) || !req.body.length) throw new InputError("Upload a JPEG, PNG or WebP photo");
    await fs.mkdir(PHOTO_DIR, { recursive: true });
    const name = `${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
    await fs.writeFile(path.join(PHOTO_DIR, name), req.body);
    res.status(201).json({ path: "/cars/" + name });
  } catch (err) { next(err); }
});

admin.get("/api/admin/inbox", async (req, res, next) => {
  try {
    res.json({
      leads: (await readJson(LEADS_FILE, [])).slice().reverse(),
      messages: (await readJson(MESSAGES_FILE, [])).slice().reverse(),
    });
  } catch (err) { next(err); }
});

admin.use("/admin", express.static(path.join(__dirname, "admin")));
app.use(admin);

app.use((err, req, res, next) => {
  if (err instanceof InputError) return res.status(400).json({ error: err.message });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "That file is too big" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on our end" });
});

app.listen(PORT, () => {
  console.log(`MJ's Auto Hub running at http://localhost:${PORT}`);
  if (ADMIN_PASSWORD) console.log(`Admin: http://localhost:${PORT}/admin`);
  else console.log("Admin area /admin is off. Set ADMIN_PASSWORD to turn it on.");
});
