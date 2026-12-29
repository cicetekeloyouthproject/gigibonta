# Gigibontà shop

Static order page for Gigibontà, online at gigibonta.cicetekelo.org (GitHub Pages, branch `main`, domain in `CNAME`).

Customers choose products, a shop for collection and a day. The page opens WhatsApp with the order written out, to the number of the chosen shop. Payment is at collection.

- Products, prices, availability and WhatsApp numbers live in the "Gigibontà shop" Google Sheet (tabs Products and Places), published to the web as CSV. The page reads the sheet every time it opens. Google can take a few minutes to pass on a change.
- A product with no price is not shown. A product with "no" under `available` is shown as "Not available today".
- `config.json`: links to the two tabs, currency, contact email, Instagram. An optional `sample_notice` shows a notice on top.
- `category_photos` in `config.json`: the photo above each category, by category name as written in the sheet. The photos come from the Gigibontà Instagram. A product can have its own photo: put a public image address in the `photo` column.
- Places: a row named "General number" gives the number used by any place without its own.
- No build step. Any static host serves the folder as it is.
