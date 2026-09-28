import type { MetadataRoute } from "next";
import { carUrl } from "@/lib/cars";
import { publicCars } from "@/lib/store";
import { siteUrl } from "@/lib/site";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  let cars: Awaited<ReturnType<typeof publicCars>> = [];
  try { cars = await publicCars(); } catch (err) { console.error(err); }
  return ["/", "/cars", "/finance", "/why", "/contact", "/privacy", "/terms"]
    .concat(cars.map(carUrl))
    .map(path => ({ url: base + path }));
}
