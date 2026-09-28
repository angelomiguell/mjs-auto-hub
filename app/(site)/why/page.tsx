import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "@phosphor-icons/react/ssr";

export const metadata: Metadata = {
  title: "Why MJ’s",
  description: "Why buy from MJ's Auto Hub: every car inspected, PPSR checked, with current WOF and rego, and no surprise add-ons.",
};

const PROMISES = [
  ["Inspected before it’s listed", "A 150-point check covering brakes, tyres, fluids, electrics and underbody, plus a current WOF. Anything that fails gets fixed or the car doesn’t go on the lot."],
  ["PPSR and odometer checked", "Every car is checked for money owing, stolen status and odometer history before it’s listed. Ask for the report on any car and we’ll hand it over."],
  ["Price on the windscreen is the price", "No surprise add-ons when you sign. You’re also covered by the Consumer Guarantees Act on every car we sell."],
];

export default function WhyPage() {
  return (
    <>
      <header className="page-hero">
        <div className="wrap">
          <h1 className="page-h">Straight answers, cars we’d drive ourselves</h1>
          <p className="lede">We’re a used-car dealer in Avondale, Auckland. Every car is checked before it’s listed, the price you see is the price you pay, and you can always get a straight answer from a real person.</p>
        </div>
      </header>

      <section className="sec tight">
        <div className="wrap">
          <ul className="promise">
            {PROMISES.map(([h, p]) => <li key={h}><h2>{h}</h2><p>{p}</p></li>)}
          </ul>
        </div>
      </section>

      <section className="sec band">
        <div className="wrap two">
          <h2>What you get with every car</h2>
          <ul className="ticks">
            {[
              ["150-point inspection", "Checked and fixed before it goes on the lot."],
              ["PPSR report", "No money owing, not stolen, odometer checked."],
              ["Current WOF and rego", "Ready to drive away."],
              ["Consumer Guarantees Act cover", "Your rights as a buyer, on every car we sell."],
            ].map(([t, d]) => <li key={t}><Check weight="bold" aria-hidden /><strong>{t}</strong><span>{d}</span></li>)}
            <li><Check weight="bold" aria-hidden /><strong>Finance help</strong><span>We’ll help you apply with NZ lenders. <Link href="/finance">See finance</Link>.</span></li>
          </ul>
        </div>
      </section>

      <section className="sec">
        <div className="wrap cta-band">
          <div>
            <h2>Found one you like?</h2>
            <p className="lede">Come and see it. Viewings are by appointment, so the car is ready when you arrive.</p>
          </div>
          <div className="cta">
            <Link className="btn" href="/contact#book">Book a test drive</Link>
            <Link className="btn ghost" href="/cars">Browse our stock</Link>
          </div>
        </div>
      </section>
    </>
  );
}
