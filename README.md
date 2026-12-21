# Gigibontà shop

Static order page for Gigibontà, planned at gigibonta.cicetekelo.org.

Customers choose products, a shop for collection and a day. The page opens WhatsApp with the order written out, to the number of the chosen shop. Payment is at collection.

- `config.json`: where the product and place lists come from, currency, contact email, Instagram, and the notice shown on top (remove `sample_notice` when the real list is in).
- `products.csv`, `places.csv`: sample data. The real lists will come from the "Gigibontà shop" Google Sheet (tabs Products and Places), once it is published as CSV and its links are put in `config.json`.
- Places: a row named "General number" gives the number used by any place without its own.
- No build step. Any static host serves the folder as it is.
