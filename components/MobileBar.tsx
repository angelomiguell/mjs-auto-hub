"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone, SteeringWheel } from "@phosphor-icons/react/ssr";
import { SITE } from "@/lib/site";

// Phones: stock, call and test drive always one tap away. Car pages render their own, pointing at the page's booking form.
export default function MobileBar({ bookHref = "/contact#book", own = false }: { bookHref?: string; own?: boolean }) {
  const pathname = usePathname();
  if (!own && pathname.startsWith("/car/")) return null;
  return (
    <div className="mobile-bar" role="navigation" aria-label="Quick actions">
      <Link href="/cars">Our stock</Link>
      <a href={SITE.tel} aria-label={`Call ${SITE.phone}`}><Phone weight="fill" aria-hidden />Call<span className="mb-num">&nbsp;{SITE.phone}</span></a>
      <Link href={bookHref} className="primary"><SteeringWheel weight="bold" aria-hidden />Test drive</Link>
    </div>
  );
}
