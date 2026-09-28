import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms and conditions",
  description: "The terms for using the MJ's Auto Hub website: car listings, prices, finance estimates, test drives and your rights as a buyer.",
};

export default function TermsPage() {
  return (
    <div className="wrap legal">
  <h1 className="page-h">Using this website</h1>
  <p className="legal-updated">Last updated 28 September 2026</p>

  <p>These terms apply to your use of the MJ’s Auto Hub website. By using the site you agree to them. They don’t replace the agreement you sign when you buy a car from us.</p>

  <h2>Car listings</h2>
  <ul>
    <li>We take care to describe every car accurately, but listings can contain mistakes. Please check the details that matter to you, such as kms, specifications, features and condition, with us and in person before you buy.</li>
    <li>Photos are of the car for sale but may not show every mark or blemish. Where a listing has no photos yet, the drawing is only an illustration of the body style, not the actual car.</li>
    <li>Prices are in New Zealand dollars and can change without notice.</li>
    <li>Cars are subject to prior sale. A car can sell before the website is updated.</li>
    <li>Cars marked Sold are shown for reference only and are not for sale.</li>
  </ul>

  <h2>Finance estimates</h2>
  <p>The payment calculator and weekly figures on this website are estimates only. They are not a finance offer or approval. Any finance is subject to the lender’s criteria and approval, and your actual rate, fees and repayments may differ. Lender establishment and PPSR fees are not included in our estimates.</p>

  <h2>Test drives and enquiries</h2>
  <ul>
    <li>A test-drive request isn’t confirmed until we contact you. We’ll call or text to arrange a time.</li>
    <li>We may ask to see your driver licence before a test drive.</li>
    <li>Sending an enquiry doesn’t reserve a car or commit you to buying it.</li>
  </ul>

  <h2>Your rights as a buyer</h2>
  <p>Nothing on this website limits your rights under New Zealand law, including the Consumer Guarantees Act 1993, the Fair Trading Act 1986 and the Motor Vehicle Sales Act 2003.</p>

  <h2>Using our content</h2>
  <p>The text, photos and design on this website belong to MJ’s Auto Hub. Please don’t copy them for commercial use without our permission. Sharing links to our cars is welcome.</p>

  <h2>Other websites</h2>
  <p>We link to other websites such as Facebook and Google Maps. We aren’t responsible for their content or how they handle your information.</p>

  <h2>Privacy</h2>
  <p>Our <Link href="/privacy">privacy policy</Link> explains how we handle the information you send us.</p>

  <h2>New Zealand law</h2>
  <p>These terms are governed by New Zealand law.</p>

  <h2>Contact us</h2>
  <p>MJ’s Auto Hub, 2 Charann Place, Avondale, Auckland<br />Phone or text: <a href="tel:0225294271">022 529 4271</a><br />Email: <a href="mailto:mjsautonz@gmail.com">mjsautonz@gmail.com</a></p>
</div>
  );
}
