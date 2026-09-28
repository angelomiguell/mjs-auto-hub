"use client";
import { useEffect } from "react";

// Old single-page links (/#inventory, /#car-MJ1041) now live on their own pages.
export default function LegacyLinks() {
  useEffect(() => {
    const h = location.hash;
    const map: Record<string, string> = { "#inventory": "/cars", "#finance": "/finance", "#why": "/why", "#visit": "/contact#book" };
    if (map[h]) location.replace(map[h]);
    else if (/^#car-/.test(h)) location.replace("/cars" + h);
  }, []);
  return null;
}
