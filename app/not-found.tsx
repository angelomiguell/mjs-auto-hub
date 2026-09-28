import type { Metadata } from "next";
import Link from "next/link";
import SiteChrome from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page doesn't exist. Browse the used cars in stock at MJ's Auto Hub, Avondale, Auckland.",
};

export default function NotFound() {
  return (
    <SiteChrome>
      <div className="wrap nf">
        <p className="nf-code">Error 404</p>
        <h1 className="page-h">We can’t find that page</h1>
        <p className="lede">The link may be old, or the page may have moved. If you were looking at a car, it may have sold. Try one of these instead:</p>
        <div className="cta" style={{ marginTop: 24 }}>
          <Link className="btn" href="/cars">Browse our stock</Link>
          <Link className="btn ghost" href="/">Go to the home page</Link>
          <Link className="btn ghost" href="/contact">Contact us</Link>
        </div>
        <form className="nf-search" action="/cars" method="get" role="search" aria-label="Search our stock">
          <div className="field">
            <label htmlFor="nfQ">Search our stock</label>
            <input id="nfQ" name="q" type="search" placeholder="Try Hilux, hybrid or Aqua" />
          </div>
          <button className="btn" type="submit">Search</button>
        </form>
      </div>
    </SiteChrome>
  );
}
