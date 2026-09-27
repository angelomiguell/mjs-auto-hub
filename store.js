// Where the site keeps its data.
//
// On Vercel the site's own files can't be changed, so data goes to online storage:
//   - cars, test-drive requests and messages -> Upstash Redis (connect it in Vercel: Storage -> Upstash for Redis)
//   - photos -> Vercel Blob (connect it in Vercel: Storage -> Blob)
// On your own computer (no storage connected) everything stays in the data/ folder and public/cars, as before.
const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");

const DATA = path.join(__dirname, "data");
const PHOTO_DIR = path.join(__dirname, "public", "cars");

// Vercel's Upstash integration sets KV_REST_API_*; a database made on upstash.com uses UPSTASH_REDIS_REST_*.
// Vercel lets you add a custom prefix when connecting (e.g. STORAGE_KV_REST_API_URL), so match on the ending.
function envEnding(...endings){
  for (const end of endings){
    if (process.env[end]) return process.env[end];
    const key = Object.keys(process.env).find(k => k.endsWith("_" + end) && !k.includes("READ_ONLY"));
    if (key) return process.env[key];
  }
  return "";
}
const REDIS_URL = envEnding("KV_REST_API_URL", "UPSTASH_REDIS_REST_URL");
const REDIS_TOKEN = envEnding("KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");
// Vercel Blob: connected projects get BLOB_STORE_ID (and sign in automatically); older setups use a read-write token.
const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN || "";
const blobAuth = () => BLOB_TOKEN ? { token: BLOB_TOKEN } : {};
const useRedis = !!(REDIS_URL && REDIS_TOKEN);
const useBlob = !!(BLOB_TOKEN || process.env.BLOB_STORE_ID);
const KEY = name => `mj:${name}`;   // e.g. mj:cars, mj:leads, mj:messages

// On Vercel the data folder is read-only, so saving needs Redis connected.
function needsDatabase(){
  if (process.env.VERCEL && !useRedis) {
    throw Object.assign(new Error("No database connected"), {
      userMessage: "The database isn't connected yet. In Vercel, connect Upstash Redis (from the Marketplace) to this project and redeploy",
    });
  }
}

// ---------- Redis (Upstash REST API: send a command as a JSON array) ----------
async function redis(...command){
  const res = await fetch(REDIS_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(command),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`Redis ${command[0]} failed: ${data.error || res.status}`);
  return data.result;
}

// Several commands in one request (Upstash /pipeline endpoint)
async function redisPipeline(commands){
  if (!commands.length) return [];
  const res = await fetch(REDIS_URL.replace(/\/$/, "") + "/pipeline", {
    method: "POST",
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(commands),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !Array.isArray(data)) throw new Error(`Redis pipeline failed: ${res.status}`);
  return data.map(r => { if (r.error) throw new Error(`Redis: ${r.error}`); return r.result; });
}

// ---------- Local files ----------
const file = name => path.join(DATA, `${name}.json`);
async function readFile(name, fallback){
  try { return JSON.parse(await fs.readFile(file(name), "utf8")); }
  catch (err) { if (err.code === "ENOENT") return fallback; throw err; }
}
// Writes are queued so two saves at once can't overwrite each other.
let queue = Promise.resolve();
function queued(job){
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
}

// ---------- Cars: one JSON document ----------
async function getCars(){
  if (!useRedis) return readFile("cars", []);
  const raw = await redis("GET", KEY("cars"));
  if (raw) return JSON.parse(raw);
  // First run on Vercel: start from the cars in data/cars.json (required so Vercel includes the file)
  const seed = require("./data/cars.json");
  await redis("SET", KEY("cars"), JSON.stringify(seed), "NX");
  return JSON.parse(await redis("GET", KEY("cars")));
}
// Read, change and save the car list. change(cars) edits the array in place and returns a result.
function updateCars(change){
  needsDatabase();
  return queued(async () => {
    const cars = await getCars();
    const result = await change(cars);
    if (useRedis) await redis("SET", KEY("cars"), JSON.stringify(cars));
    else await fs.writeFile(file("cars"), JSON.stringify(cars, null, 2) + "\n");
    return result;
  });
}

// ---------- Test-drive requests and messages: lists, newest last ----------
function addTo(list, entry){
  needsDatabase();
  if (useRedis) return redis("RPUSH", KEY(list), JSON.stringify(entry));
  return queued(async () => {
    const items = await readFile(list, []);
    items.push(entry);
    await fs.writeFile(file(list), JSON.stringify(items, null, 2));
  });
}
async function getList(list){
  if (!useRedis) return readFile(list, []);
  return (await redis("LRANGE", KEY(list), 0, -1)).map(s => JSON.parse(s));
}

// ---------- Photos ----------
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
// A photo is either a local file (/cars/abc.jpg) or a Vercel Blob address.
const LOCAL_PHOTO = /^\/cars\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/;
const BLOB_PHOTO = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/cars\/[A-Za-z0-9._-]+$/;
const isPhoto = p => typeof p === "string" && (LOCAL_PHOTO.test(p) || BLOB_PHOTO.test(p));

async function savePhoto(buffer, contentType){
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}.${EXT[contentType]}`;
  if (useBlob){
    const { put } = require("@vercel/blob");
    const blob = await put(`cars/${name}`, buffer, { access: "public", contentType, addRandomSuffix: false, ...blobAuth() });
    return blob.url;
  }
  await fs.mkdir(PHOTO_DIR, { recursive: true });
  await fs.writeFile(path.join(PHOTO_DIR, name), buffer);
  return "/cars/" + name;
}
async function deletePhotos(paths){
  const blobs = paths.filter(p => BLOB_PHOTO.test(p));
  if (blobs.length && useBlob){
    const { del } = require("@vercel/blob");
    await del(blobs, blobAuth()).catch(err => console.error("Couldn't delete photos:", err.message));
  }
  // Local photos can only be removed when running on your own computer
  if (!process.env.VERCEL){
    for (const p of paths.filter(p => LOCAL_PHOTO.test(p))){
      await fs.unlink(path.join(PHOTO_DIR, path.basename(p))).catch(() => {});
    }
  }
}

// ---------- Car page views: one count per car per day (New Zealand time) ----------
// Only counts; no names, IP addresses or other personal details are stored.
const nzDay = (date = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(date); // YYYY-MM-DD
function lastDays(n){
  const days = [];
  for (let i = 0; i < n; i++) days.push(nzDay(new Date(Date.now() - i * 86400000)));
  return [...new Set(days)];
}
async function addView(carId){
  const day = nzDay();
  if (useRedis) {
    await redisPipeline([["HINCRBY", KEY(`views:${day}`), carId, 1], ["EXPIRE", KEY(`views:${day}`), 60 * 60 * 24 * 400]]);
    return;
  }
  if (process.env.VERCEL) return;   // no storage connected: skip quietly, it's only a count
  return queued(async () => {
    const views = await readFile("views", {});
    views[day] = views[day] || {};
    views[day][carId] = (views[day][carId] || 0) + 1;
    await fs.writeFile(file("views"), JSON.stringify(views));
  });
}
// Views per car over the last n days: { carId: count }
async function getViews(n){
  const days = lastDays(n), total = {};
  let perDay;
  if (useRedis) {
    const results = await redisPipeline(days.map(d => ["HGETALL", KEY(`views:${d}`)]));
    // Upstash returns HGETALL as a flat [field, value, field, value] list
    perDay = results.map(r => {
      const o = {};
      if (Array.isArray(r)) for (let i = 0; i < r.length; i += 2) o[r[i]] = Number(r[i + 1]);
      else if (r && typeof r === "object") for (const [k, v] of Object.entries(r)) o[k] = Number(v);
      return o;
    });
  } else {
    const views = await readFile("views", {});
    perDay = days.map(d => views[d] || {});
  }
  for (const day of perDay) for (const [id, v] of Object.entries(day)) total[id] = (total[id] || 0) + v;
  return total;
}

// Site settings (hours etc.) are part of the code, edited in data/site.json.
// On Vercel it's loaded with require so the file is included; on your computer it's re-read so edits show straight away.
const getSite = async () => process.env.VERCEL ? require("./data/site.json") : readFile("site", {});

module.exports = { getCars, updateCars, addTo, getList, getSite, addView, getViews, nzDay, isPhoto, savePhoto, deletePhotos, EXT, useRedis, useBlob };
