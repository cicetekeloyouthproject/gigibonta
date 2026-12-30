# Gigibontà shop

Static order page for Gigibontà, online at gigibonta.cicetekelo.org (GitHub Pages, branch `main`, domain in `CNAME`).

Customers choose products, a shop for collection and a day. The page opens WhatsApp with the order written out, to the number of the chosen shop. Payment is at collection.

- Products, prices, availability and WhatsApp numbers live in the "Gigibontà shop" Google Sheet (tabs Products and Places), published to the web as CSV. The page reads the sheet every time it opens. Google can take a few minutes to pass on a change.
- A product with no price is not shown. A product with "no" under `available` is shown as "Not available today".
- `config.json`: links to the two tabs, currency, contact email, Instagram. An optional `sample_notice` shows a notice on top.
- `category_photos` in `config.json`: the photo above each category, by category name as written in the sheet. The photos come from the Gigibontà Instagram.
- The bar above the menu has one button for each category on the page. The button of the section on the screen turns yellow. The bar follows the sheet: a new category appears there by itself.
- The last button of the bar, "Farm", goes to the text about the Cicetekelo Social Farm. It gives way to the farm categories when the sheet has farm products with a price.
- The links to cicetekelo.org, the text on how orders help and the farm phone numbers are in `index.html`. The same facts are on the home page of cicetekelo.org: change both.
- `product_photos` in `config.json`: the photo of each product, by product name as written in the sheet. Tapping it opens a window with the large photo and the sizes. A public image address in the `photo` column of the sheet replaces it. If a product changes name in the sheet, change it here too.
- Rows with the same product name are shown together as sizes of one product.
- Places: a row named "General number" gives the number used by any place without its own.
- No build step. Any static host serves the folder as it is.
