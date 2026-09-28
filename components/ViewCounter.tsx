"use client";
import { useEffect } from "react";

// Adds one to this car's count for the admin dashboard; each browser counts once per car per day.
export default function ViewCounter({ id }: { id: string }) {
  useEffect(() => {
    const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(new Date());
    const key = `mj-viewed-${id}`;
    try { if (localStorage.getItem(key) === day) return; localStorage.setItem(key, day); } catch {}
    fetch(`/api/views/${encodeURIComponent(id)}`, { method: "POST", keepalive: true }).catch(() => {});
  }, [id]);
  return null;
}
