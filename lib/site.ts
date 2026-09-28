import siteData from "@/data/site.json";

export const SITE = {
  name: "MJ's Auto Hub",
  phone: "022 529 4271",
  phoneIntl: "+64 22 529 4271",
  tel: "tel:0225294271",
  sms: "sms:0225294271",
  email: "mjsautonz@gmail.com",
  address: "2 Charann Place, Avondale, Auckland",
  facebook: "https://www.facebook.com/profile.php?id=61590608265366",
  maps: "https://www.google.com/maps/search/?api=1&query=2%20Charann%20Place%2C%20Avondale%2C%20Auckland",
  mapsEmbed: "https://www.google.com/maps/embed?origin=mfe&pb=!1m3!2m1!1s2+Charann+Place%2C+Avondale%2C+Auckland!6i16",
};

// Opening hours, edited in data/site.json: [["Monday", "9.00am to 5.00pm"], ...]
export const HOURS = siteData.hours as [string, string][];

// The site's public address, for links in the sitemap and shared previews.
// Set SITE_URL in Vercel once a custom domain is connected; until then Vercel's own address is used.
export function siteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return `http://localhost:${process.env.PORT || 3000}`;
}
