import Link from "next/link";
import { Check } from "@phosphor-icons/react/ssr";
import CarArt from "@/components/CarArt";
import CarCard from "@/components/CarCard";
import Faq from "@/components/Faq";
import HeroSearch from "@/components/HeroSearch";
import LegacyLinks from "@/components/LegacyLinks";
import { BODY_TYPES, byNewest, fmt, isSold, monthly, weekly } from "@/lib/cars";
import { publicCars } from "@/lib/store";
import { SITE } from "@/lib/site";

// Rebuilt at most every 5 minutes, and straight away when a car is changed in the admin area.
export const revalidate = 300;

const dealer = {
  "@context": "https://schema.org",
  "@type": "AutoDealer",
  name: "MJ's Auto Hub",
  description: "Quality used cars in Avondale, Auckland. Inspected, PPSR checked, with current WOF and rego.",
  telephone: SITE.phoneIntl,
  email: SITE.email,
  address: { "@type": "PostalAddress", streetAddress: "2 Charann Place", addressLocality: "Avondale", addressRegion: "Auckland", addressCountry: "NZ" },
  openingHours: "Mo-Su 09:00-17:00",
  priceRange: "$$",
  sameAs: [SITE.facebook],
};

const FINANCE_POINTS = [
  ["First-time buyers welcome", "No credit history yet? We’ll still help you apply."],
  ["Rebuilding your credit", "We work with lenders who look at where you are now."],
  ["Trade-ins count", "Your current car goes toward your deposit."],
  ["Weekly or fortnightly payments", "Match repayments to when you get paid."],
];

export default async function Home() {
  let cars: Awaited<ReturnType<typeof publicCars>> = [];
  let failed = false;
  try { cars = (await publicCars()).filter(c => !isSold(c)); } catch (err) { console.error(err); failed = true; }

  const picked = cars.filter(c => c.featured);
  const featured = (picked.length ? picked : [...cars].sort(byNewest)).slice(0, 6);
  const cheapest = cars.length ? Math.min(...cars.map(c => c.price)) : 0;
  const tiles = BODY_TYPES.filter(b => b.value !== "Coupe" || cars.some(c => c.body === "Coupe"));

  return (
    <>
      <LegacyLinks />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dealer).replace(/</g, "\\u003c") }} />

      <header className="hero">
        <div className="wrap">
          <svg className="roof" viewBox="0 0 1220 130" aria-hidden="true">
            <path d="M4 124 C 180 110, 420 18, 650 8 C 860 0, 1020 60, 1210 94" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" />
            <path className="tail" d="M1070 72 C 1120 80, 1170 88, 1210 94" fill="none" stroke="#d3302f" strokeWidth="6" strokeLinecap="round" />
          </svg>
          <h1><b>MJ’S</b> <span className="hub">AUTO HUB</span><span className="tagline">Quality used cars</span></h1>
          <div className="hero-row">
            <p>Used cars in Avondale, Auckland. Every one is inspected, PPSR checked, and sold with a current WOF and rego.</p>
            <div className="cta hero-cta">
              <Link className="btn" href="/cars">Browse our stock</Link>
              <Link className="btn ghost" href="/contact#book">Book a test drive</Link>
            </div>
          </div>
          <HeroSearch cars={cars} />
        </div>
      </header>

      <section className="sec" aria-labelledby="svTitle">
        <div className="wrap">
          <h2 className="center-h" id="svTitle">Search our vehicles</h2>
          <div className="body-tiles">
            {tiles.map(b => {
              const n = cars.filter(c => c.body === b.value).length;
              return (
                <Link key={b.value} className="body-tile" href={`/cars?body=${encodeURIComponent(b.value)}`}>
                  <CarArt body={b.value} color="var(--tile-car)" uid={`tile-${b.value.replace(/\s/g, "")}`} />
                  <strong>{b.label}</strong>
                  <small>{n ? `${n} in stock` : "Ask us"}</small>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="sec band" aria-labelledby="featTitle">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="featTitle">Highlighted cars</h2>
            <Link className="btn ghost" href="/cars">Browse our stock</Link>
          </div>
          {featured.length ? (
            <div className="grid">{featured.map((c, i) => <CarCard key={c.id} car={c} priority={i < 3} />)}</div>
          ) : (
            <div className="empty">
              {failed
                ? <>We couldn’t load our cars just now. <Link href="/cars">Try the stock page</Link> or call {SITE.phone}.</>
                : <>New stock is on its way. Call {SITE.phone} or <Link href="/contact?topic=Buying%20a%20car#message">tell us what you’re after</Link>.</>}
            </div>
          )}
        </div>
      </section>

      <section className="sec" aria-labelledby="finTitle">
        <div className="wrap fin-teaser">
          <div>
            <h2 id="finTitle">
              {cheapest ? <>Drive away from <span>{fmt(weekly(monthly(cheapest)))}</span> a week</> : "Finance that fits your week"}
            </h2>
            <p className="lede">We work with NZ finance companies to find a rate that fits your budget, including first-time buyers and people rebuilding their credit.</p>
            <div className="cta" style={{ marginTop: 24 }}>
              <Link className="btn" href="/finance">Work out your payment</Link>
              <Link className="btn ghost" href="/contact?topic=Finance#message">Ask about finance</Link>
            </div>
            {cheapest > 0 && <p className="fine" style={{ marginTop: 16 }}>Based on our lowest-priced car with a 10% deposit over 60 months at 12.9%. Estimate only; subject to lender approval.</p>}
          </div>
          <ul className="ticks">
            {FINANCE_POINTS.map(([t, d]) => <li key={t}><Check weight="bold" aria-hidden /><strong>{t}</strong><span>{d}</span></li>)}
          </ul>
        </div>
      </section>

      <section className="sec band" id="faq" aria-labelledby="faqTitle">
        <div className="wrap faq-wrap">
          <div>
            <h2 id="faqTitle">Before you visit</h2>
            <p className="lede">Can’t see your question here? Call or text {SITE.phone}, or <Link href="/contact#message">send us a message</Link>.</p>
          </div>
          <Faq schema />
        </div>
      </section>
    </>
  );
}
