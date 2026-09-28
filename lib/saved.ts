"use client";
// Saved cars live in this browser only (localStorage), never on the server.
import { useSyncExternalStore } from "react";

const KEY = "mj-saved";
const EVENT = "mj-saved-change";
const EMPTY: string[] = [];
let cache: { raw: string | null; ids: string[] } = { raw: null, ids: EMPTY };

function read(): string[] {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch {}
  if (raw === cache.raw) return cache.ids;
  let ids = EMPTY;
  try { const parsed = JSON.parse(raw || "[]"); if (Array.isArray(parsed)) ids = parsed.map(String); } catch {}
  cache = { raw, ids };
  return ids;
}
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => { window.removeEventListener("storage", onChange); window.removeEventListener(EVENT, onChange); };
}

export function useSaved() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export function toggleSaved(id: string) {
  const ids = new Set(read());
  if (ids.has(id)) ids.delete(id); else ids.add(id);
  try { localStorage.setItem(KEY, JSON.stringify([...ids])); } catch {}
  window.dispatchEvent(new Event(EVENT));
  return ids.has(id);
}
