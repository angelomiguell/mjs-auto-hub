# MJ's Auto Hub

Website for MJ's Auto Hub, Avondale, Auckland. Runs on Node.js 18 or newer with Express.

## Run it

```bash
npm install
npm start
```

Then open http://localhost:3000.

## Staff page

Set a password to see test-drive requests and Contact page messages at `/admin`:

```bash
ADMIN_PASSWORD=choose-a-password npm start
```

Sign in with any username and that password. Without `ADMIN_PASSWORD` the page is off.

## Editing the site

- **Cars:** `data/cars.json`. Add, remove or edit cars. Changes show on the next page load, no restart needed.
- **Car photos:** put the photos in `public/cars/`, then list them on the car in `data/cars.json`, first photo first:
  `"photos": ["/cars/MJ1041-1.jpg", "/cars/MJ1041-2.jpg"]`. Cars without photos show a drawing in the car's colour instead. Landscape photos around 1600px wide work best.
- **Sharing a car:** every car has its own link, like `https://your-site/#car-MJ1041`. The Share button in each car's popup copies it.
- **Hours, phone, Facebook:** `data/site.json` (hours) and `public/index.html` (text on the page).
- **Test-drive requests:** saved to `data/leads.json` and shown at `/admin`.
- **Contact page messages:** the page is at `/contact` (`public/contact.html`). Messages are saved to `data/messages.json` and shown at `/admin`.
- **Link to a car from Contact:** `/contact?car=MJ1041` opens the Contact page with that car already chosen.
- **Look and behaviour:** `public/styles.css` and `public/app.js`.
