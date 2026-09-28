"use client";
import { useState } from "react";
import { Heart, Printer, ShareNetwork } from "@phosphor-icons/react/ssr";
import { toggleSaved, useSaved } from "@/lib/saved";

export default function CarTools({ id, url, title }: { id: string; url: string; title: string }) {
  const saved = useSaved().includes(id);
  const [shareLabel, setShareLabel] = useState("Share");
  const share = async () => {
    const full = location.origin + url;
    if (navigator.share) { try { await navigator.share({ title, url: full }); } catch {} return; }
    try { await navigator.clipboard.writeText(full); setShareLabel("Link copied"); }
    catch { window.prompt("Copy this link:", full); }
    setTimeout(() => setShareLabel("Share"), 1800);
  };
  return (
    <div className="cp-tools">
      <span className="cp-stock">Stock #{id}</span>
      <button type="button" className="tool" onClick={share}><ShareNetwork weight="bold" aria-hidden /><span aria-live="polite">{shareLabel}</span></button>
      <button type="button" className="tool" aria-pressed={saved} onClick={() => toggleSaved(id)}>
        <Heart weight={saved ? "fill" : "bold"} aria-hidden /><span>{saved ? "Saved" : "Save"}</span>
      </button>
      <button type="button" className="tool tool-print" onClick={() => window.print()}><Printer weight="bold" aria-hidden /><span>Print</span></button>
    </div>
  );
}
