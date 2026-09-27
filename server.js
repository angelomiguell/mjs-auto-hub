const express = require("express");
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const store = require("./store");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";

app.disable("x-powered-by");
app.set("trust proxy", true);   // behind Vercel's proxy: gives the real https address and visitor IP
// Public forms get a small JSON limit; the admin API sets its own.
const smallJson = express.json({ limit: "10kb" });
app.use((req, res, next) => req.path.startsWith("/api/admin/") ? next() : smallJson(req, res, next));

class InputError extends Error {}
const clean = (v, max) => String(v ?? "").trim().slice(0, max);
const carName = car => car ? `${car.year} ${car.make} ${car.model} ${car.trim || ""}`.trim() : "";
const isSold = car => car && car.status === "sold";
const origin = req => `${req.protocol}://${req.get("host")}`;
const NOT_FOUND_PAGE = path.join(__dirname, "views", "404.html");
const notFound = (req, res) => req.path.startsWith("/api/")
  ? res.status(404).json({ error: "Not found" })
  : res.status(404).sendFile(NOT_FOUND_PAGE);

// Each car's own page, e.g. /car/MJ1044-2018-toyota-hilux-sr5 (the words after the id are optional).
// The title, description and photo are filled in here so links shared on Facebook show the right car.
const attr = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
app.get(/^\/car\/([A-Za-z0-9]+)(?:-[A-Za-z0-9-]*)?\/?$/, async (req, res, next) => {
  try {
    const [template, cars] = await Promise.all([
      fs.readFile(path.join(__dirname, "views", "car.html"), "utf8"),   // template, filled in below
      store.getCars(),
    ]);
    const car = cars.find(c => c.id === req.params[0] && !c.hidden);
    const site = origin(req);
    let title = "Car not available · MJ's Auto Hub";
    let desc = "This car has sold or is no longer listed. See what's in stock now at MJ's Auto Hub, Avondale, Auckland.";
    let extra = '<meta name="robots" content="noindex">';
    if (car) {
      const name = carName(car);
      const price = "$" + Number(car.price).toLocaleString("en-NZ");
      if (isSold(car)) {
        title = `Sold: ${name} · MJ's Auto Hub`;
        desc = `This ${name} has sold. See the cars in stock now at MJ's Auto Hub, Avondale, Auckland.`;
      } else {
        title = `${name} · ${price} · MJ's Auto Hub`;
        desc = [`${name} for ${price}`, `${Number(car.km).toLocaleString("en-NZ")} km`, car.engine, car.trans, car.origin].filter(Boolean).join(", ") + ". Inspected, PPSR checked, current WOF and rego. MJ's Auto Hub, Avondale, Auckland.";
      }
      const first = (car.photos || [])[0];
      const photo = first ? (first.startsWith("http") ? first : site + first) : "";
      const ld = {
        "@context": "https://schema.org", "@type": "Car", name, brand: car.make, model: car.model,
        vehicleModelDate: String(car.year), bodyType: car.body, color: car.colorName || undefined,
        mileageFromOdometer: { "@type": "QuantitativeValue", value: car.km, unitCode: "KMT" },
        image: photo || undefined, description: car.note || undefined,
        offers: { "@type": "Offer", price: car.price, priceCurrency: "NZD", availability: isSold(car) ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
          seller: { "@type": "AutoDealer", name: "MJ's Auto Hub", telephone: "+64 22 529 4271" } },
      };
      extra = (photo ? `<meta property="og:image" content="${attr(photo)}">\n` : "") +
        `<meta property="og:url" content="${attr(site + req.path)}">\n` +
        `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`;
    }
    res.status(car ? 200 : 404).type("html").send(template
      .replaceAll("__TITLE__", attr(title))
      .replaceAll("__DESC__", attr(desc))
      .replace("__OG_EXTRA__", extra));
  } catch (err) { next(err); }
});

// Old address for the template; the page itself lives at /car/<id>.
app.get(["/car", "/car/", "/car.html"], (req, res) => res.redirect(301, "/cars"));

// Pages, styles and photos in public/. On Vercel these are served directly by Vercel
// (vercel.json "cleanUrls" turns /finance into finance.html); express.static is only used on your computer.
// The stock page shares its name with the public/cars photo folder, so route it explicitly.
app.get(["/cars", "/cars/"], (req, res) => res.sendFile(path.join(__dirname, "public", "cars.html")));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

// Search engines: keep the admin area and the API out, point to the sitemap.
app.get("/robots.txt", (req, res) => {
  res.type("text/plain").send(`User-agent: *\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${origin(req)}/sitemap.xml\n`);
});
const carSlug = c => `${c.year} ${c.make} ${c.model} ${c.trim || ""}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
app.get("/sitemap.xml", async (req, res, next) => {
  try {
    const cars = (await store.getCars()).filter(c => !c.hidden);
    const urls = ["/", "/cars", "/finance", "/why", "/contact", "/privacy", "/terms"]
      .concat(cars.map(c => `/car/${encodeURIComponent(c.id)}-${carSlug(c)}`));
    res.type("application/xml").send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      urls.map(u => `  <url><loc>${attr(origin(req) + u)}</loc></url>`).join("\n") + `\n</urlset>\n`);
  } catch (err) { next(err); }
});

// Cars and business info are read fresh on every request, so admin edits show up straight away.
app.get("/api/cars", async (req, res, next) => {
  try { res.json((await store.getCars()).filter(c => !c.hidden)); } catch (err) { next(err); }
});
app.get("/api/site", async (req, res, next) => {
  try { res.json(await store.getSite()); } catch (err) { next(err); }
});

// A car page was opened: add one to that car's count for today (for the admin dashboard).
// Sent by the page's script, so most bots aren't counted; each browser counts once per car per day.
const viewHits = new Map();
app.post("/api/views/:id", async (req, res, next) => {
  try {
    const now = Date.now(), recent = (viewHits.get(req.ip) || []).filter(t => now - t < 60000);
    if (recent.length >= 30) return res.status(429).json({ error: "Too many requests" });
    recent.push(now); viewHits.set(req.ip, recent);
    const car = (await store.getCars()).find(c => c.id === req.params.id && !c.hidden);
    if (!car) return res.status(404).json({ error: "Not found" });
    await store.addView(car.id);
    res.status(204).end();
  } catch (err) { next(err); }
});

// Simple per-IP limit so the forms can't be flooded.
const hits = new Map();
function rateLimit(req, res, next) {
  const now = Date.now(), windowMs = 10 * 60 * 1000, max = 5;
  const list = (hits.get(req.ip) || []).filter(t => now - t < windowMs);
  if (list.length >= max) return res.status(429).json({ error: "Too many requests. Please call us instead" });
  list.push(now); hits.set(req.ip, list); next();
}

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
    lead.car = carName((await store.getCars()).find(c => c.id === lead.carId));
    await store.addTo("leads", lead);
    console.log(`New test-drive request from ${lead.name} (${lead.phone})${lead.car ? " for " + lead.car : ""}`);
    res.status(201).json({ ok: true });
  } catch (err) { next(err); }
});

// General enquiries from the Contact page and car pages.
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
    msg.car = carName((await store.getCars()).find(c => c.id === msg.carId));
    await store.addTo("messages", msg);
    console.log(`New message from ${msg.name} about ${msg.topic.toLowerCase()} (reply by ${msg.method.toLowerCase()})`);
    res.status(201).json({ ok: true });
  } catch (err) { next(err); }
});

// ---------- Admin area: manage cars and photos, read requests and messages ----------
// Only turned on when ADMIN_PASSWORD is set (in Vercel: Settings -> Environment Variables).
function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) return notFound(req, res);
  const [scheme, encoded] = (req.headers.authorization || "").split(" ");
  const pass = scheme === "Basic" && encoded ? Buffer.from(encoded, "base64").toString().split(":").slice(1).join(":") : "";
  const a = Buffer.from(pass), b = Buffer.from(ADMIN_PASSWORD);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  res.set("WWW-Authenticate", 'Basic realm="MJs Auto Hub staff"').status(401).send("Password required");
}

const BODIES = ["Hatchback", "Sedan", "Station Wagon", "SUV", "Ute", "People Mover", "Coupe"];
const ORIGINS = ["NZ New", "Import"];
// Text shown on the site: trimmed, length-capped, and without < > so it can't inject markup.
const text = (v, max) => clean(v, max).replace(/[<>]/g, "");
function int(v, name, min, max) {
  const n = Number(String(v ?? "").replace(/[,$\s]/g, ""));
  if (!Number.isInteger(n) || n < min || n > max) throw new InputError(`Check the ${name}`);
  return n;
}
// Record when a car is marked sold (used for "sold this month" and "days to sell"); clear it if it goes back on sale.
function setSoldDate(car, before = {}) {
  if (car.status === "sold") car.soldAt = before.status === "sold" && before.soldAt ? before.soldAt : new Date().toISOString();
  else delete car.soldAt;
  if (car.status === "sold") delete car.featured;   // sold cars don't belong in "Highlighted cars"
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
    photos: Array.isArray(b.photos) ? b.photos.filter(store.isPhoto).slice(0, 30) : [],
    hidden: !!b.hidden,
    featured: !!b.featured,
    status: b.status === "sold" ? "sold" : "available",
  };
  setSoldDate(car, existing);
  if (!car.make) throw new InputError("Enter the make, like Toyota");
  if (!car.model) throw new InputError("Enter the model, like Corolla");
  if (!car.tag) delete car.tag;
  if (!car.featured) delete car.featured;
  return car;
}

const adminApi = express.Router();
const carJson = express.json({ limit: "50kb" });

adminApi.get("/cars", async (req, res, next) => {
  try { res.json(await store.getCars()); } catch (err) { next(err); }
});

adminApi.post("/cars", carJson, async (req, res, next) => {
  try {
    const car = await store.updateCars(cars => {
      const nums = cars.map(c => +String(c.id).replace(/\D/g, "")).filter(Number.isFinite);
      const id = "MJ" + (Math.max(1000, ...nums) + 1);
      const newest = Math.min(0, ...cars.map(c => Number(c.added) || 0));
      const car = { id, ...carFromInput(req.body || {}), added: newest - 1, listedAt: new Date().toISOString() };
      cars.unshift(car);
      return car;
    });
    res.status(201).json(car);
  } catch (err) { next(err); }
});

adminApi.put("/cars/:id", carJson, async (req, res, next) => {
  try {
    let removed = [];
    const car = await store.updateCars(cars => {
      const i = cars.findIndex(c => c.id === req.params.id);
      if (i < 0) throw new InputError("That car no longer exists. Refresh the page");
      const updated = carFromInput(req.body || {}, cars[i]);
      removed = (cars[i].photos || []).filter(p => !updated.photos.includes(p));
      cars[i] = updated;
      return updated;
    });
    await store.deletePhotos(removed);
    res.json(car);
  } catch (err) { next(err); }
});

adminApi.delete("/cars/:id", async (req, res, next) => {
  try {
    const car = await store.updateCars(cars => {
      const i = cars.findIndex(c => c.id === req.params.id);
      if (i < 0) throw new InputError("That car no longer exists. Refresh the page");
      return cars.splice(i, 1)[0];
    });
    await store.deletePhotos(car.photos || []);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

// Mark as sold / back in stock straight from the car list
adminApi.patch("/cars/:id/status", carJson, async (req, res, next) => {
  try {
    const status = req.body && req.body.status;
    if (!["sold", "available"].includes(status)) throw new InputError("Choose sold or available");
    const car = await store.updateCars(cars => {
      const c = cars.find(x => x.id === req.params.id);
      if (!c) throw new InputError("That car no longer exists. Refresh the page");
      const before = { ...c };
      c.status = status;
      setSoldDate(c, before);
      return c;
    });
    res.json(car);
  } catch (err) { next(err); }
});

// Dashboard figures, all worked out from the real data each time they're asked for.
adminApi.get("/metrics", async (req, res, next) => {
  try {
    const [cars, leads, messages, views7, viewsToday] = await Promise.all([
      store.getCars(), store.getList("leads"), store.getList("messages"), store.getViews(7), store.getViews(1),
    ]);
    const now = Date.now(), DAY = 86400000;
    const month = store.nzDay().slice(0, 7);                 // e.g. 2026-09, New Zealand time
    const today = store.nzDay();
    const nzDayOf = iso => store.nzDay(new Date(iso));
    const days = (a, b) => Math.max(0, Math.round((new Date(b) - new Date(a)) / DAY));
    const avg = list => list.length ? Math.round(list.reduce((s, n) => s + n, 0) / list.length) : null;
    const sum = list => list.reduce((s, c) => s + (Number(c.price) || 0), 0);

    const listed = cars.filter(c => !c.hidden);
    const inStock = listed.filter(c => !isSold(c));
    const sold = cars.filter(isSold);
    const soldThisMonth = sold.filter(c => c.soldAt && nzDayOf(c.soldAt).slice(0, 7) === month);
    const count = (list, fromMs) => list.filter(x => new Date(x.receivedAt).getTime() >= fromMs).length;
    const todayCount = list => list.filter(x => nzDayOf(x.receivedAt) === today).length;

    const enquiries = {};
    for (const x of [...leads, ...messages]) if (x.carId) enquiries[x.carId] = (enquiries[x.carId] || 0) + 1;
    const byId = Object.fromEntries(cars.map(c => [c.id, c]));
    const row = (id, n) => ({ id, name: carName(byId[id]) || id, sold: isSold(byId[id]), count: n });
    const top = obj => Object.entries(obj).filter(([id]) => byId[id]).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, n]) => row(id, n));

    res.json({
      generatedAt: new Date().toISOString(),
      stock: {
        inStock: inStock.length,
        value: sum(inStock),
        needsPhotos: inStock.filter(c => !(c.photos || []).length).length,
        hidden: cars.filter(c => c.hidden).length,
        avgDaysListed: avg(inStock.filter(c => c.listedAt).map(c => days(c.listedAt, now))),
        withListDate: inStock.filter(c => c.listedAt).length,
      },
      sales: {
        total: sold.length,
        thisMonth: soldThisMonth.length,
        thisMonthValue: sum(soldThisMonth),
        last30: sold.filter(c => c.soldAt && now - new Date(c.soldAt) <= 30 * DAY).length,
        avgDaysToSell: avg(sold.filter(c => c.listedAt && c.soldAt).map(c => days(c.listedAt, c.soldAt))),
        withDates: sold.filter(c => c.listedAt && c.soldAt).length,
      },
      leads: { today: todayCount(leads), last7: count(leads, now - 7 * DAY), total: leads.length },
      messages: { today: todayCount(messages), last7: count(messages, now - 7 * DAY), total: messages.length },
      views: {
        today: Object.values(viewsToday).reduce((s, n) => s + n, 0),
        last7: Object.values(views7).reduce((s, n) => s + n, 0),
        topCars: top(views7),
      },
      topEnquired: top(enquiries),
    });
  } catch (err) { next(err); }
});

// Photos are shrunk in the browser (to 1600px), then sent as a raw image body.
// Vercel accepts request bodies up to 4.5 MB, well above a shrunk photo.
adminApi.post("/photos", express.raw({ type: Object.keys(store.EXT), limit: "4mb" }), async (req, res, next) => {
  try {
    const type = req.headers["content-type"];
    if (!store.EXT[type] || !Buffer.isBuffer(req.body) || !req.body.length) throw new InputError("Upload a JPEG, PNG or WebP photo");
    if (process.env.VERCEL && !store.useBlob) throw new InputError("Photo storage isn't connected yet. In Vercel, connect a public Blob store to this project and redeploy");
    res.status(201).json({ path: await store.savePhoto(req.body, type) });
  } catch (err) { next(err); }
});

adminApi.get("/inbox", async (req, res, next) => {
  try {
    const [leads, messages] = await Promise.all([store.getList("leads"), store.getList("messages")]);
    res.json({ leads: leads.reverse(), messages: messages.reverse() });
  } catch (err) { next(err); }
});

// Tells the admin page whether online storage is connected (shown as a warning if not)
adminApi.get("/status", (req, res) => {
  res.json({ onVercel: !!process.env.VERCEL, database: store.useRedis, photos: store.useBlob });
});

app.use("/api/admin", requireAdmin, adminApi);
// Admin page files are sent by the app (behind the password), not from public/, so they stay private.
// Written out one by one so Vercel knows to include them.
const adminFiles = {
  "/": path.join(__dirname, "admin", "index.html"),
  "/admin.js": path.join(__dirname, "admin", "admin.js"),
  "/admin.css": path.join(__dirname, "admin", "admin.css"),
};
app.get(["/admin", "/admin/admin.js", "/admin/admin.css"], requireAdmin, (req, res) => {
  const url = req.originalUrl.split("?")[0];
  // The page links admin.js and admin.css relative to /admin/, so make sure the address ends in a slash
  if (url === "/admin") return res.redirect(301, "/admin/");
  const file = url === "/admin/" ? "/" : url.slice("/admin".length);
  res.set("Cache-Control", "no-store").sendFile(adminFiles[file]);
});

// Anything else: the site's own "page not found" page
app.use(notFound);

app.use((err, req, res, next) => {
  if (err instanceof InputError) return res.status(400).json({ error: err.message });
  if (err.type === "entity.too.large") return res.status(413).json({ error: "That file is too big" });
  if (err.userMessage) return res.status(503).json({ error: err.userMessage });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on our end" });
});

// On Vercel the app is exported and Vercel runs it; on your computer it starts a server.
module.exports = app;
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`MJ's Auto Hub running at http://localhost:${PORT}`);
    console.log(store.useRedis ? "Saving cars and requests to Upstash Redis" : "Saving cars and requests in the data folder");
    if (ADMIN_PASSWORD) console.log(`Admin: http://localhost:${PORT}/admin`);
    else console.log("Admin area /admin is off. Set ADMIN_PASSWORD to turn it on.");
  });
}
