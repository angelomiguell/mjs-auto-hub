"use client";
import { useEffect, useId, useState } from "react";
import { fmt, monthly, weekly } from "@/lib/cars";

// Payment calculator. A car page starts it at that car's price; /finance?price=16990 does the same.
export default function FinanceCalc({ startPrice = 0 }: { startPrice?: number }) {
  const id = useId();
  const [price, setPrice] = useState(startPrice > 0 ? startPrice : 18990);
  const [maxPrice, setMaxPrice] = useState(Math.max(60000, Math.ceil(startPrice / 1000) * 1000));
  const [down, setDown] = useState(3000);
  const [apr, setApr] = useState("12.9");
  const [term, setTerm] = useState(60);

  useEffect(() => {
    if (startPrice > 0) return;
    const p = Number(new URLSearchParams(window.location.search).get("price"));
    if (p > 0 && p < 10_000_000) {
      setMaxPrice(m => Math.max(m, Math.ceil(p / 1000) * 1000));
      setPrice(p);
    }
  }, [startPrice]);

  const d = Math.min(down, price);
  const rate = Math.max(Number(apr) || 0, 0);
  const m = monthly(price, d, rate, term);
  // A car's own price is kept exact ($38,990 stays $38,990) by stepping in $10s
  const step = price % 100 ? 10 : 100;

  return (
    <form className="calc" aria-label="Payment calculator" onSubmit={e => e.preventDefault()}>
      <div className="field">
        <label htmlFor={id + "p"}>Vehicle price <span className="range-val">{fmt(price)}</span></label>
        <input id={id + "p"} type="range" min={5000} max={maxPrice} step={step} value={price} onChange={e => setPrice(+e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor={id + "d"}>Deposit and trade-in <span className="range-val">{fmt(d)}</span></label>
        <input id={id + "d"} type="range" min={0} max={25000} step={250} value={down} onChange={e => setDown(+e.target.value)} />
      </div>
      <div className="row">
        <div className="field">
          <label htmlFor={id + "r"}>Interest rate %</label>
          <input id={id + "r"} type="number" inputMode="decimal" min={0} max={30} step={0.1} value={apr} onChange={e => setApr(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor={id + "t"}>Term</label>
          <select id={id + "t"} value={term} onChange={e => setTerm(+e.target.value)}>
            {[36, 48, 60, 72].map(t => <option key={t} value={t}>{t} months</option>)}
          </select>
        </div>
      </div>
      <div className="out" aria-live="polite">
        <small>Estimated weekly<br />{fmt(m)} per month</small>
        <strong>{fmt(weekly(m))}<small>/wk</small></strong>
      </div>
      <p className="fine" style={{ margin: 0 }}>Financing {fmt(price - d)} over {term} months. Total interest about {fmt(m * term - (price - d))}.</p>
    </form>
  );
}
