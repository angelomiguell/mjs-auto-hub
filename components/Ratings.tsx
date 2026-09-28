import type { ReactNode } from "react";
import { ArrowSquareOut, Info, Star, StarHalf } from "@phosphor-icons/react/ssr";
import { rightcarUrl, type Car } from "@/lib/cars";

function Stars({ value, max }: { value: number; max: number }) {
  return (
    <span className="stars" aria-hidden>
      {Array.from({ length: max }, (_, i) => {
        const fill = value - i;
        return fill >= 1 ? <Star key={i} weight="fill" />
          : fill >= 0.5 ? <StarHalf key={i} weight="fill" />
          : <Star key={i} weight="regular" className="off" />;
      })}
    </span>
  );
}

type Col = { title: string; about: string; value?: number; max: number; lines: ReactNode[]; note?: string };

// Safety and environmental ratings from the NZ Government's Rightcar site, entered in the admin area.
export default function Ratings({ car }: { car: Car }) {
  const cols: Col[] = [
    {
      title: "Energy economy",
      about: "How much energy the vehicle uses to run. More stars means cheaper running costs. Based on the manufacturer’s laboratory test figures.",
      value: car.economyStars, max: 6,
      lines: [car.energyUse, car.fuelCost != null ? `Annual fuel cost of $${car.fuelCost.toLocaleString("en-NZ")}` : null].filter(Boolean),
      note: car.fuelCost != null ? "Yearly cost is Rightcar’s estimate for driving 14,000 km a year. Figures standardised to 3P-WLTP." : undefined,
    },
    {
      title: "Carbon emissions",
      about: "How much carbon dioxide (CO2) the vehicle produces per kilometre. More stars means less CO2.",
      value: car.co2Stars, max: 6,
      lines: car.co2Grams != null ? [`${car.co2Grams} grams/km`] : [],
    },
    {
      title: "Safety rating",
      about: "How well the vehicle protects the people inside it and other road users in a crash. More stars means safer.",
      value: car.safetyStars, max: 5,
      lines: car.ratingSystem ? [`Based on ${car.ratingSystem} rating`] : [],
    },
  ];
  const shown = cols.filter(c => typeof c.value === "number");
  if (!shown.length && !car.plate) return null;
  const checked = car.ratingsCheckedAt
    ? new Date(car.ratingsCheckedAt).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland", day: "2-digit", month: "2-digit", year: "numeric" })
    : null;

  return (
    <section className="ratings" aria-labelledby="ratingsTitle">
      <h2 id="ratingsTitle">Ratings</h2>
      {shown.length > 0 && (
        <div className="rc-cols">
          {shown.map(c => (
            <div key={c.title} className="rc-col">
              <details className="rc-head">
                <summary>
                  <h3>{c.title}</h3>
                  <Info weight="regular" aria-label={`What is ${c.title.toLowerCase()}?`} />
                </summary>
                <p>{c.about}</p>
              </details>
              <Stars value={c.value!} max={c.max} />
              <p className="rc-score">{c.value} stars out of {c.max}</p>
              {c.lines.length > 0 && <p className="rc-lines">{c.lines.map((l, i) => <span key={i}>{l}</span>)}</p>}
              {c.note && <p className="rc-note">{c.note}</p>}
            </div>
          ))}
        </div>
      )}
      <div className="rc-foot">
        <p>
          {shown.length ? "Ratings from Rightcar, the NZ Government’s vehicle ratings site." : "See this car’s safety and fuel ratings on Rightcar, the NZ Government’s vehicle ratings site."}
          {(car.plate || checked) && <><br /><span className="rc-ref">{car.plate && `Plate ${car.plate}`}{car.plate && checked && ". "}{checked && `Last checked ${checked}`}</span></>}
        </p>
        {car.plate && (
          <a className="btn ghost small" href={rightcarUrl(car.plate)} target="_blank" rel="noopener">
            Full report on Rightcar <ArrowSquareOut weight="bold" aria-hidden />
          </a>
        )}
      </div>
    </section>
  );
}
