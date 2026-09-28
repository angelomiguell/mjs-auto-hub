import type { Metadata } from "next";
import { Envelope, FacebookLogo, MapPin } from "@phosphor-icons/react/ssr";
import CopyPhone from "@/components/CopyPhone";
import Faq from "@/components/Faq";
import OpenStatus from "@/components/OpenStatus";
import { LeadForm, MessageForm, type CarOption } from "@/components/ContactForms";
import { byNewest, fmt, isSold } from "@/lib/cars";
import { publicCars } from "@/lib/store";
import { HOURS, SITE } from "@/lib/site";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact MJ's Auto Hub in Avondale, Auckland. Call or text 022 529 4271, message us on Facebook, or send us a question about any car.",
};

export default async function ContactPage() {
  let options: CarOption[] = [];
  try {
    // Sold cars can't be booked
    options = (await publicCars()).filter(c => !isSold(c)).sort(byNewest).map(c => ({
      id: c.id, name: `${c.year} ${c.make} ${c.model}`, label: `${c.year} ${c.make} ${c.model}, ${fmt(c.price)}`,
    }));
  } catch (err) { console.error(err); }

  return (
    <>
      <header className="page-hero">
        <div className="wrap">
          <h1 className="page-h">Talk to a real person at <b>MJ’S</b> <span>AUTO HUB</span></h1>
          <p className="lede">Questions about a car, finance or your trade-in? Call or text for the quickest answer, message us on Facebook, or send the form below and we’ll get back to you.</p>
          <OpenStatus hours={HOURS} />
        </div>
      </header>

      <section className="sec tight">
        <div className="wrap reach">
          <div className="reach-call">
            <h2>Call or text</h2>
            <a className="phone-xl" href={SITE.tel}>{SITE.phone}</a>
            <p>The fastest way to reach us. Quote the stock number if you’re asking about a car.</p>
            <div className="cta">
              <a className="btn" href={SITE.tel}>Call now</a>
              <a className="btn ghost" href={SITE.sms}>Text us</a>
              <CopyPhone />
            </div>
          </div>
          <ul className="reach-list">
            <li>
              <FacebookLogo weight="fill" aria-hidden />
              <div><h3>Facebook</h3><p>Message us, see our newest arrivals, and follow along for new stock.</p></div>
              <a className="btn ghost small" href={SITE.facebook} target="_blank" rel="noopener">Message us</a>
            </li>
            <li>
              <MapPin weight="fill" aria-hidden />
              <div><h3>Visit the yard</h3><p>{SITE.address}. Viewings by appointment, so the car is ready when you arrive. <OpenStatus hours={HOURS} todayOnly /></p></div>
              <a className="btn ghost small" href={SITE.maps} target="_blank" rel="noopener">Directions</a>
            </li>
            <li>
              <Envelope weight="fill" aria-hidden />
              <div><h3>Email</h3><p>{SITE.email}</p></div>
              <a className="btn ghost small" href={`mailto:${SITE.email}`}>Email us</a>
            </li>
          </ul>
        </div>
      </section>

      <section className="sec band" id="book">
        <div className="wrap two">
          <div>
            <h2>Book a test drive</h2>
            <p className="lede">Tell us which car and when suits you. We’ll call to confirm and have the car ready when you arrive.</p>
            <dl className="visit-dl">
              <dt>Location</dt><dd>{SITE.address}</dd>
              <dt>Phone</dt><dd><a href={SITE.tel}>{SITE.phone}</a></dd>
              <dt>Viewings</dt><dd>By appointment. Call, text or book here.</dd>
            </dl>
          </div>
          <LeadForm cars={options} />
        </div>
      </section>

      <section className="sec" id="message">
        <div className="wrap two">
          <div>
            <h2>Ask us anything</h2>
            <p className="lede">We read every message and reply by your choice of call, text or email.</p>
            <h3 className="faq-title">Common questions</h3>
            <Faq onContact />
          </div>
          <MessageForm cars={options} />
        </div>
      </section>
    </>
  );
}
