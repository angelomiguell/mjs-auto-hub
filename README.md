# MJ's Auto Hub

Website for MJ's Auto Hub, Avondale, Auckland. Runs on Node.js 18 or newer with Express.

## Run it

```bash
npm install
npm start
```

Then open http://localhost:3000.

## Pages

| Address | Page | Files |
|---|---|---|
| `/` | Home: search, body types, highlighted cars, finance | `public/index.html`, `public/home.js` |
| `/cars` | Our stock, with filters (e.g. `/cars?body=SUV&max=20000`) | `public/cars.html`, `public/cars.js` |
| `/car/MJ1044-…` | One car: photos, specs, finance calculator, book a test drive, ask a question, similar cars | `views/car.html` (template filled in by `server.js`), `public/car.js` |
| `/finance` | Finance and payment calculator (`/finance?price=16990`) | `public/finance.html`, `public/finance.js` |
| `/why` | Why MJ’s | `public/why.html` |
| `/contact` | Contact, **book a test drive** (`#book`) and messages (`#message`) | `public/contact.html`, `public/contact.js` |

`public/common.js` and `public/styles.css` are shared by every page. The menu, footer and hours are the same on each page, so change them in all five HTML files.

**Highlighted cars:** tick *Highlight on the home page* on a car in the admin area. Up to 6 show; if none are ticked, the newest arrivals show.

## Admin area

Set a password to manage cars and read test-drive requests and Contact page messages at `/admin`:

```bash
ADMIN_PASSWORD=choose-a-password npm start
```

Sign in with any username and that password. Without `ADMIN_PASSWORD` the admin area is off.

In the admin area you can:

- **Add, edit and delete cars**: price, kms, name, description, specs and the badge on the card.
- **Add photos**: drag them in or pick them. They're shrunk to 1600px and saved in `public/cars/`. The first photo is the main one; use the arrows to reorder.
- **Hide a car** without deleting it (untick *Show on the website*), for example once it's sold.
- **Read test-drive requests and messages** in their own tabs.

## Editing the site

- **Cars:** use the admin area. They're stored in `data/cars.json`.
- **Car photos:** put the photos in `public/cars/`, then list them on the car in `data/cars.json`, first photo first:
  `"photos": ["/cars/MJ1041-1.jpg", "/cars/MJ1041-2.jpg"]`. Cars without photos show a drawing in the car's colour instead. Landscape photos around 1600px wide work best.
- **Sharing a car:** every car has its own link, like `https://your-site/#car-MJ1041`. The Share button in each car's popup copies it.
- **Hours, phone, Facebook:** `data/site.json` (hours) and `public/index.html` (text on the page).
- **Test-drive requests:** saved to `data/leads.json` and shown at `/admin`.
- **Contact page messages:** the page is at `/contact` (`public/contact.html`). Messages are saved to `data/messages.json` and shown at `/admin`.
- **Link to a car from Contact:** `/contact?car=MJ1041` opens the Contact page with that car already chosen.
- **Look and behaviour:** `public/styles.css` and `public/app.js`.

## Deploying to Vercel

Vercel can't save files, so the live site keeps its data in online storage:

| What | Where on Vercel | Where on your computer |
|---|---|---|
| Cars, test-drive requests, messages | Upstash for Redis | `data/*.json` |
| Photos uploaded in admin | Vercel Blob | `public/cars/` |

1. Push the project to GitHub and import it in Vercel. Vercel detects **Express** from `server.js`; leave the build settings empty. Pages, styles and photos in `public/` are served directly by Vercel (`vercel.json` turns `/finance` into `finance.html`); everything else runs through `server.js`.
2. **Redis:** open the [Upstash integration in the Vercel Marketplace](https://vercel.com/marketplace/upstash) → **Install** → create a Redis database (free plan, region Sydney is closest to NZ) → connect it to this project. Any variable prefix is fine.
3. **Blob:** in your Vercel dashboard open **Storage** (top menu or left sidebar of your team) → **Create** → **Blob**. Choose **Public** access (it can't be changed later) and a nearby region. Then in the store's **Projects** tab choose **Connect to Project** and pick this project.
4. In the project, open **Environment Variables** (left sidebar) and add `ADMIN_PASSWORD` with a long password, for Production.
5. **Redeploy** (Deployments → ⋯ → Redeploy) so the new settings are picked up.
6. Open `https://<your-site>.vercel.app/admin`, type any username and your password.

On the first visit the database is filled from `data/cars.json`. After that, the admin area is the place to change cars; editing `data/cars.json` no longer changes the live site.

If storage isn't connected yet, the admin area shows a red warning and saving is blocked with a message saying what to add.
