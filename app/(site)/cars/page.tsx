import type { Metadata } from "next";
import StockBrowser, { type StockFilters } from "@/components/StockBrowser";
import { BODY_TYPES, KM_OPTIONS, PRICE_OPTIONS } from "@/lib/cars";
import { publicCars } from "@/lib/store";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Our stock",
  description: "Browse used cars for sale at MJ's Auto Hub, Avondale, Auckland. Filter by body style, price and kms.",
  alternates: { canonical: "/cars" },
};

type Search = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";

// Filters passed in the address, e.g. from the home page: /cars?body=SUV&max=20000
function filtersFrom(p: Search, makes: string[]): StockFilters {
  const body = one(p.body) === "Truck" ? "Ute" : one(p.body);
  return {
    q: one(p.q).slice(0, 80),
    make: makes.includes(one(p.make)) ? one(p.make) : "",
    max: PRICE_OPTIONS.map(String).includes(one(p.max)) ? one(p.max) : "",
    km: KM_OPTIONS.map(String).includes(one(p.km)) ? one(p.km) : "",
    body: BODY_TYPES.some(b => b.value === body) ? body : "",
    sold: one(p.sold) !== "0",
  };
}

export default async function StockPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  let cars: Awaited<ReturnType<typeof publicCars>> | null = null;
  try { cars = await publicCars(); } catch (err) { console.error(err); }

  return (
    <section className="sec stock-head">
      <div className="wrap">
        <div className="sec-head">
          <h1 className="page-h">Our stock</h1>
          <span className="fine">All prices in NZD</span>
        </div>
        {cars ? (
          <StockBrowser cars={cars} initial={filtersFrom(params, [...new Set(cars.map(c => c.make))])} />
        ) : (
          <div className="empty">We couldn’t load our cars just now. Refresh the page, or call {SITE.phone}.</div>
        )}
      </div>
    </section>
  );
}
