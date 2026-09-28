import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Calculator, ChatText, Check, Phone, SteeringWheel } from "@phosphor-icons/react/ssr";
import CarCard from "@/components/CarCard";
import CarForms from "@/components/CarForms";
import CarGallery from "@/components/CarGallery";
import CarTools from "@/components/CarTools";
import FinanceCalc from "@/components/FinanceCalc";
import MobileBar from "@/components/MobileBar";
import Ratings from "@/components/Ratings";
import ViewCounter from "@/components/ViewCounter";
import { bodyLabel, carName, carUrl, fmt, isSold, kms, monthly, photoAlt, photosOf, weekly, type Car } from "@/lib/cars";
import { publicCars } from "@/lib/store";
import { SITE, siteUrl } from "@/lib/site";

export const revalidate = 300;

// Each car page is built the first time it's visited, then cached like the other pages.
export async function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

// /car/MJ1044-2018-toyota-hilux-sr5: the words after the stock number are optional.
async function findCar(slug: string) {
  const id = decodeURIComponent(slug).match(/^([A-Za-z0-9]+)(?:-[A-Za-z0-9-]*)?$/)?.[1];
  if (!id) return { car: undefined, cars: [] as Car[] };
  const cars = await publicCars();
  return { car: cars.find(c => c.id === id), cars };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { car } = await findCar(slug);
  if (!car) return { title: "Car not available", robots: { index: false } };
  const name = carName(car);
  const price = fmt(car.price);
  const sold = isSold(car);
  const title = sold ? `Sold: ${name}` : `${name} · ${price}`;
  const description = sold
    ? `This ${name} has sold. See the cars in stock now at MJ's Auto Hub, Avondale, Auckland.`
    : [`${name} for ${price}`, kms(car.km), car.engine, car.trans, car.origin].filter(Boolean).join(", ") + ". Inspected, PPSR checked, current WOF and rego. MJ's Auto Hub, Avondale, Auckland.";
  const photo = photosOf(car)[0];
  return {
    title,
    description,
    alternates: { canonical: carUrl(car) },
    openGraph: { title: `${title} · MJ's Auto Hub`, description, url: carUrl(car), images: photo ? [{ url: photo, alt: photoAlt(car) }] : undefined },
  };
}

export default async function CarPage({ params }: Props) {
  const { slug } = await params;
  const { car, cars } = await findCar(slug);
  if (!car) notFound();
  // Keep the address tidy if someone arrived with an old or shortened link
  if (`/car/${slug}` !== carUrl(car)) permanentRedirect(carUrl(car));

  const name = carName(car);
  const sold = isSold(car);
  const pics = photosOf(car);
  const photo = pics[0] ? (pics[0].startsWith("http") ? pics[0] : siteUrl() + pics[0]) : undefined;
  const specs = ([
    ["Engine", car.engine], ["Body", bodyLabel(car.body)], ["Odometer", kms(car.km)], ["Colour", car.colorName],
    ["Transmission", car.trans], ["Drivetrain", car.drive], ["Fuel economy", car.econ], ["Origin", car.origin], ["Previous owners", car.owners], ["Plate", car.plate],
  ] as [string, string | number | undefined][]).filter(([, v]) => v !== "" && v != null);
  // Similar cars still for sale: same body style first, then closest in price
  const similar = cars.filter(c => c.id !== car.id && !isSold(c))
    .sort((a, b) => Number(a.body !== car.body) - Number(b.body !== car.body) || Math.abs(a.price - car.price) - Math.abs(b.price - car.price))
    .slice(0, 3);
  const ld = {
    "@context": "https://schema.org", "@type": "Car", name, brand: car.make, model: car.model,
    vehicleModelDate: String(car.year), bodyType: car.body, color: car.colorName || undefined,
    mileageFromOdometer: { "@type": "QuantitativeValue", value: car.km, unitCode: "KMT" },
    image: photo, description: car.note || undefined,
    offers: {
      "@type": "Offer", price: car.price, priceCurrency: "NZD", url: siteUrl() + carUrl(car),
      availability: sold ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      seller: { "@type": "AutoDealer", name: "MJ's Auto Hub", telephone: SITE.phoneIntl },
    },
  };

  return (
    <div className={"wrap car-page" + (sold ? " car-sold" : "")}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <ViewCounter id={car.id} />
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/cars">Our stock</Link><span aria-hidden="true">/</span><span aria-current="page">{name}</span>
      </nav>

      <header className="cp-head">
        <div>
          <h1>{name}</h1>
          <div className="cp-meta">
            <span>{car.year}</span>
            <span>{bodyLabel(car.body)}</span>
            {car.origin && <span>{car.origin}</span>}
            {!sold && car.tag && car.tag !== car.origin && <span className="hot">{car.tag}</span>}
          </div>
        </div>
        <div className="cp-price">
          {!sold && <a className="cp-calc-link" href="#finance"><Calculator weight="duotone" aria-hidden /><span>Calculate<br />finance</span></a>}
          <div className="cp-price-num">
            <strong>{sold ? "Sold" : fmt(car.price)}</strong>
            <small>{sold ? "No longer available" : `or about ${fmt(weekly(monthly(car.price)))}/wk`}</small>
          </div>
        </div>
      </header>

      {sold && (
        <div className="sold-banner" role="status">
          <div>
            <strong>This car has sold.</strong>
            <span>It’s shown here for reference only. Have a look at what’s in stock now, or tell us what you’re after and we’ll look out for one.</span>
          </div>
          <div className="cta">
            <Link className="btn" href="/cars">See cars in stock</Link>
            <a className="btn ghost" href="#ask">Find me one like it</a>
          </div>
        </div>
      )}

      <CarTools id={car.id} url={carUrl(car)} title={`${name} · ${fmt(car.price)} at MJ’s Auto Hub`} />

      <div className="cp-grid">
        <div className="cp-main">
          <CarGallery photos={pics} title={name} altBase={photoAlt(car)} body={car.body} color={car.color} carId={car.id} />
          <section className="cp-desc" aria-labelledby="descTitle">
            <h2 id="descTitle">About this car</h2>
            <p className="cp-note">{car.note || "Ask us about this car’s history, service records and extras."}</p>
            <ul className="ticks">
              {[
                ["150-point inspection", "Checked and fixed before it went on the lot."],
                ["PPSR checked", "No money owing, not stolen, odometer history checked."],
                ["Current WOF and rego", "Ready to drive away."],
                ["Trade-ins welcome", "Your current car can go toward this one."],
              ].map(([t, d]) => <li key={t}><Check weight="bold" aria-hidden /><strong>{t}</strong><span>{d}</span></li>)}
            </ul>
          </section>
        </div>

        <aside className="cp-side" aria-label="Specifications and actions">
          <table className="spec-table">
            <tbody>{specs.map(([k, v]) => <tr key={k}><th scope="row">{k}</th><td>{v}</td></tr>)}</tbody>
          </table>
          {!sold && (
            <div className="cp-actions">
              <a className="action" href="#book"><SteeringWheel weight="duotone" aria-hidden /><span>Book a test drive</span></a>
              <a className="action" href="#ask"><ChatText weight="duotone" aria-hidden /><span>Ask a question</span></a>
              <a className="action" href="#finance"><Calculator weight="duotone" aria-hidden /><span>Calculate finance</span></a>
            </div>
          )}
          <a className="cp-call" href={SITE.tel}><Phone weight="fill" aria-hidden /><span>Call or text <strong>{SITE.phone}</strong></span></a>
        </aside>
      </div>

      <Ratings car={car} />

      {!sold && (
        <section className="cp-section band-box" id="finance" aria-labelledby="finTitle">
          <div className="two">
            <div>
              <h2 id="finTitle">What would this car cost each week?</h2>
              <p className="lede">We’ve started the calculator at this car’s price. Change the deposit, rate or term to see your weekly payment.</p>
              <p className="fine">Estimates only. Your actual rate depends on credit approval and lender criteria. Lender establishment and PPSR fees are not included.</p>
              <div className="cta" style={{ marginTop: 18 }}><a className="btn ghost" href="#ask" data-topic="Finance">Ask about finance</a></div>
            </div>
            <FinanceCalc startPrice={car.price} />
          </div>
        </section>
      )}

      <CarForms carId={car.id} carTitle={`${car.year} ${car.make} ${car.model}`} sold={sold} />

      {similar.length > 0 && (
        <section className="cp-section similar" aria-labelledby="simTitle">
          <div className="sec-head">
            <h2 id="simTitle">Similar cars</h2>
            <Link className="btn ghost" href="/cars">Browse our stock</Link>
          </div>
          <div className="grid">{similar.map(c => <CarCard key={c.id} car={c} />)}</div>
        </section>
      )}
      <MobileBar own bookHref={sold ? "/contact#book" : "#book"} />
    </div>
  );
}
