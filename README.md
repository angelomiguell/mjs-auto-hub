# MJ's Auto Hub

Website for MJ's Auto Hub, Avondale, Auckland. Built with Next.js 16 (App Router), React 19 and TypeScript. Needs Node.js 20.9 or newer.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:3000. For the admin area, start it with a password:

```bash
ADMIN_PASSWORD=choose-a-password npm run dev
```

To test the production version: `npm run build`, then `npm start`.

## Pages

| Address | Page | File |
|---|---|---|
| `/` | Home: search, body styles, highlighted cars, finance, questions | `app/(site)/page.tsx` |
| `/cars` | Our stock, with filters (e.g. `/cars?body=SUV&max=20000`) | `app/(site)/cars/page.tsx`, `components/StockBrowser.tsx` |
| `/car/MJ1044-…` | One car: photos, specs, finance calculator, book a test drive, ask a question, similar cars | `app/(site)/car/[slug]/page.tsx` |
| `/finance` | Finance and payment calculator (`/finance?price=16990`) | `app/(site)/finance/page.tsx` |
| `/why` | Why MJ’s | `app/(site)/why/page.tsx` |
| `/contact` | Contact, **book a test drive** (`#book`) and messages (`#message`) | `app/(site)/contact/page.tsx` |
| `/privacy`, `/terms` | Privacy policy, terms and conditions. Have them checked for your business. | `app/(site)/privacy`, `app/(site)/terms` |
| `/admin` | Admin area (password) | `app/admin/` |

- The header, footer and phone quick-action bar are shared: `components/Nav.tsx`, `components/Footer.tsx`, `components/MobileBar.tsx`.
- The look lives in `app/globals.css` (site) and `app/admin/admin.css` (admin). Colours are the variables at the top of `globals.css`; light mode overrides them under `:root[data-theme="light"]`.
- Phone, email, address and Facebook link: `lib/site.ts`. Opening hours: `data/site.json`.
- The five questions on the home and contact pages: `components/Faq.tsx`.
- Pages are rebuilt at most every 5 minutes, and straight away whenever a car is changed in the admin area.
- `/robots.txt` and `/sitemap.xml` are generated (`app/robots.ts`, `app/sitemap.ts`) and include every listed car. The custom 404 page is `app/not-found.tsx`.
- Old addresses from the previous site (`/finance.html`, `/#inventory`, `/cars#car-MJ1041`) forward to the right page.

**Highlighted cars:** tick *Highlight on the home page* on a car in the admin area. Up to 6 show; if none are ticked, the newest arrivals show.

## Admin area

Sign in at `/admin` with any username and the `ADMIN_PASSWORD` password. Without `ADMIN_PASSWORD` the admin area is off. The password check is in `proxy.ts` and again in every admin API route.

In the admin area you can:

- **Add, edit and delete cars**: price, kms, name, description, specs and the badge on the card.
- **Add photos**: drag them in or pick them. They're shrunk to 1600px in the browser before uploading. The first photo is the main one; use the arrows to reorder.
- **Mark a car sold** from the car list (Mark sold / Back in stock) or with **Status** in the editor. The date is recorded automatically.
- **Hide a car** without deleting it (untick *Show on the website*).
- **Read test-drive requests and messages** in their own tabs.
- **Overview** (first tab) shows live figures worked out from the real data, refreshed every minute: stock and total asking price, sold this month and in the last 30 days, test drives, messages, car page views, average days listed and to sell, most viewed and most enquired cars.

Sold cars stay on the website marked **Sold**: under "Recently sold" on the stock page, and on their own page without price, finance or booking. They're left out of highlighted cars, body-style counts and the contact forms. Car page views are counted once per browser per car per day, with no personal details.

## Deploying to Vercel

The live site keeps its data in online storage, because Vercel can't save files:

| What | On Vercel | On your computer |
|---|---|---|
| Cars, test-drive requests, messages, view counts | Upstash for Redis | `data/*.json` |
| Photos uploaded in admin | Vercel Blob | `public/cars/` |

`vercel.json` tells Vercel this is a Next.js project, so it builds it correctly even though the project was first set up for Express. Your existing Redis database, Blob store and `ADMIN_PASSWORD` keep working as they are; nothing needs reconnecting.

For a new setup:

1. Push the project to GitHub and import it in Vercel. Leave the build settings on their defaults.
2. **Redis:** open the [Upstash integration in the Vercel Marketplace](https://vercel.com/marketplace/upstash), **Install**, create a Redis database (free plan; Sydney is the closest region to NZ) and connect it to this project. Any variable prefix is fine.
3. **Blob:** in the Vercel dashboard open **Storage**, **Create**, **Blob**. Choose **Public** access (it can't be changed later) and connect the store to this project.
4. In the project's **Environment Variables**, add `ADMIN_PASSWORD` with a long password.
5. Optional: once a custom domain is connected, add `SITE_URL` (for example `https://www.mjsautohub.co.nz`) so the sitemap and shared links use it. Without it, Vercel's production address is used.
6. **Redeploy** so the new settings are picked up, then open `/admin` on the live site.

On the first visit the database is filled from `data/cars.json`. After that, the admin area is the place to change cars; editing `data/cars.json` no longer changes the live site.

If storage isn't connected, the admin area shows a red warning and saving is blocked with a message saying what to add.
