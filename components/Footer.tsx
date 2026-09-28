import Link from "next/link";
import { ArrowSquareOut, Clock, FacebookLogo, MapPin, Phone } from "@phosphor-icons/react/ssr";
import HoursTable from "./HoursTable";
import { HOURS, SITE } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="site-foot">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <h2 className="foot-h"><span className="ic"><Phone weight="fill" aria-hidden /></span>Contact</h2>
            <p className="foot-name">MJ’s Auto Hub</p>
            <p className="foot-line"><a href={SITE.tel}>{SITE.phone}</a></p>
            <p className="foot-line"><a href={`mailto:${SITE.email}`}>{SITE.email}</a></p>
            <div className="socials">
              <a href={SITE.facebook} target="_blank" rel="noopener" aria-label="MJ’s Auto Hub on Facebook"><FacebookLogo weight="fill" aria-hidden /></a>
            </div>
          </div>
          <div>
            <h2 className="foot-h"><span className="ic"><Clock weight="bold" aria-hidden /></span>Hours</h2>
            <HoursTable hours={HOURS} />
          </div>
          <div className="foot-loc">
            <h2 className="foot-h"><span className="ic"><MapPin weight="fill" aria-hidden /></span>Location</h2>
            <p className="foot-line" style={{ marginBottom: 18 }}>{SITE.address}</p>
            <div className="map">
              <iframe src={SITE.mapsEmbed} title={`Map of ${SITE.address}`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
              <a className="open" href={SITE.maps} target="_blank" rel="noopener">Open in Google Maps <ArrowSquareOut weight="bold" aria-hidden /></a>
            </div>
          </div>
        </div>
        <nav className="foot-nav" aria-label="Footer">
          <Link href="/cars">Our stock</Link>
          <Link href="/finance">Finance</Link>
          <Link href="/why">Why MJ’s</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/contact#book">Book a test drive</Link>
          <Link href="/privacy">Privacy policy</Link>
          <Link href="/terms">Terms and conditions</Link>
        </nav>
        <div className="foot-base">
          <span><b>MJ’S</b> <span className="red">AUTO HUB</span>, quality used cars</span>
          <span>© {new Date().getFullYear()} MJ’s Auto Hub, Avondale, Auckland</span>
        </div>
      </div>
    </footer>
  );
}
