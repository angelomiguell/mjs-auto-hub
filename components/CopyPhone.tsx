"use client";
import { useState } from "react";
import { SITE } from "@/lib/site";

export default function CopyPhone() {
  const [label, setLabel] = useState("Copy number");
  const copy = async () => {
    try { await navigator.clipboard.writeText(SITE.phone); setLabel("Copied"); }
    catch { window.prompt("Copy our number:", SITE.phone); }
    setTimeout(() => setLabel("Copy number"), 1500);
  };
  return <button type="button" className="btn ghost small" onClick={copy}><span aria-live="polite">{label}</span></button>;
}
