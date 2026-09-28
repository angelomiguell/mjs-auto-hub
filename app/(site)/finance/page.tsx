import type { Metadata } from "next";
import Link from "next/link";
import { Check } from "@phosphor-icons/react/ssr";
import FinanceCalc from "@/components/FinanceCalc";

export const metadata: Metadata = {
  title: "Finance",
  description: "Car finance at MJ's Auto Hub, Avondale, Auckland. Work out your weekly payment and apply with NZ lenders, including first-time buyers.",
};

const WHO = [
  ["First-time buyers", "No credit history yet? We’ll still help you apply."],
  ["Rebuilding your credit", "We work with lenders who look at where you are now."],
  ["Trade-ins", "Your current car goes toward your deposit."],
  ["Weekly or fortnightly payments", "Match repayments to when you get paid."],
];

export default function FinancePage() {
  return (
    <>
      <header className="page-hero">
        <div className="wrap">
          <h1 className="page-h">Car finance that fits your week</h1>
          <p className="lede">We work with NZ finance companies to find a rate that suits you, including first-time buyers and people rebuilding their credit. Trade-ins are welcome and count toward your deposit.</p>
          <div className="cta" style={{ marginTop: 26 }}>
            <Link className="btn" href="/contact?topic=Finance#message">Ask about finance</Link>
            <a className="btn ghost" href="#calculator">Work out your payment</a>
          </div>
        </div>
      </header>

      <section className="sec band" id="calculator">
        <div className="wrap two">
          <div>
            <h2>Know your weekly payment before you visit</h2>
            <p className="lede">Move the sliders to see roughly what you’d pay each week. Came from a car? We’ve started it at that car’s price.</p>
            <p className="fine" style={{ marginTop: 16 }}>Estimates only. Your actual rate depends on credit approval and lender criteria. Lender establishment and PPSR fees are not included.</p>
          </div>
          <FinanceCalc />
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <h2 style={{ marginBottom: 30 }}>From application to driving away</h2>
          <ol className="steps">
            <li><strong>Choose your car</strong><span>Browse <Link href="/cars">our stock</Link> or tell us what you’re after.</span></li>
            <li><strong>Apply with us</strong><span>We send your application to lenders that suit your situation.</span></li>
            <li><strong>Get your answer</strong><span>We’ll call you with the lender’s decision and your repayments.</span></li>
            <li><strong>Sign and drive away</strong><span>Sign the paperwork at the lot and take your car home.</span></li>
          </ol>
        </div>
      </section>

      <section className="sec band">
        <div className="wrap two">
          <div>
            <h2>Finance for more people</h2>
            <ul className="ticks" style={{ marginTop: 24 }}>
              {WHO.map(([t, d]) => <li key={t}><Check weight="bold" aria-hidden /><strong>{t}</strong><span>{d}</span></li>)}
            </ul>
          </div>
          <div>
            <h2>What lenders usually ask for</h2>
            <ul className="plain-list">
              <li>Your NZ driver licence</li>
              <li>Proof of income, like recent payslips or bank statements</li>
              <li>Proof of address, like a power bill</li>
              <li>Details of your trade-in, if you have one</li>
            </ul>
            <p className="fine">Each lender has its own requirements. We’ll tell you exactly what’s needed when you apply.</p>
          </div>
        </div>
      </section>
    </>
  );
}
