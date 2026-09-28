"use client";
// Small helpers shared by the booking and message forms.
export const isPhone = (v: string) => v.replace(/\D/g, "").length >= 7;
export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
export const firstName = (name: string) => name.trim().split(/\s+/)[0];
export const todayIso = () => new Date().toISOString().slice(0, 10);
export const niceDay = (iso: string) =>
  iso ? new Date(iso + "T12:00").toLocaleDateString("en-NZ", { weekday: "long", month: "short", day: "numeric" }) : "a day that suits you";

export async function post(url: string, body: object) {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong");
}
