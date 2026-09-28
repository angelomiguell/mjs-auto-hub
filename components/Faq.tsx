import Link from "next/link";
import { Plus } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

type Item = { q: string; a: string; body: ReactNode };

// The same five questions on the home and contact pages. On the contact page the links point at its own forms.
function items(onContact: boolean): Item[] {
  return [
    {
      q: "Can I get finance?",
      a: "Yes. We work with NZ finance companies, including for first-time buyers and people rebuilding their credit. Try the payment calculator on our Finance page for a weekly estimate.",
      body: <>Yes. We work with NZ finance companies, including for first-time buyers and people rebuilding their credit. Try the <Link href="/finance#calculator">payment calculator</Link> for a weekly estimate.</>,
    },
    {
      q: "Do you take trade-ins?",
      a: "Yes. Your trade-in counts toward your deposit. Send us the year, make, model and kms for a quote.",
      body: onContact
        ? <>Yes. Your trade-in counts toward your deposit. Choose “Trade-in” in the form and tell us the year, make, model and kms.</>
        : <>Yes. Your trade-in counts toward your deposit. <Link href="/contact?topic=Trade-in#message">Send us the year, make, model and kms</Link> for a quote.</>,
    },
    {
      q: "Can I see a car’s history?",
      a: "Every car is PPSR checked for money owing, stolen status and odometer history. Ask about any car and we'll send you the report.",
      body: <>Every car is PPSR checked for money owing, stolen status and odometer history. Ask about any car and we’ll send you the report.</>,
    },
    {
      q: "Do I need an appointment?",
      a: "Viewings are by appointment, so call, text or book a test drive and we'll have the car ready.",
      body: <>Viewings are by appointment, so call, text or <Link href={onContact ? "#book" : "/contact#book"}>book a test drive</Link> and we’ll have the car ready.</>,
    },
    {
      q: "What if the car I want has sold?",
      a: "Sold cars stay on our stock page marked Sold, so you can see what we've had. Tell us what you're after and your budget, and we'll let you know when something similar comes in.",
      body: <>Sold cars stay on our <Link href="/cars">stock page</Link> marked Sold, so you can see what we’ve had. Tell us what you’re after and your budget, and we’ll let you know when something similar comes in.</>,
    },
  ];
}

export default function Faq({ onContact = false, schema = false }: { onContact?: boolean; schema?: boolean }) {
  const list = items(onContact);
  const ld = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: list.map(i => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };
  return (
    <div className="faq">
      {list.map(i => (
        <details key={i.q} name="faq">
          <summary>{i.q}<Plus weight="bold" aria-hidden /></summary>
          <p>{i.body}</p>
        </details>
      ))}
      {schema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />}
    </div>
  );
}
