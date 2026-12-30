(function () {
  'use strict';

  var cfg = null;
  var products = [];
  var cart = {}; // product index -> quantity
  var KEY = 'gigibonta-order';

  var $ = function (id) { return document.getElementById(id); };

  function parseCSV(text) {
    var rows = [], row = [], field = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var c = text[i];
      if (q) {
        if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') { q = false; }
        else { field += c; }
      } else if (c === '"') { q = true; }
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); rows.push(row); row = []; field = '';
      } else { field += c; }
    }
    if (field !== '' || row.length) { row.push(field); rows.push(row); }
    var head = (rows.shift() || []).map(function (h) { return h.trim().toLowerCase(); });
    return rows
      .filter(function (r) { return r.some(function (v) { return v.trim() !== ''; }); })
      .map(function (r) {
        var o = {};
        head.forEach(function (h, k) { o[h] = (r[k] || '').trim(); });
        return o;
      });
  }

  function isYes(v) { return /^(yes|y|si|sì|true|1|x)$/i.test(String(v || '').trim()); }

  function money(n) {
    return cfg.currency + ' ' + n.toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  function norm(v) { return String(v || '').trim().toLowerCase(); }

  // The photo column of the sheet wins over the photos listed in config.json.
  function photoOf(group) {
    var own = group.map(function (i) { return products[i].photo; }).filter(Boolean)[0];
    if (own) return own;
    var map = cfg.product_photos || {};
    var k = Object.keys(map).filter(function (n) { return norm(n) === norm(products[group[0]].product); })[0];
    return k ? map[k] : '';
  }

  function renderItem(group) {
    var name = products[group[0]].product;
    var off = group.every(function (i) { return !products[i].available; });
    var li = el('li', 'item' + (off ? ' item--off' : ''));
    var photo = photoOf(group);
    if (photo) {
      var open = el('button', 'item__open');
      open.type = 'button';
      open.setAttribute('aria-label', 'See the photo of ' + name);
      var img = el('img', 'item__photo');
      img.src = photo; img.alt = ''; img.width = 88; img.height = 88; img.loading = 'lazy'; img.decoding = 'async';
      open.appendChild(img);
      open.addEventListener('click', function () { openProduct(group, photo); });
      li.appendChild(open);
    }
    var body = el('div', 'item__body');
    body.appendChild(el('h3', 'item__name', name));
    var desc = description(group);
    if (desc) body.appendChild(el('p', 'item__desc', desc));
    body.appendChild(renderSizes(group));
    li.appendChild(body);
    return li;
  }

  function description(group) {
    return group.map(function (i) { return products[i].description; }).filter(Boolean)[0] || '';
  }

  function renderSizes(group) {
    var box = el('div', 'sizes');
    group.forEach(function (i) {
      var p = products[i];
      var row = el('div', 'size');
      row.appendChild(el('p', 'item__price', money(p.price) + (p.unit ? ', ' + p.unit : '')));
      row.appendChild(p.available ? renderQty(i) : el('p', 'item__off', 'Not available today'));
      box.appendChild(row);
    });
    return box;
  }

  function renderQty(i) {
    var p = products[i];
    var label = p.product + (p.unit ? ', ' + p.unit : '');
    var qty = el('div', 'qty');
    var minus = el('button', 'qty__btn', '−');
    minus.type = 'button';
    minus.setAttribute('aria-label', 'One less ' + label);
    var n = el('output', 'qty__n', String(cart[i] || 0));
    n.setAttribute('aria-label', 'Quantity of ' + label);
    n.dataset.index = i;
    var plus = el('button', 'qty__btn', '+');
    plus.type = 'button';
    plus.setAttribute('aria-label', 'One more ' + label);
    minus.addEventListener('click', function () { change(i, -1); });
    plus.addEventListener('click', function () { change(i, 1); });
    qty.appendChild(minus); qty.appendChild(n); qty.appendChild(plus);
    return qty;
  }

  function openProduct(group, photo) {
    var name = products[group[0]].product;
    var img = $('product-photo');
    img.src = photo; img.alt = name;
    $('product-name').textContent = name;
    var desc = description(group);
    $('product-desc').textContent = desc;
    $('product-desc').hidden = !desc;
    var box = $('product-sizes');
    box.textContent = '';
    box.appendChild(renderSizes(group));
    $('product').showModal();
  }

  function setupProduct() {
    var d = $('product');
    $('product-close').addEventListener('click', function () { d.close(); });
    d.addEventListener('click', function (ev) { if (ev.target === d) d.close(); }); // tap outside the window
  }

  function renderProducts() {
    var box = $('products');
    box.textContent = '';
    box.setAttribute('aria-busy', 'false');
    if (!products.length) {
      box.appendChild(el('p', 'loading', 'The product list is empty at the moment. Please write to us or come to a shop.'));
      return;
    }
    var cats = [];
    products.forEach(function (p) { if (cats.indexOf(p.category) < 0) cats.push(p.category); });
    cats.forEach(function (cat) {
      var sec = el('section', 'cat');
      sec.id = sectionId(cat);
      var h = el('h2', 'cat__title', cat || 'Other');
      var src = (cfg.category_photos || {})[cat];
      if (src) {
        var pic = el('img', 'cat__photo');
        pic.src = src; pic.alt = ''; pic.width = 1000; pic.height = 417; pic.loading = 'lazy'; pic.decoding = 'async';
        sec.appendChild(pic);
      }
      sec.appendChild(h);
      var names = [];
      products.forEach(function (p) { if (p.category === cat && names.indexOf(p.product) < 0) names.push(p.product); });
      var groups = names.map(function (name) {
        // rows with the same name are the sizes of one product
        return products.map(function (p, i) { return i; }).filter(function (i) { return products[i].category === cat && products[i].product === name; });
      });
      var anyPhoto = groups.some(photoOf);
      var ul = el('ul', 'items' + (anyPhoto ? ' items--photos' : ''));
      groups.forEach(function (g) { ul.appendChild(renderItem(g)); });
      sec.appendChild(ul);
      box.appendChild(sec);
    });
    renderMenu(cats);
  }

  function sectionId(cat) { return 'menu-' + norm(cat || 'Other').replace(/[^a-z0-9]+/g, '-'); }

  // One link for each category on the page, in the order of the sheet.
  function renderMenu(cats) {
    var nav = $('menu');
    if (!nav || cats.length < 2) return;
    var ul = el('ul');
    function add(text, id) {
      var li = el('li');
      var a = el('a', null, text);
      a.href = '#' + id;
      li.appendChild(a);
      ul.appendChild(li);
    }
    cats.forEach(function (cat) { add(cat || 'Other', sectionId(cat)); });
    // Until the sheet has farm products with a price, "Farm" goes to the text about the farm.
    if (!cats.some(function (cat) { return /^farm/i.test(cat); })) add('Farm', 'farm');
    nav.appendChild(ul);
    nav.hidden = false;
    // The products were not there when the browser looked for the section in the address.
    ul.querySelectorAll('a').forEach(function (a) { if (a.hash === location.hash) $(a.hash.slice(1)).scrollIntoView(); });
    var waiting = false;
    window.addEventListener('scroll', function () {
      if (waiting) return;
      waiting = true;
      requestAnimationFrame(function () { waiting = false; markSection(ul); });
    }, { passive: true });
    markSection(ul);
  }

  // Marks the link of the section on the screen and keeps it in view in the bar.
  function markSection(ul) {
    var line = 200; // a little below the header and the bar
    var end = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
    var now = null;
    ul.querySelectorAll('a').forEach(function (a) {
      var r = $(a.hash.slice(1)).getBoundingClientRect();
      if (r.top <= line && r.bottom > line) now = a;
      // at the end of the page the last section can stop lower than the line
      else if (end && !now && r.bottom > line && r.top < window.innerHeight) now = a;
    });
    var old = ul.querySelector('[aria-current]');
    if (now === old) return;
    if (old) old.removeAttribute('aria-current');
    if (!now) return;
    now.setAttribute('aria-current', 'true');
    ul.scrollLeft = now.offsetLeft - ul.offsetLeft - (ul.clientWidth - now.offsetWidth) / 2;
  }

  function change(i, d) {
    var q = Math.max(0, (cart[i] || 0) + d);
    if (q) cart[i] = q; else delete cart[i];
    save();
    $('order-error').textContent = '';
    document.querySelectorAll('.qty__n[data-index="' + i + '"]').forEach(function (n) { n.textContent = String(q); });
    renderOrder();
  }

  function lines() {
    return Object.keys(cart).map(function (k) {
      var p = products[k];
      return { p: p, q: cart[k], sum: p.price * cart[k] };
    });
  }

  function renderOrder() {
    var ls = lines();
    var ul = $('order-lines');
    ul.textContent = '';
    var total = 0, count = 0;
    ls.forEach(function (l) {
      total += l.sum; count += l.q;
      var li = el('li', 'line');
      li.appendChild(el('span', 'line__name', l.q + ' × ' + l.p.product + (l.p.unit ? ' (' + l.p.unit + ')' : '')));
      li.appendChild(el('span', 'line__sum', money(l.sum)));
      ul.appendChild(li);
    });
    $('order-empty').hidden = ls.length > 0;
    $('order-total').hidden = ls.length === 0;
    $('order-total').textContent = 'Total ' + money(total);
    $('top-cart').hidden = count === 0;
    $('top-count').textContent = String(count);
  }

  // The same product can have a row for each size, so the unit is part of the key.
  function key(p) { return p.product + '|' + p.unit; }

  function save() {
    try {
      var byName = {};
      Object.keys(cart).forEach(function (k) { byName[key(products[k])] = cart[k]; });
      localStorage.setItem(KEY, JSON.stringify(byName));
    } catch (e) { /* private mode: order still works without saving */ }
  }

  function restore() {
    try {
      var byName = JSON.parse(localStorage.getItem(KEY) || '{}');
      products.forEach(function (p, i) { if (p.available && byName[key(p)]) cart[i] = byName[key(p)]; });
    } catch (e) { /* ignore */ }
  }

  function today() {
    var d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function longDate(iso) {
    var d = new Date(iso + 'T12:00:00');
    return d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function setupForm() {
    var sel = $('f-where');
    sel.appendChild(new Option('Choose a place', ''));
    cfg.locations.forEach(function (l, i) { sel.appendChild(new Option(l.name + (l.note ? ' (' + l.note.toLowerCase() + ')' : ''), String(i))); });
    $('f-when').min = today();
    $('order-form').addEventListener('input', function () { $('order-error').textContent = ''; });

    $('order-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var err = $('order-error');
      var ls = lines();
      var name = $('f-name').value.trim();
      var where = sel.value;
      var when = $('f-when').value;
      var miss = [];
      if (!ls.length) miss.push('add at least one product');
      if (!name) miss.push('write your name');
      if (where === '') miss.push('choose where you will collect');
      if (!when) miss.push('choose the collection day');
      else if (when < today()) miss.push('choose a day from today on');
      if (miss.length) {
        err.textContent = 'To send the order, ' + miss.join(', ') + '.';
        return;
      }
      err.textContent = '';
      var loc = cfg.locations[+where];
      var total = 0;
      var text = 'New order for Gigibontà\n\n';
      ls.forEach(function (l) {
        total += l.sum;
        text += l.q + ' x ' + l.p.product + (l.p.unit ? ' (' + l.p.unit + ')' : '') + ': ' + money(l.sum) + '\n';
      });
      text += '\nTotal: ' + money(total) + '\n';
      text += 'Name: ' + name + '\n';
      text += 'Collect at: ' + loc.name + '\n';
      text += 'Day: ' + longDate(when) + '\n';
      var notes = $('f-notes').value.trim();
      if (notes) text += 'Notes: ' + notes + '\n';
      window.location.href = 'https://wa.me/' + loc.whatsapp.replace(/\D/g, '') + '?text=' + encodeURIComponent(text);
    });
  }

  function footer() {
    var f = $('foot-contacts');
    if (cfg.contact_email) {
      var a = el('a', null, cfg.contact_email);
      a.href = 'mailto:' + cfg.contact_email;
      f.appendChild(a);
    }
    if (cfg.instagram) {
      if (f.childNodes.length) f.appendChild(document.createTextNode('  '));
      var b = el('a', null, 'Instagram');
      b.href = cfg.instagram; b.rel = 'noopener';
      f.appendChild(b);
    }
  }

  function get(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); });
  }

  // Places sheet: one row "General number" with the number used by every
  // place that has no WhatsApp number of its own.
  function readPlaces(rows) {
    var general = '';
    var places = [];
    rows.forEach(function (r) {
      var name = r.place || '';
      var num = (r.whatsapp || '').replace(/\D/g, '');
      if (/^general/i.test(name)) { general = num; return; }
      if (name) places.push({ name: name, whatsapp: num, note: r.note || '' });
    });
    places.forEach(function (p) { if (!p.whatsapp) p.whatsapp = general; });
    return places.filter(function (p) { return p.whatsapp; });
  }

  get('config.json')
    .then(function (t) {
      cfg = JSON.parse(t);
      if (cfg.sample_notice) { $('notice').textContent = cfg.sample_notice; $('notice').hidden = false; }
      footer();
      return Promise.all([get(cfg.products_csv), get(cfg.places_csv)]);
    })
    .then(function (res) {
      products = parseCSV(res[0])
        .filter(function (p) { return p.product; })
        .map(function (p) {
          p.price = parseFloat(String(p.price).replace(/[^\d.]/g, '')) || 0;
          p.available = isYes(p.available);
          return p;
        })
        .filter(function (p) { return p.price > 0; }); // no price in the sheet: not shown
      cfg.locations = readPlaces(parseCSV(res[1]));
      setupForm();
      setupProduct();
      restore();
      renderProducts();
      renderOrder();
    })
    .catch(function () {
      var box = $('products');
      box.setAttribute('aria-busy', 'false');
      box.textContent = '';
      box.appendChild(el('p', 'loading', 'The product list could not be loaded. Check your connection and reload the page.'));
    });
})();
