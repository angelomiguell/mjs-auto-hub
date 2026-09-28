# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Everyday Aucklanders buying a used car on a budget, often with finance, mostly browsing on a phone. They want to check a specific car's price, kilometres and photos, then call, message or book a test drive.

Second audience: the dealer (MJ's Auto Hub staff) using the private admin area to list cars, update prices and photos, mark cars sold and read enquiries.

## Product Purpose
The website for MJ's Auto Hub, an independent used-car yard at 2 Charann Place, Avondale, Auckland. It shows the cars in stock and turns interest into an enquiry or a booked test drive. Success means more real enquiries and test-drive bookings, and a dealer who can keep stock current without help.

## Positioning
A small local yard with a real address, a real phone number and a person who answers. Stock, prices and sold status come straight from the dealer's own admin, so what the site shows is what is on the yard.

## Operating Context
- Buyers compare listings on their phone, often from Facebook, then call 022 529 4271 or book a viewing.
- Prices in NZD, distances in km, finance shown as weekly payments.
- The dealer updates stock from a phone or laptop through /admin (password from the ADMIN_PASSWORD environment variable).
- Hosted on Vercel; data in Upstash Redis, photos in Vercel Blob, local JSON fallback in data/.

## Capabilities and Constraints
- Pages: home, stock (/cars), car detail (/car/:id-slug), finance, why MJ's, contact (with booking), privacy, terms, custom 404.
- Car detail: gallery with full-screen viewer, finance calculator, test-drive booking form, question form, similar cars.
- Saved cars are private to each browser (localStorage).
- Sold cars stay visible, marked sold; admin has a live metrics dashboard.
- Light and dark mode; dark is the default.
- Open decisions for the owner: postcode, opening hours, map pin, trader registration number, legal review of privacy and terms, inspection and PPSR claims.

## Brand Commitments
- Name and logo: "MJ'S" in white, "AUTO HUB" in red, "QUALITY USED CARS", on black.
- Owner's binding rules: never look vibe-coded. No purple gradients, no pill-shaped buttons, no fake reviews, fake metrics or fake customer counters, no vague hero text, no emoji icons, no em dashes, no over-the-top scroll animations, no cursor animations, no AI-generated photos or AI-sounding copy, no "Made with AI" tag.
- Required: favicon, privacy and terms pages, 5 FAQs, robots.txt, alt text on images, meta descriptions, custom 404, a call to action above the fold.

## Evidence on Hand
- Real phone, email (mjsautonz@gmail.com), Facebook page and address.
- Real car photos exist for some cars (the Corolla); other cars use drawn body-shape illustrations until the dealer uploads photos.
- No testimonials, reviews, sales counts or awards exist. Do not invent them.

## Product Principles
1. The car is the hero: price, km, year and photos first, everything else second.
2. Every car page ends in an easy way to call, message or book.
3. Only say what is true and checkable; show numbers only when they come from real data.
4. Built for a phone in one hand first.
5. The dealer must be able to run it alone.

## Accessibility & Inclusion
Readable contrast in both themes, full keyboard use, alt text on every photo, and reduced-motion support.
