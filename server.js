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

app.disable("x-powered-by");
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public"), { extensions: ["html"] }));

async function readJson(file, fallback) {
  try { return JSON.parse(await fs.readFile(file, "utf8")); }
  catch (err) { if (err.code === "ENOENT") return fallback; throw err; }
}

// Cars and business info are read fresh on every request,
// so edits to data/cars.json or data/site.json show up without a restart.
app.get("/api/cars", async (req, res, next) => {
  try { res.json(await readJson(path.join(DATA, "cars.json"), [])); } catch (err) { next(err); }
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

// Staff page listing test-drive requests and messages. Only turned on when ADMIN_PASSWORD is set.
function requireAdmin(req, res, next) {
  if (!ADMIN_PASSWORD) return res.status(404).send("Not found");
  const [scheme, encoded] = (req.headers.authorization || "").split(" ");
  const pass = scheme === "Basic" && encoded ? Buffer.from(encoded, "base64").toString().split(":").slice(1).join(":") : "";
  const a = Buffer.from(pass), b = Buffer.from(ADMIN_PASSWORD);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  res.set("WWW-Authenticate", 'Basic realm="MJs Auto Hub staff"').status(401).send("Password required");
}

const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

app.get("/admin", requireAdmin, async (req, res, next) => {
  try {
    const leads = (await readJson(LEADS_FILE, [])).slice().reverse();
    const messages = (await readJson(MESSAGES_FILE, [])).slice().reverse();
    const when = d => esc(new Date(d).toLocaleString("en-NZ", { timeZone: "Pacific/Auckland" }));
    const msgRows = messages.map(m => `<tr>
      <td>${when(m.receivedAt)}</td><td>${esc(m.name)}</td>
      <td>${esc(m.phone)}${m.phone && m.email ? "<br>" : ""}${esc(m.email)}</td>
      <td>${esc(m.topic)}${m.car ? "<br>" + esc(m.car) : ""}</td><td>${esc(m.method)}</td><td>${esc(m.message)}</td></tr>`).join("");
    const rows = leads.map(l => `<tr>
      <td>${esc(new Date(l.receivedAt).toLocaleString("en-NZ", { timeZone: "Pacific/Auckland" }))}</td>
      <td>${esc(l.name)}</td><td>${esc(l.phone)}</td><td>${esc(l.car || "Not sure yet")}</td>
      <td>${esc(l.date || "Any day")} · ${esc(l.time)}</td><td>${esc(l.message)}</td></tr>`).join("");
    res.send(`<!doctype html><html lang="en-NZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Requests and messages · MJ's Auto Hub</title>
<style>body{font-family:system-ui,sans-serif;background:#0c0c0c;color:#f4f2ef;margin:0;padding:24px 16px}h1{font-size:22px;margin:0 0 16px}
.wrap{overflow-x:auto}table{border-collapse:collapse;width:100%;font-size:14px}th,td{text-align:left;padding:10px;border-bottom:1px solid #2b2727;vertical-align:top}
th{color:#a09a97;font-weight:500;text-transform:uppercase;font-size:12px;letter-spacing:.1em}p{color:#a09a97}</style></head>
<body><h1>Test-drive requests (${leads.length})</h1>
${leads.length ? `<div class="wrap"><table><thead><tr><th>Received</th><th>Name</th><th>Phone</th><th>Car</th><th>When</th><th>Message</th></tr></thead><tbody>${rows}</tbody></table></div>` : "<p>No requests yet.</p>"}
<h1 style="margin-top:40px">Messages (${messages.length})</h1>
${messages.length ? `<div class="wrap"><table><thead><tr><th>Received</th><th>Name</th><th>Contact</th><th>About</th><th>Reply by</th><th>Message</th></tr></thead><tbody>${msgRows}</tbody></table></div>` : "<p>No messages yet.</p>"}
</body></html>`);
  } catch (err) { next(err); }
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on our end" });
});

app.listen(PORT, () => {
  console.log(`MJ's Auto Hub running at http://localhost:${PORT}`);
  if (!ADMIN_PASSWORD) console.log("Staff page /admin is off. Set ADMIN_PASSWORD to turn it on.");
});
