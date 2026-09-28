"use client";
import { useState } from "react";
import { MagnifyingGlass } from "@phosphor-icons/react/ssr";
import { BODY_TYPES, PRICE_OPTIONS, matchesText, type Car } from "@/lib/cars";

// Home page search. The button shows how many cars in stock match, before you press it.
export default function HeroSearch({ cars }: { cars: Car[] }) {
  const [q, setQ] = useState("");
  const [body, setBody] = useState("");
  const [max, setMax] = useState("");
  const n = cars.filter(c => (!body || c.body === body) && (!max || c.price <= +max) && matchesText(c, q)).length;
  return (
    <form className="hero-search" role="search" aria-label="Find a car" action="/cars" method="get">
      <div className="field">
        <label htmlFor="hsQ">What are you looking for?</label>
        <input id="hsQ" name="q" type="search" placeholder="Try Hilux, hybrid or Aqua" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="hsBody">Body style</label>
        <select id="hsBody" name="body" value={body} onChange={e => setBody(e.target.value)}>
          <option value="">Any style</option>
          {BODY_TYPES.map(b => <option key={b.value} value={b.value}>{b.label}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="hsPrice">Budget</label>
        <select id="hsPrice" name="max" value={max} onChange={e => setMax(e.target.value)}>
          <option value="">Any budget</option>
          {PRICE_OPTIONS.map(p => <option key={p} value={p}>Under ${p.toLocaleString("en-NZ")}</option>)}
        </select>
      </div>
      <button className="btn" type="submit">
        <MagnifyingGlass weight="bold" aria-hidden />
        <span className="num">{n === 0 ? "Search stock" : `Show ${n} car${n === 1 ? "" : "s"}`}</span>
      </button>
    </form>
  );
}
