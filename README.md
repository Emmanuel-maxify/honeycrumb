# Honeycrumb Cake & Pastry Studio website

Static site with a 3D cake designer. `node build.mjs` writes `dist/` (deploy this folder) and `preview/index.html` (single file).

## Before you launch
1. **Contact details**: edit `src/firm.mjs`. Email, phone, WhatsApp, address and hours are placeholders. Replace them, then set `contactLinks: true`.
2. **Prices**: `src/data.js` (`sizes`, `decors`, sponge `factor`, `price()`) holds placeholder estimates. Replace with real prices. Also confirm `leadDays()`.
3. **Order form**: set `formEndpoint` (and `accessKey` if the service needs one) in `src/firm.mjs`. Send a test request. Until then the form says the request was not sent and offers Copy.
4. **Check the wording** on allergens, delivery, deposits and the privacy page against how the business really works.
5. Set `siteUrl` for canonical links and a sitemap.
6. Check the name Honeycrumb is free as a business name, domain and social handle.

Install and build: `npm install && node build.mjs`. Re-render cake images after changing designs: `python3 render.py`.
