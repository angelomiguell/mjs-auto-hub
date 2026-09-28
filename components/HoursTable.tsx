"use client";
import { useEffect, useState } from "react";
import { aucklandNow } from "@/lib/hours";

// Today's row is highlighted after the page loads, using Auckland time.
export default function HoursTable({ hours }: { hours: [string, string][] }) {
  const [today, setToday] = useState("");
  useEffect(() => { setToday(aucklandNow().day); }, []);
  return (
    <table className="hours">
      <tbody>
        {hours.map(([d, h]) => (
          <tr key={d} className={d === today ? "today" : undefined}>
            <td>{d}{d === today && <span className="today-tag">Today</span>}</td>
            <td>{h}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
