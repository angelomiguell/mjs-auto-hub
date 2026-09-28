import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Car not available",
  description: "This car has sold or is no longer listed. See what's in stock now at MJ's Auto Hub, Avondale, Auckland.",
};

export default function CarNotFound() {
  return (
    <div className="wrap nf">
      <h1 className="page-h">This car has sold or is no longer listed</h1>
      <p className="lede">New cars arrive every week. Have a look at what’s in stock now, or tell us what you’re after.</p>
      <div className="cta" style={{ marginTop: 24 }}>
        <Link className="btn" href="/cars">Browse our stock</Link>
        <Link className="btn ghost" href="/contact?topic=Buying%20a%20car#message">Ask us to find one</Link>
      </div>
    </div>
  );
}
