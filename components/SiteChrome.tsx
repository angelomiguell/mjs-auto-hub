import { Analytics } from "@vercel/analytics/next";
import Nav from "./Nav";
import Footer from "./Footer";
import MobileBar from "./MobileBar";

// Header, footer and phone quick-action bar around every public page.
export default function SiteChrome({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <Nav />
      <main id="main">{children}</main>
      <MobileBar />
      <Footer />
      <Analytics />
    </>
  );
}
