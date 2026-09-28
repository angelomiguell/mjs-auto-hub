"use client";
import { useEffect, useState } from "react";
import { openStatus } from "@/lib/hours";

// "Open now until 5.00pm today", worked out in Auckland time once the page has loaded.
export default function OpenStatus({ hours, todayOnly = false }: { hours: [string, string][]; todayOnly?: boolean }) {
  const [s, setS] = useState<ReturnType<typeof openStatus>>(null);
  useEffect(() => {
    const tick = () => setS(openStatus(hours));
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, [hours]);
  if (todayOnly) return s ? <>Today: {s.today}.</> : null;
  return <p className={"open-status" + (s?.open ? " is-open" : "")} aria-live="polite">{s?.text ?? ""}</p>;
}
