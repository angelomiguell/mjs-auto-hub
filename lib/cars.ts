// Car helpers shared by the server pages and the browser.

export type Car = {
  id: string;
  year: number;
  make: string;
  model: string;
  trim?: string;
  body: string;
  price: number;
  km: number;
  color?: string;
  colorName?: string;
  engine?: string;
  trans?: string;
  drive?: string;
  econ?: string;
  owners?: number;
  origin?: string;
  tag?: string;
  note?: string;
  photos?: string[];
  hidden?: boolean;
  featured?: boolean;
  status?: "sold" | "available";
  soldAt?: string;
  listedAt?: string;
  added?: number;
  plate?: string;
  // Rightcar ratings, copied from rightcar.govt.nz: safety out of 5, the others out of 6 (halves allowed)
  safetyStars?: number;
  economyStars?: number;
  co2Stars?: number;
  ratingSystem?: string;
  energyUse?: string;       // as Rightcar shows it, e.g. "8.4 L/100km" or "15.2 kWh/100km"
  fuelCost?: number;        // Rightcar's yearly running cost estimate, NZD
  co2Grams?: number;        // grams of CO2 per km
  ratingsCheckedAt?: string; // set automatically when the ratings are changed in admin
};

// Body styles, in the order shown on the site. "value" is what's stored on each car.
export const BODY_TYPES = [
  { value: "Hatchback", label: "Hatchback" },
  { value: "Sedan", label: "Sedan" },
  { value: "Station Wagon", label: "Station Wagon" },
  { value: "SUV", label: "SUV" },
  { value: "Ute", label: "Ute" },
  { value: "People Mover", label: "People Mover/Van" },
  { value: "Coupe", label: "Coupe" },
] as const;

export const bodyLabel = (v: string) => BODY_TYPES.find(b => b.value === v)?.label ?? v;

export const fmt = (n: number) => "$" + Math.round(n).toLocaleString("en-NZ");
export const kms = (n: number) => Number(n || 0).toLocaleString("en-NZ") + " km";

// Finance estimate: 10% deposit, 12.9% over 60 months unless told otherwise.
export function monthly(price: number, down = Math.round(price * 0.1), apr = 12.9, term = 60) {
  const P = Math.max(price - down, 0), r = apr / 100 / 12;
  return r === 0 ? P / term : (P * r) / (1 - Math.pow(1 + r, -term));
}
export const weekly = (m: number) => (m * 12) / 52;

export const isSold = (c?: Pick<Car, "status"> | null) => !!c && c.status === "sold";
export const photosOf = (c: Car) => (Array.isArray(c.photos) ? c.photos.filter(Boolean) : []);
export const carName = (c?: Car | null) => (c ? `${c.year} ${c.make} ${c.model} ${c.trim || ""}`.trim() : "");

// Each car has its own page: /car/MJ1044-2018-toyota-hilux-sr5
export const carSlug = (c: Car) =>
  `${c.year} ${c.make} ${c.model} ${c.trim || ""}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
export const carUrl = (c: Car) => `/car/${encodeURIComponent(c.id)}-${carSlug(c)}`;

export const photoAlt = (c: Car, i?: number, total?: number) =>
  `${c.colorName ? c.colorName + " " : ""}${c.year} ${c.make} ${c.model}` + (i != null && total ? `, photo ${i + 1} of ${total}` : "");

// The car's report on the government's Rightcar site
export const rightcarUrl = (plate: string) => `https://rightcar.govt.nz/detail?plate=${encodeURIComponent(plate.toLowerCase())}`;
export const hasRatings = (c: Car) => [c.safetyStars, c.economyStars, c.co2Stars].some(n => typeof n === "number");

// In stock first by newest arrival; "added" counts down as cars are listed.
export const byNewest = (a: Car, b: Car) => (a.added ?? 0) - (b.added ?? 0);

// Free-text search used by the home page search and the stock page, so both agree.
export const matchesText = (c: Car, q: string) =>
  !q || `${c.year} ${c.make} ${c.model} ${c.trim || ""} ${c.id} ${c.colorName || ""} ${bodyLabel(c.body)} ${c.engine || ""} ${c.tag || ""} ${c.origin || ""} ${c.plate || ""}`
    .toLowerCase().includes(q.trim().toLowerCase());

export const PRICE_OPTIONS = [10000, 15000, 20000, 30000, 40000];
export const KM_OPTIONS = [60000, 100000, 150000];
