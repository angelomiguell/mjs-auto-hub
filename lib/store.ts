// Where the site keeps its data.
//
// On Vercel the site's own files can't be changed, so data goes to online storage:
//   - cars, test-drive requests and messages -> Upstash Redis (Vercel: Storage -> Upstash for Redis)
//   - photos -> Vercel Blob (Vercel: Storage -> Blob, public store)
// On your own computer (no storage connected) everything stays in the data/ folder and public/cars.
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import http from "http";
import https from "https";
import { cache } from "react";
import type { Car } from "./cars";
import seedCars from "@/data/cars.json";

const DATA = path.join(process.cwd(), "data");
const PHOTO_DIR = path.join(process.cwd(), "public", "cars");

// Vercel's Upstash integration sets KV_REST_API_*; a database made on upstash.com uses UPSTASH_REDIS_REST_*.
// Vercel lets you add a custom prefix when connecting (e.g. STORAGE_KV_REST_API_URL), so match on the ending.
function envEnding(...endings: string[]) {
  for (const end of endings) {
    if (process.env[end]) return process.env[end]!;
    const key = Object.keys(process.env).find(k => k.endsWith("_" + end) && !k.includes("READ_ONLY"));
    if (key) return process.env[key]!;
  }
  return "";
}
const REDIS_URL = envEnding("KV_REST_API_URL", "UPSTASH_REDIS_REST_URL");
const REDIS_TOKEN = envEnding("KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN");
// Vercel Blob: connected projects get BLOB_STORE_ID (and sign in automatically); older setups use a read-write token.
const BLOB_TOKEN = process.env.BLOB_READ_WRITE_TOKEN || "";
const blobAuth = () => (BLOB_TOKEN ? { token: BLOB_TOKEN } : {});
export const useRedis = !!(REDIS_URL && REDIS_TOKEN);
export const useBlob = !!(BLOB_TOKEN || process.env.BLOB_STORE_ID);
const KEY = (name: string) => `mj:${name}`; // e.g. mj:cars, mj:leads, mj:messages

export class StorageError extends Error {
  userMessage: string;
  constructor(userMessage: string) { super(userMessage); this.userMessage = userMessage; }
}

// On Vercel the data folder is read-only, so saving needs Redis connected.
function needsDatabase() {
  if (process.env.VERCEL && !useRedis) {
    throw new StorageError("The database isn't connected yet. In Vercel, connect Upstash Redis (from the Marketplace) to this project and redeploy");
  }
}

// ---------- Redis (Upstash REST API: send a command as a JSON array) ----------
// Sent with Node's own http client rather than fetch(): Next.js caches and de-duplicates fetch() calls
// while building pages, which would hand back stale or empty data. Whole pages are cached instead.
function post(url: string, body: unknown): Promise<{ ok: boolean; status: number; json: () => Promise<any> }> {
  const u = new URL(url);
  const payload = JSON.stringify(body);
  const lib = u.protocol === "http:" ? http : https;
  return new Promise((resolve, reject) => {
    const req = lib.request(u, {
      method: "POST",
      headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "Content-Type": "application/json", "Content-Length": Buffer.byteLength(payload) },
      timeout: 10_000,
    }, res => {
      let text = "";
      res.setEncoding("utf8");
      res.on("data", chunk => { text += chunk; });
      res.on("end", () => {
        const status = res.statusCode || 0;
        resolve({ ok: status >= 200 && status < 300, status, json: async () => JSON.parse(text) });
      });
    });
    req.on("timeout", () => req.destroy(new Error("Redis request timed out")));
    req.on("error", reject);
    req.end(payload);
  });
}

async function redis(...command: (string | number)[]) {
  const res = await post(REDIS_URL, command);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`Redis ${command[0]} failed: ${data.error || res.status}`);
  return data.result;
}

// Several commands in one request (Upstash /pipeline endpoint)
async function redisPipeline(commands: (string | number)[][]) {
  if (!commands.length) return [];
  const res = await post(REDIS_URL.replace(/\/$/, "") + "/pipeline", commands);
  const data = await res.json().catch(() => null);
  if (!res.ok || !Array.isArray(data)) throw new Error(`Redis pipeline failed: ${res.status}`);
  return data.map((r: { error?: string; result: unknown }) => {
    if (r.error) throw new Error(`Redis: ${r.error}`);
    return r.result;
  });
}

// ---------- Local files ----------
const file = (name: string) => path.join(DATA, `${name}.json`);
async function readFile<T>(name: string, fallback: T): Promise<T> {
  try { return JSON.parse(await fs.readFile(file(name), "utf8")); }
  catch (err) { if ((err as NodeJS.ErrnoException).code === "ENOENT") return fallback; throw err; }
}
// Writes are queued so two saves at once can't overwrite each other.
let queue: Promise<unknown> = Promise.resolve();
function queued<T>(job: () => Promise<T>): Promise<T> {
  const run = queue.then(job);
  queue = run.catch(() => {});
  return run;
}

// ---------- Cars: one JSON document ----------
export async function getCars(): Promise<Car[]> {
  if (!useRedis) return readFile<Car[]>("cars", []);
  const raw = await redis("GET", KEY("cars"));
  if (raw) return JSON.parse(raw);
  // First run on Vercel: start from the cars in data/cars.json
  await redis("SET", KEY("cars"), JSON.stringify(seedCars), "NX");
  return JSON.parse(await redis("GET", KEY("cars")));
}
// One read per page render, shared by the page and its metadata.
export const getCarsOnce = cache(getCars);
export const publicCars = async () => (await getCarsOnce()).filter(c => !c.hidden);

// Read, change and save the car list. change(cars) edits the array in place and returns a result.
export function updateCars<T>(change: (cars: Car[]) => T | Promise<T>): Promise<T> {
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
export type ListName = "leads" | "messages";
export async function addTo(list: ListName, entry: object) {
  needsDatabase();
  if (useRedis) { await redis("RPUSH", KEY(list), JSON.stringify(entry)); return; }
  await queued(async () => {
    const items = await readFile<object[]>(list, []);
    items.push(entry);
    await fs.writeFile(file(list), JSON.stringify(items, null, 2));
  });
}
export async function getList<T = Record<string, string>>(list: ListName): Promise<T[]> {
  if (!useRedis) return readFile<T[]>(list, []);
  return ((await redis("LRANGE", KEY(list), 0, -1)) as string[]).map(s => JSON.parse(s));
}

// ---------- Photos ----------
export const EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
// A photo is either a local file (/cars/abc.jpg) or a Vercel Blob address.
const LOCAL_PHOTO = /^\/cars\/[a-z0-9-]+\.(jpg|jpeg|png|webp)$/;
const BLOB_PHOTO = /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/cars\/[A-Za-z0-9._-]+$/;
export const isPhoto = (p: unknown): p is string => typeof p === "string" && (LOCAL_PHOTO.test(p) || BLOB_PHOTO.test(p));

export async function savePhoto(buffer: Buffer, contentType: string) {
  const name = `${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}.${EXT[contentType]}`;
  if (useBlob) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`cars/${name}`, buffer, { access: "public", contentType, addRandomSuffix: false, ...blobAuth() });
    return blob.url;
  }
  await fs.mkdir(PHOTO_DIR, { recursive: true });
  await fs.writeFile(path.join(PHOTO_DIR, name), buffer);
  return "/cars/" + name;
}
export async function deletePhotos(paths: string[]) {
  const blobs = paths.filter(p => BLOB_PHOTO.test(p));
  if (blobs.length && useBlob) {
    const { del } = await import("@vercel/blob");
    await del(blobs, blobAuth()).catch(err => console.error("Couldn't delete photos:", err.message));
  }
  // Local photos can only be removed when running on your own computer
  if (!process.env.VERCEL) {
    for (const p of paths.filter(p => LOCAL_PHOTO.test(p))) {
      await fs.unlink(path.join(PHOTO_DIR, path.basename(p))).catch(() => {});
    }
  }
}

// ---------- Car page views: one count per car per day (New Zealand time) ----------
// Only counts; no names, IP addresses or other personal details are stored.
export const nzDay = (date = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(date); // YYYY-MM-DD
function lastDays(n: number) {
  const days: string[] = [];
  for (let i = 0; i < n; i++) days.push(nzDay(new Date(Date.now() - i * 86400000)));
  return [...new Set(days)];
}
export async function addView(carId: string) {
  const day = nzDay();
  if (useRedis) {
    await redisPipeline([["HINCRBY", KEY(`views:${day}`), carId, 1], ["EXPIRE", KEY(`views:${day}`), 60 * 60 * 24 * 400]]);
    return;
  }
  if (process.env.VERCEL) return; // no storage connected: skip quietly, it's only a count
  await queued(async () => {
    const views = await readFile<Record<string, Record<string, number>>>("views", {});
    views[day] = views[day] || {};
    views[day][carId] = (views[day][carId] || 0) + 1;
    await fs.writeFile(file("views"), JSON.stringify(views));
  });
}
// Views per car over the last n days: { carId: count }
export async function getViews(n: number) {
  const days = lastDays(n), total: Record<string, number> = {};
  let perDay: Record<string, number>[];
  if (useRedis) {
    const results = await redisPipeline(days.map(d => ["HGETALL", KEY(`views:${d}`)]));
    // Upstash returns HGETALL as a flat [field, value, field, value] list
    perDay = results.map(r => {
      const o: Record<string, number> = {};
      if (Array.isArray(r)) for (let i = 0; i < r.length; i += 2) o[r[i]] = Number(r[i + 1]);
      else if (r && typeof r === "object") for (const [k, v] of Object.entries(r)) o[k] = Number(v);
      return o;
    });
  } else {
    const views = await readFile<Record<string, Record<string, number>>>("views", {});
    perDay = days.map(d => views[d] || {});
  }
  for (const day of perDay) for (const [id, v] of Object.entries(day)) total[id] = (total[id] || 0) + v;
  return total;
}
