"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Heart, X } from "@phosphor-icons/react/ssr";
import CarCard from "./CarCard";
import { BODY_TYPES, KM_OPTIONS, PRICE_OPTIONS, byNewest, carName, carUrl, fmt, isSold, kms, matchesText, type Car } from "@/lib/cars";
import { useSaved } from "@/lib/saved";

export type StockFilters = { q: string; make: string; max: string; km: string; body: string; sold: boolean };

const SORTS: Record<string, { label: string; fn: (a: Car, b: Car) => number }> = {
  new: { label: "Newest arrivals", fn: byNewest },
  priceAsc: { label: "Price: low to high", fn: (a, b) => a.price - b.price },
  priceDesc: { label: "Price: high to low", fn: (a, b) => b.price - a.price },
  km: { label: "Lowest kms", fn: (a, b) => a.km - b.km },
  year: { label: "Newest year", fn: (a, b) => b.year - a.year },
};
const EMPTY: StockFilters = { q: "", make: "", max: "", km: "", body: "", sold: true };

export default function StockBrowser({ cars, initial }: { cars: Car[]; initial: StockFilters }) {
  const [f, setF] = useState<StockFilters>(initial);
  const [sort, setSort] = useState("new");
  const saved = useSaved();
  const dialog = useRef<HTMLDialogElement>(null);
  const set = (patch: Partial<StockFilters>) => setF(prev => ({ ...prev, ...patch }));

  const makes = useMemo(() => [...new Set(cars.map(c => c.make))].sort(), [cars]);
  const counts = useMemo(() => Object.fromEntries(BODY_TYPES.map(b => [b.value, cars.filter(c => c.body === b.value && !isSold(c)).length])), [cars]);

  // Keep the address bar in step with the filters, so a search can be shared or bookmarked.
  useEffect(() => {
    const p = new URLSearchParams();
    if (f.body) p.set("body", f.body);
    if (f.q.trim()) p.set("q", f.q.trim());
    if (f.make) p.set("make", f.make);
    if (f.max) p.set("max", f.max);
    if (f.km) p.set("km", f.km);
    if (!f.sold) p.set("sold", "0");
    const qs = p.toString();
    window.history.replaceState(window.history.state, "", location.pathname + (qs ? "?" + qs : "") + location.hash);
  }, [f]);

  // Old links to the pop-up window (/cars#car-MJ1044) now go to the car's own page.
  useEffect(() => {
    const id = (location.hash.match(/^#car-(.+)$/) || [])[1];
    const car = id && cars.find(c => c.id === decodeURIComponent(id));
    if (car) location.replace(carUrl(car));
  }, [cars]);

  const matches = cars.filter(c =>
    (!f.body || c.body === f.body) && (!f.make || c.make === f.make) &&
    (!f.max || c.price <= +f.max) && (!f.km || c.km <= +f.km) && matchesText(c, f.q));
  const inStock = matches.filter(c => !isSold(c)).sort(SORTS[sort].fn);
  const sold = f.sold ? matches.filter(c => isSold(c)).sort((a, b) => String(b.soldAt || "").localeCompare(String(a.soldAt || ""))) : [];
  const active = [f.body, f.q.trim(), f.make, f.max, f.km].filter(Boolean).length;
  const savedCars = cars.filter(c => saved.includes(c.id));

  return (
    <>
      <div className="filters">
        <div className="field">
          <label htmlFor="q">Search</label>
          <input id="q" type="search" placeholder="Make, model or stock number" value={f.q} onChange={e => set({ q: e.target.value })} />
        </div>
        <div className="field">
          <label htmlFor="fMake">Make</label>
          <select id="fMake" value={f.make} onChange={e => set({ make: e.target.value })}>
            <option value="">All makes</option>
            {makes.map(m => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="fPrice">Max price</label>
          <select id="fPrice" value={f.max} onChange={e => set({ max: e.target.value })}>
            <option value="">Any price</option>
            {PRICE_OPTIONS.map(p => <option key={p} value={p}>Under ${p.toLocaleString("en-NZ")}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="fKm">Max kms</label>
          <select id="fKm" value={f.km} onChange={e => set({ km: e.target.value })}>
            <option value="">Any kms</option>
            {KM_OPTIONS.map(k => <option key={k} value={k}>Under {k.toLocaleString("en-NZ")} km</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="fSort">Sort</label>
          <select id="fSort" value={sort} onChange={e => setSort(e.target.value)}>
            {Object.entries(SORTS).map(([k, s]) => <option key={k} value={k}>{s.label}</option>)}
          </select>
        </div>
      </div>

      <div className="chips" role="group" aria-label="Body style">
        <button type="button" className="chip" aria-pressed={!f.body} onClick={() => set({ body: "" })}>All styles</button>
        {BODY_TYPES.filter(b => counts[b.value] || b.value === f.body).map(b => (
          <button key={b.value} type="button" className="chip" aria-pressed={f.body === b.value} onClick={() => set({ body: b.value })}>
            {b.label} <span className="chip-n">{counts[b.value]}</span>
          </button>
        ))}
      </div>

      <div className="result-line">
        <span aria-live="polite"><strong>{inStock.length} in stock</strong>{sold.length ? `, ${sold.length} sold` : ""}{active ? `. ${active} filter${active > 1 ? "s" : ""} on` : ""}</span>
        <label className="check-inline"><input type="checkbox" checked={f.sold} onChange={e => set({ sold: e.target.checked })} /> Show sold cars</label>
        {active > 0 && <button type="button" className="linkbtn" onClick={() => setF(EMPTY)}>Clear filters</button>}
        <button type="button" className="saved-btn" style={{ marginLeft: "auto" }} onClick={() => dialog.current?.showModal()}>
          <Heart weight={saved.length ? "fill" : "bold"} aria-hidden />Saved <span className="n">{savedCars.length}</span>
        </button>
      </div>

      <div className="grid">
        {inStock.length ? inStock.map((c, i) => <CarCard key={c.id} car={c} heart priority={i < 3} />) : (
          <div className="empty" style={{ gridColumn: "1/-1" }}>
            <strong>Nothing in stock matches that yet.</strong>
            New cars arrive every week. Widen your budget or kms, or tell us what you’re after and we’ll look out for it.
            <div className="cta">
              {active > 0 && <button type="button" className="btn ghost" onClick={() => setF(EMPTY)}>Clear filters</button>}
              <Link className="btn" href="/contact?topic=Buying%20a%20car#message">Ask us to find one</Link>
            </div>
          </div>
        )}
        {sold.length > 0 && <h2 className="grid-divider">Recently sold</h2>}
        {sold.map(c => <CarCard key={c.id} car={c} heart />)}
      </div>

      <dialog ref={dialog} aria-labelledby="savedTitle" onClick={e => { if (e.target === dialog.current) dialog.current?.close(); }}>
        <div className="dlg-head">
          <h2 id="savedTitle">Saved cars</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={() => dialog.current?.close()}><X weight="bold" aria-hidden /></button>
        </div>
        <div className="dlg-body">
          {savedCars.length ? (
            <div className="saved-list">
              {savedCars.map(c => (
                <Link key={c.id} className="saved-item" href={carUrl(c)} onClick={() => dialog.current?.close()}>
                  <span>{carName(c)}<small>{kms(c.km)}, stock #{c.id}</small></span>
                  <strong>{isSold(c) ? "Sold" : fmt(c.price)}</strong>
                </Link>
              ))}
            </div>
          ) : <p style={{ color: "var(--muted)", margin: 0 }}>Tap the heart on any car to keep it here for later. Saved cars stay on this device only.</p>}
        </div>
      </dialog>
    </>
  );
}
