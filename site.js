/* Masaliya shared script: header, footer, menu, product catalogue and page renderers.
   To add a product, add one entry to PRODUCTS below; it appears in its collection and gets its own page. */

// the ?v= stamp this file was loaded with, passed on to the files it loads itself
const VER = (document.currentScript && new URL(document.currentScript.src).searchParams.get('v')) || '';

const AUDIENCES = {
  kiz:      { page: 'kizlar.html',      name: 'Kız Çocukları',   short: 'Kızlar' },
  erkek:    { page: 'erkekler.html',    name: 'Erkek Çocukları', short: 'Erkekler' },
  // hidden: kept but not shown anywhere until there are books for adults; set to false to bring it back
  yetiskin: { page: 'yetiskinler.html', name: 'Yetişkinler',     short: 'Yetişkinler', hidden: true }
};

/* Product types for the children's collections */
const TYPES = {
  kitap:  { tab: 'kitaplar', name: 'Kitaplar',         one: 'Masal kitabı', label: 'Kitap Seçeneklerimiz' },   // label: the tab on the collection page (17.11)
  boyama: { tab: 'boyama',   name: 'Boyama Kitapları', one: 'Boyama kitabı' }
};

/* Occasions for the adults' collection */
const OCCASIONS = {
  ciftler:     'Çiftler',
  buyukler:    'Büyükanne & Büyükbaba',
  aile:        'Aile',
  'dogum-gunu': 'Doğum Günü'
};

/* Prices in TL. null = not announced yet. */
const PRICES = {
  kitap:  { hard: 2900, digital: 900 },
  boyama: { print: 590, digital: null },   // only with a book
  yapboz: { std: 640 }    // wooden, 35 pieces; only with a book
};
/* Campaign: in one order, the second of every two hardcover books costs 2.000 TL (2.900 + 2.000 = 4.900 TL), until the end of
   15 Aralık 2026, Türkiye time. The order server gets the same rule from tools/build-pages.js and prices it itself;
   after the date both sides stop on their own. Set to null to stop it earlier (then rebuild and paste the worker). */
const PAIR_DEAL = { off: 900, pct: 30, until: '2026-12-20T23:59:59+03:00', untilText: '20 Aralık' };   // 15.12, her words «Давай продлим до 20 декабря»
// pct: how the campaign is described on the running line, in the cart and in SSS (16.11, her words «%30 indirim yazalım»,
// «Sepet ve SSS'deki… yüzde olarak yazalım. TL olarak yazma»); 900 of 2.900 TL is 31%, so %30 is rounded down
const pairOn = () => !!PAIR_DEAL && Date.now() <= Date.parse(PAIR_DEAL.until);
const pairOff = items => pairOn() ? Math.floor(items.filter(it => it.cover === 'hard').length / 2) * PAIR_DEAL.off : 0;
/* the home page: a running gold line along the top of the first screen */
/* the home page and the collections: a running gold line along the top */
function dealRun() {
  if (!pairOn() || document.querySelector('.deal-run')) return;
  const intro = document.getElementById('intro');
  // New Year look (16.11): burgundy line, a gold snowflake between the phrases (17.11: no bell any more)
  const SNOW = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17l17.4-10M9 4l3 3 3-3M9 20l3-3 3 3"/></svg>';
  const one = `<span>Yılbaşına özel: ikinci kitapta <b>%${PAIR_DEAL.pct} indirim</b></span><i>${SNOW}</i><span>${PAIR_DEAL.untilText}’a kadar</span><i>${SNOW}</i>`;
  // not a link (16.11, her words «Hep aksın. Tıklanamasın.»): it only runs, a tap never stops it
  const a = document.createElement('div');
  a.className = 'deal-run'; a.setAttribute('role', 'marquee');
  a.setAttribute('aria-label', `Yılbaşına özel: ikinci kitapta %${PAIR_DEAL.pct} indirim, ${PAIR_DEAL.untilText}’a kadar`);
  a.innerHTML = `<span class="deal-track" aria-hidden="true">${one.repeat(6)}${one.repeat(6)}</span>`;
  if (intro) intro.prepend(a);
  else { a.classList.add('band'); document.body.prepend(a); }
}
const GIFT_BOX_PRICE = 300;   // gift box add-on, TL; null shows "Fiyat yakında"
const PDF_ADDON_PRICE = null;  // digital copy added to a printed book, TL
/* ON SALE NOW. Only the story books are ready. Switch boyama (coloring books) or yapboz (wooden
   puzzle) to true and they come back by themselves: the sets on the book pages, the coloring pages,
   the lists, the price table and the texts that mention them. After switching, run
   node tools/build-pages.js (the order server already knows every set, so Cloudflare needs nothing). */
const SELL = { boyama: false, yapboz: true };
// a product with hidden: true is off the site for now (its pages stay, its address leads to the collection)
const onSale = p => !p.hidden && !(p.book && (PRODUCTS.find(b => b.id === p.book) || {}).hidden) && (p.type !== 'boyama' || SELL.boyama);

/* Sets: the same hero across several products, priced together.
   The set price is the book plus its parts (coloring book, wooden puzzle), minus the discount if any.
   Sets go with the printed book only. */
const ALL_SETS = [
  { id: 'tek', name: 'Yalnızca kitap', items: [], discount: 0 },
  { id: 'masal-seti', name: 'Masal Seti', note: 'Kitap + boyama kitabı, aynı kahramanla', items: [['boyama', 'print']], discount: 0 },
  { id: 'yapboz-seti', name: 'Puzzle Seti', note: 'Kitap + ahşap puzzle, 35 parça', items: [['yapboz', 'std']], discount: 0 },
  { id: 'super-set', name: 'Süper Set', note: 'Kitap + boyama kitabı + ahşap puzzle', items: [['boyama', 'print'], ['yapboz', 'std']], discount: 0 }
];
const SETS = ALL_SETS.filter(st => st.items.every(([t]) => SELL[t]));   // only sets whose parts are on sale
const setTotal = st => Math.round((PRICES.kitap.hard + st.items.reduce((a, [t, f]) => a + PRICES[t][f], 0)) * (1 - st.discount));
const PHOTO_SLOTS = ['Karşıdan bakış', 'Yandan bakış', 'Gülen yüz'];   // 17.11, her choice A (was Önden · Hafif yandan · Gülümserken)
const PUZZLE = { pieces: 35, desc: '35 parça. Kitaptan bir sahne; son parça yerine oturduğunda karşısında kendi yüzü vardır.' };
const puzzleImg = p => `img/${p.id}-yapboz.jpg`;
/* Formats per product type, in the order shown: [key, name, note]. A 'digital' format never gets a gift box. */
const FORMATS = {
  kitap: [
    ['hard', 'Sert Kapak', 'Fotoğraf kâğıdı'],   // the size is already under the title (21 × 28 cm)
    ['digital', 'Dijital Kitap', 'E-postanıza gelir <i class="pdf-tag">PDF</i>']
  ],
  boyama: [
    ['print', 'Basılı Boyama Kitabı', 'Kalın, boyamaya uygun kâğıt'],
    ['digital', 'Dijital Boyama', 'PDF · evde dilediğiniz kadar yazdırın']
  ]
};

/* WhatsApp concierge: put the number here in international format without "+", e.g. '905321234567'. */
const WHATSAPP = '905306233782';

/* The cart: the books put in it, kept in this browser (localStorage). The photos are already on the
   order server; here we keep only what the cart page shows. Books not paid within 3 days are deleted
   there, so they are dropped here too. */
// what every book order comes with, shown on the book page at once and again by the order buttons
// the psychologist's approval on every book page (16.11)
const PSY_OK = `<div class="psy-ok"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24.00,1.00L27.51,4.11L31.87,2.39L34.10,6.51L38.78,6.38L39.47,11.02L43.92,12.50L42.98,17.09L46.65,20.01L44.20,24.00L46.65,27.99L42.98,30.91L43.92,35.50L39.47,36.98L38.78,41.62L34.10,41.49L31.87,45.61L27.51,43.89L24.00,47.00L20.49,43.89L16.13,45.61L13.90,41.49L9.22,41.62L8.53,36.98L4.08,35.50L5.02,30.91L1.35,27.99L3.80,24.00L1.35,20.01L5.02,17.09L4.08,12.50L8.53,11.02L9.22,6.38L13.90,6.51L16.13,2.39L20.49,4.11L24.00,1.00Z" fill="#e2b56b"/><circle cx="24" cy="24" r="16.5" fill="#6b1d2a"/><circle cx="24" cy="24" r="14.3" fill="none" stroke="#e2b56b" stroke-width=".9" opacity=".8"/> <path d="M17.5 24.3 L22 28.8 L30.8 19.4" fill="none" stroke="#f4dfb3" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><p><b>Uzman Psikolog Şeyda Kaplanoğlu</b> tarafından onaylandı.</p></div>`;
// 17.11: the psychologist's approval as one small line under the price (trust at first glance, without pushing the form down)
const PSY_LINE = `<p class="p-psy"><svg viewBox="0 0 48 48" aria-hidden="true"><path d="M24.00,1.00L27.51,4.11L31.87,2.39L34.10,6.51L38.78,6.38L39.47,11.02L43.92,12.50L42.98,17.09L46.65,20.01L44.20,24.00L46.65,27.99L42.98,30.91L43.92,35.50L39.47,36.98L38.78,41.62L34.10,41.49L31.87,45.61L27.51,43.89L24.00,47.00L20.49,43.89L16.13,45.61L13.90,41.49L9.22,41.62L8.53,36.98L4.08,35.50L5.02,30.91L1.35,27.99L3.80,24.00L1.35,20.01L5.02,17.09L4.08,12.50L8.53,11.02L9.22,6.38L13.90,6.51L16.13,2.39L20.49,4.11L24.00,1.00Z" fill="#e2b56b"/><circle cx="24" cy="24" r="16.5" fill="#6b1d2a"/><circle cx="24" cy="24" r="14.3" fill="none" stroke="#e2b56b" stroke-width=".9" opacity=".8"/> <path d="M17.5 24.3 L22 28.8 L30.8 19.4" fill="none" stroke="#f4dfb3" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Uzman Psikolog <b>Şeyda Kaplanoğlu</b> onaylı.</span></p>`;
// 17.11, her words «o iki ifadeyi tek cümlede yazalım»: the preview and the corrections in one line
const PROMISE = `<p class="p-promise">Baskıdan önce tüm sayfaları görüp onaylarsınız.</p>`;   // one line on every phone (17.11)
// simple acceptance marks for the cards Stripe takes
const CARD_MARKS = [
  '<svg viewBox="0 0 48 30" role="img" aria-label="Visa"><rect width="48" height="30" rx="4" fill="#fff"/><text x="24" y="20" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="13" font-weight="700" font-style="italic" fill="#1a1f71">VISA</text></svg>',
  '<svg viewBox="0 0 48 30" role="img" aria-label="Mastercard"><rect width="48" height="30" rx="4" fill="#fff"/><circle cx="19.5" cy="15" r="8" fill="#eb001b"/><circle cx="28.5" cy="15" r="8" fill="#f79e1b"/><path d="M24 8.4a8 8 0 0 1 0 13.2a8 8 0 0 1 0-13.2z" fill="#ff5f00"/></svg>',
  '<svg viewBox="0 0 48 30" role="img" aria-label="Apple Pay"><rect width="48" height="30" rx="4" fill="#000"/><path d="M14.2 10.6c.5-.6.8-1.4.7-2.2-.7 0-1.6.5-2.1 1.1-.5.5-.9 1.3-.8 2.1.8.1 1.6-.4 2.2-1zm.7 1.2c-1.2-.1-2.2.7-2.7.7-.6 0-1.4-.6-2.3-.6-1.2 0-2.3.7-2.9 1.8-1.3 2.2-.3 5.4.9 7.2.6.9 1.3 1.8 2.2 1.8.9 0 1.2-.6 2.3-.6s1.4.6 2.3.6c1 0 1.6-.9 2.1-1.8.7-1 1-1.9 1-2-.1 0-1.9-.7-1.9-2.8 0-1.7 1.4-2.6 1.5-2.6-.8-1.2-2.1-1.4-2.5-1.4z" fill="#fff"/><text x="31" y="19.5" text-anchor="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="10" font-weight="600" fill="#fff">Pay</text></svg>',
  '<svg viewBox="0 0 48 30" role="img" aria-label="Google Pay"><rect width="48" height="30" rx="4" fill="#fff"/><text x="14.5" y="19.5" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="12" font-weight="700"><tspan fill="#4285f4">G</tspan></text><text x="30" y="19.5" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-size="10" font-weight="500" fill="#5f6368">Pay</text></svg>'
].join('');
const CART_KEY = 'masaliya-sepet', CART_DAYS = 3;
const cart = {
  all() {
    let items = [];
    try { items = JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch (e) {}
    const fresh = items.filter(it => Date.now() - it.added < CART_DAYS * 864e5 - 36e5);
    if (fresh.length !== items.length) cart.save(fresh);
    return fresh;
  },
  save(items) { let ok = true; try { localStorage.setItem(CART_KEY, JSON.stringify(items)); ok = localStorage.getItem(CART_KEY) === JSON.stringify(items); } catch (e) { ok = false; } cart.badge(); return ok; },
  add(item) { return cart.save([...cart.all(), { ...item, added: Date.now() }]); },
  remove(id) { cart.save(cart.all().filter(it => it.id !== id)); },
  clear() { cart.save([]); },
  badge() {
    const n = cart.all().length;
    document.querySelectorAll('[data-cart-count]').forEach(el => { el.textContent = n; el.hidden = !n; });
  }
};

/* The order server (Cloudflare Worker, see worker/). Empty = orders can't be sent yet. */
const ORDER_API = 'https://masaliya-siparis.llo-fun-eng.workers.dev';
/* 12.12: the steps before the cart. The cart counter only fires once three photos are in, so without these we cannot
   see where people stop. Aggregate daily counts only — no cookies, no identifiers, nothing about a person. */
const iz = (step, why) => {
  try {
    const body = JSON.stringify({ step, why: why || '' }), u = ORDER_API + '/api/iz';
    if (navigator.sendBeacon) navigator.sendBeacon(u, new Blob([body], { type: 'text/plain;charset=UTF-8' }));
    else fetch(u, { method: 'POST', body, headers: { 'content-type': 'text/plain;charset=UTF-8' }, keepalive: true }).catch(() => {});
  } catch (e) {}
};
addEventListener('DOMContentLoaded', () => {
  const p = document.body.dataset.page;
  if (p === 'home') iz('anasayfa');
  else if (p === 'urun') iz('kitap');
  if (p !== 'urun') return;
  // the order form is built by the page script: wait for it, then count the first time it comes into view
  const t = setInterval(() => {
    const f = document.getElementById('buy');
    if (!f) return;
    clearInterval(t);
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); iz('form'); } }, { threshold: .12 });
    io.observe(f);
  }, 400);
  setTimeout(() => clearInterval(t), 30000);
});

const SPREADS_DUA = [
  ['img/sihirli-kutuphane-s1.jpg', 'Zeynep tozlu Masallar Kitabı’nı buluyor'],
  ['img/sihirli-kutuphane-s2.jpg', 'Masal Diyarı’nda konuşan kedi Mürekkep'],
  ['img/sihirli-kutuphane-s3.jpg', 'Bulutların üstündeki ip köprüde küçük şövalye Aras'],
  ['img/sihirli-kutuphane-s4.jpg', 'Yalnız dev Toprak ile paylaşılan simit'],
  ['img/sihirli-kutuphane-s5.jpg', 'Yüz yıldır kapıyı bekleyen taş aslan'],
  ['img/sihirli-kutuphane-s6.jpg', 'Sihirli Kütüphane’de altın sayfalar'],
  ['img/sihirli-kutuphane-s7.jpg', 'Zeynep okul kütüphanesinde ilk cümleyi yazıyor']
];
// coloring books: single portrait pages
const PAGES_BOYAMA_LAVIN = [
  ['img/deniz-kizi-kralligi-boyama-p01.jpg', 'Kapaktaki sahne, boyanmayı bekliyor'],
  ['img/deniz-kizi-kralligi-boyama-p02.jpg', 'Dalgaları çiz'],
  ['img/deniz-kizi-kralligi-boyama-p03.jpg', 'Kumsalda deniz kabuğu'],
  ['img/deniz-kizi-kralligi-boyama-p04.jpg', 'Labirent'],
  ['img/deniz-kizi-kralligi-boyama-p05.jpg', 'Mira ile ilk karşılaşma'],
  ['img/deniz-kizi-kralligi-boyama-p06.jpg', 'Kaç tane?'],
  ['img/deniz-kizi-kralligi-boyama-p07.jpg', 'Yengeç ve ilk inci'],
  ['img/deniz-kizi-kralligi-boyama-p08.jpg', 'Eşini bul'],
  ['img/deniz-kizi-kralligi-boyama-p09.jpg', 'Bilge kaplumbağa'],
  ['img/deniz-kizi-kralligi-boyama-p10.jpg', 'Hangisi farklı?'],
  ['img/deniz-kizi-kralligi-boyama-p11.jpg', 'Parlayan balıklar'],
  ['img/deniz-kizi-kralligi-boyama-p12.jpg', 'Noktaları birleştir'],
  ['img/deniz-kizi-kralligi-boyama-p13.jpg', 'Mağarada üçüncü inci'],
  ['img/deniz-kizi-kralligi-boyama-p14.jpg', 'Kendi resmini çiz'],
  ['img/deniz-kizi-kralligi-boyama-p15.jpg', 'Deniz Kızı Krallığı’nda şenlik']
];
const PAGES_BOYAMA_DINO = [
  ['img/dinozorlarin-dogum-gunu-boyama-p01.jpg', 'Kapaktaki sahne, boyanmayı bekliyor'],
  ['img/dinozorlarin-dogum-gunu-boyama-p02.jpg', 'Yolları çiz'],
  ['img/dinozorlarin-dogum-gunu-boyama-p03.jpg', 'Kitaptan çıkan küçük dinozor'],
  ['img/dinozorlarin-dogum-gunu-boyama-p04.jpg', 'Labirent'],
  ['img/dinozorlarin-dogum-gunu-boyama-p05.jpg', 'Fıstık ile ilk karşılaşma'],
  ['img/dinozorlarin-dogum-gunu-boyama-p06.jpg', 'Kaç tane?'],
  ['img/dinozorlarin-dogum-gunu-boyama-p07.jpg', 'Ağacın tepesindeki meyveler'],
  ['img/dinozorlarin-dogum-gunu-boyama-p08.jpg', 'Eşini bul'],
  ['img/dinozorlarin-dogum-gunu-boyama-p09.jpg', 'Kanatlı dinozor Rüzgâr ile uçuş'],
  ['img/dinozorlarin-dogum-gunu-boyama-p10.jpg', 'Hangisi farklı?'],
  ['img/dinozorlarin-dogum-gunu-boyama-p11.jpg', 'Minik ile yapraktan bir hediye'],
  ['img/dinozorlarin-dogum-gunu-boyama-p12.jpg', 'Noktaları birleştir'],
  ['img/dinozorlarin-dogum-gunu-boyama-p13.jpg', 'Koca Dede’nin doğum günü'],
  ['img/dinozorlarin-dogum-gunu-boyama-p14.jpg', 'Kendi resmini çiz'],
  ['img/dinozorlarin-dogum-gunu-boyama-p15.jpg', 'Evde, elinde parlayan yaprak']
];
const PAGES_BOYAMA_PANDA = [
  ['img/minik-pandalar-boyama-p01.jpg', 'Kapaktaki sahne, boyanmayı bekliyor'],
  ['img/minik-pandalar-boyama-p02.jpg', 'Yolları çiz'],
  ['img/minik-pandalar-boyama-p03.jpg', 'Hep birlikte, hooop!'],
  ['img/minik-pandalar-boyama-p04.jpg', 'Labirent'],
  ['img/minik-pandalar-boyama-p05.jpg', 'Yokuş aşağı kaçan karpuz'],
  ['img/minik-pandalar-boyama-p06.jpg', 'Kaç tane?'],
  ['img/minik-pandalar-boyama-p07.jpg', 'Taştan taşa, hop hop hop'],
  ['img/minik-pandalar-boyama-p08.jpg', 'Eşini bul'],
  ['img/minik-pandalar-boyama-p09.jpg', 'Kütüğün içinde'],
  ['img/minik-pandalar-boyama-p10.jpg', 'Hangisi farklı?'],
  ['img/minik-pandalar-boyama-p11.jpg', 'Su birikintisinin ortasında'],
  ['img/minik-pandalar-boyama-p12.jpg', 'Noktaları birleştir'],
  ['img/minik-pandalar-boyama-p13.jpg', 'Ağacın altındaki kirpiler'],
  ['img/minik-pandalar-boyama-p14.jpg', 'Kendi resmini çiz'],
  ['img/minik-pandalar-boyama-p15.jpg', 'Herkesle paylaşılan karpuz']
];
const SPREADS_PANDA = [
  ['img/minik-pandalar-s1.jpg', 'Ela ve üç minik panda kocaman karpuzu kaldırıyor'],
  ['img/minik-pandalar-s2.jpg', 'Karpuz yokuş aşağı yuvarlanıyor: güm, güm, güm!'],
  ['img/minik-pandalar-s3.jpg', 'Derenin taşlarından hop hop hop'],
  ['img/minik-pandalar-s4.jpg', 'Kütüğün içinde: «Karpuz, neredesiiin?»'],
  ['img/minik-pandalar-s5.jpg', 'Karpuz su birikintisine dalıyor: cup!'],
  ['img/minik-pandalar-s6.jpg', 'Ağacın altındaki üç aç kirpi'],
  ['img/minik-pandalar-s7.jpg', 'Paylaşınca büyüyen şenlik']
];
const SPREADS_AY = [
  ['img/kayip-ay-isigi-s1.jpg', 'Ege her gece penceresinden Ay’a bakıyor'],
  ['img/kayip-ay-isigi-s2.jpg', 'Oyuncak roket gerçek bir uzay gemisine dönüşüyor'],
  ['img/kayip-ay-isigi-s3.jpg', 'Yıldızların arasında küçük yıldızla tanışma'],
  ['img/kayip-ay-isigi-s4.jpg', 'Ay’ın karanlık tarafında cesur adımlar'],
  ['img/kayip-ay-isigi-s5.jpg', 'Gözünde bir damla yaşla yalnız Ay'],
  ['img/kayip-ay-isigi-s6.jpg', 'Ay’a bir masal: «Artık yalnız değilsin»'],
  ['img/kayip-ay-isigi-s7.jpg', 'Evde, göz kırpan Ay’a iyi geceler']
];
const SPREADS_YARIS = [
  ['img/buyuk-yaris-s1.jpg', 'Oyuncak kırmızı araba parlıyor ve büyüyor'],
  ['img/buyuk-yaris-s2.jpg', 'Neon şehirde start çizgisi: Kıvılcım’ın sırrı'],
  ['img/buyuk-yaris-s3.jpg', 'Yağ birikintisinde dönen Vida’ya yardım'],
  ['img/buyuk-yaris-s4.jpg', 'Karanlık tünelin önünde minik Bip'],
  ['img/buyuk-yaris-s5.jpg', 'Usta Robot’un saçılan somunları'],
  ['img/buyuk-yaris-s6.jpg', 'Altın turbo: yıkık köprünün üstünden uçuş'],
  ['img/buyuk-yaris-s7.jpg', 'Sabah: rafta minicik altın bir kupa']
];
const SPREADS_BALINA = [
  ['img/denizi-kurtariyor-s1.jpg', 'Oyuncak sarı denizaltı mavi mavi parlıyor'],
  ['img/denizi-kurtariyor-s2.jpg', 'Derinlerde ağlayan küçücük bir yavru balina'],
  ['img/denizi-kurtariyor-s3.jpg', 'Lombozun iki yanında yeni bir dostluk'],
  ['img/denizi-kurtariyor-s4.jpg', '«Dur, o yemek değil!»: kaplumbağa ve poşet'],
  ['img/denizi-kurtariyor-s5.jpg', 'Mavi Koy’da büyük temizlik başlıyor'],
  ['img/denizi-kurtariyor-s6.jpg', 'Köpük annesine kavuşuyor, gökyüzünde gökkuşağı'],
  ['img/denizi-kurtariyor-s7.jpg', 'Sabah: kulağa tutulan, gülen bir deniz kabuğu']
];
const SPREADS_ASLAN = [
  ['img/kaybolan-minik-aslan-s1.jpg', 'Fırtınadan sonra top sepetinde ağlayan minik bir aslan'],
  ['img/kaybolan-minik-aslan-s2.jpg', 'Gelincik yapraklarının izinde ilk paslar'],
  ['img/kaybolan-minik-aslan-s3.jpg', 'Mısır tarlasında korkuluğun omzundan yol aramak'],
  ['img/kaybolan-minik-aslan-s4.jpg', 'Rüzgârlı tepede atkıyla birbirine bağlı iki dost'],
  ['img/kaybolan-minik-aslan-s5.jpg', '«Seni yarı yolda bırakmam. Atla sırtıma!»'],
  ['img/kaybolan-minik-aslan-s6.jpg', 'Akşam maçı: aslan yavruları ve kaplan yavruları'],
  ['img/kaybolan-minik-aslan-s7.jpg', 'Sabah: sepette altın bir başak ve minicik bir pati izi']
];
const SPREADS_ADA = [
  ['img/gokkusagi-unicornu-s1.jpg', 'Yağmurlu balkonda ıslak bir yavru unicorn: kırmızı yandı'],
  ['img/gokkusagi-unicornu-s2.jpg', 'Kuş yavrusu yuvasına dönüyor: turuncu yandı'],
  ['img/gokkusagi-unicornu-s3.jpg', 'Taştan taşa zıplayan dostlar: sarı yandı'],
  ['img/gokkusagi-unicornu-s4.jpg', 'Son elma kirpiye: yeşil yandı'],
  ['img/gokkusagi-unicornu-s5.jpg', 'Siste bir ninni, ateş böceği yeniden parlıyor: mavi yandı'],
  ['img/gokkusagi-unicornu-s6.jpg', 'Gülen bulut ve gökkuşağına uçuş'],
  ['img/gokkusagi-unicornu-s7.jpg', 'Sabah: camda yedi renkli minicik bir pırıltı']
];
const SPREADS_FIRCA = [
  ['img/sihirli-firca-s1.jpg', 'Penceredeki gri kelebek sihirli fırçayla rengârenk oluyor'],
  ['img/sihirli-firca-s2.jpg', 'Duvara çizilen kapıdan Gri Kasaba\'ya: tavşanın havucu turuncu'],
  ['img/sihirli-firca-s3.jpg', 'Yaprak kayık coşkun nehirde: kirpi yelkeni sarıya boyuyor'],
  ['img/sihirli-firca-s4.jpg', 'Ayıcık balonu boyuyor, beş arkadaş havalanıyor'],
  ['img/sihirli-firca-s5.jpg', 'Upuzun kaydırak: gri gölgenin peşinde'],
  ['img/sihirli-firca-s6.jpg', 'Renksiz bukalemun kendini boyuyor, renkler kelebek olup uçuyor'],
  ['img/sihirli-firca-s7.jpg', 'Rengârenk kasabada şenlik: altı arkadaş bir arada']
];
const PAGES_BOYAMA_BUZ = [
  ['img/buz-satosunun-sirri-boyama-p01.jpg', 'Kapaktaki sahne, boyanmayı bekliyor'],
  ['img/buz-satosunun-sirri-boyama-p02.jpg', 'Şifreli mesaj'],
  ['img/buz-satosunun-sirri-boyama-p03.jpg', 'Kartopu ve Fındık ile tanışma'],
  ['img/buz-satosunun-sirri-boyama-p04.jpg', 'Kelime avı'],
  ['img/buz-satosunun-sirri-boyama-p05.jpg', 'Şatonun avlusunda'],
  ['img/buz-satosunun-sirri-boyama-p06.jpg', 'Harfli labirent'],
  ['img/buz-satosunun-sirri-boyama-p07.jpg', 'Donmuş bahçedeki minik kuş'],
  ['img/buz-satosunun-sirri-boyama-p08.jpg', 'Bilmeceler'],
  ['img/buz-satosunun-sirri-boyama-p09.jpg', 'Buz Kraliçesi’nin taht salonu'],
  ['img/buz-satosunun-sirri-boyama-p10.jpg', 'Sihirli kareler'],
  ['img/buz-satosunun-sirri-boyama-p11.jpg', 'Kuzey ışıkları altında şenlik'],
  ['img/buz-satosunun-sirri-boyama-p12.jpg', 'Masal bulmacası'],
  ['img/buz-satosunun-sirri-boyama-p13.jpg', 'Evde, elinde kar küresi'],
  ['img/buz-satosunun-sirri-boyama-p14.jpg', 'Bir sonraki masalı sen yaz'],
  ['img/buz-satosunun-sirri-boyama-p15.jpg', 'Cevaplar']
];
const PAGES_BOYAMA_DUA = [
  ['img/sihirli-kutuphane-boyama-p01.jpg', 'Kapaktaki sahne, boyanmayı bekliyor'],
  ['img/sihirli-kutuphane-boyama-p02.jpg', 'Şifreli mesaj'],
  ['img/sihirli-kutuphane-boyama-p03.jpg', 'Masallar Kitabı açılıyor'],
  ['img/sihirli-kutuphane-boyama-p04.jpg', 'Kelime avı'],
  ['img/sihirli-kutuphane-boyama-p05.jpg', 'Konuşan kedi Mürekkep'],
  ['img/sihirli-kutuphane-boyama-p06.jpg', 'Harfli labirent'],
  ['img/sihirli-kutuphane-boyama-p07.jpg', 'Bulutların üstündeki köprü'],
  ['img/sihirli-kutuphane-boyama-p08.jpg', 'Bilmeceler'],
  ['img/sihirli-kutuphane-boyama-p09.jpg', 'Dev Toprak'],
  ['img/sihirli-kutuphane-boyama-p10.jpg', 'Sihirli kareler'],
  ['img/sihirli-kutuphane-boyama-p11.jpg', 'Taş aslan'],
  ['img/sihirli-kutuphane-boyama-p12.jpg', 'Masal bulmacası'],
  ['img/sihirli-kutuphane-boyama-p13.jpg', 'Sihirli Kütüphane'],
  ['img/sihirli-kutuphane-boyama-p14.jpg', 'Bir sonraki masalı sen yaz'],
  ['img/sihirli-kutuphane-boyama-p15.jpg', 'Cevaplar']
];
const SPREADS_NOEL = [
  ['img/noel-babaya-hediye-s1.jpg', 'Yılbaşı gecesi balkon kapısında minik bir ren geyiği'],
  ['img/noel-babaya-hediye-s2.jpg', 'Karlar Ülkesi: herkes başka bir hediye istiyor'],
  ['img/noel-babaya-hediye-s3.jpg', 'Noel Baba\'nın evinde bir ipucu: tozlu kutudaki ilk oyuncak'],
  ['img/noel-babaya-hediye-s4.jpg', 'Atölyede tamir: minik ren geyiği kendi çanını veriyor'],
  ['img/noel-babaya-hediye-s5.jpg', 'Çam süsleniyor: buz topları, ışıklar ve kocaman bir yıldız'],
  ['img/noel-babaya-hediye-s6.jpg', 'SÜRPRİZ! Noel Baba hayatındaki ilk hediyeyi açıyor'],
  ['img/noel-babaya-hediye-s7.jpg', 'Sabah yatakta: gümüş bir çan ve bir teşekkür notu']
];
const SPREADS_NOEL_KIZ = [
  ['img/noel-babaya-surpriz-kiz-s1.jpg', 'Yılbaşı gecesi balkon kapısında minik bir ren geyiği'],
  ['img/noel-babaya-surpriz-kiz-s2.jpg', 'Karlar Ülkesi: herkes başka bir hediye istiyor'],
  ['img/noel-babaya-surpriz-kiz-s3.jpg', 'Noel Baba\'nın evinde bir ipucu: tozlu kutudaki ilk oyuncak'],
  ['img/noel-babaya-surpriz-kiz-s4.jpg', 'Atölyede tamir: minik ren geyiği kendi çanını veriyor'],
  ['img/noel-babaya-surpriz-kiz-s5.jpg', 'Çam süsleniyor: buz topları, ışıklar ve kocaman bir yıldız'],
  ['img/noel-babaya-surpriz-kiz-s6.jpg', 'SÜRPRİZ! Noel Baba hayatındaki ilk hediyeyi açıyor'],
  ['img/noel-babaya-surpriz-kiz-s7.jpg', 'Sabah yatakta: gümüş bir çan ve bir teşekkür notu']
];
const SPREADS_DUNYADA_KIZ = [
  ['img/dunyada-yilbasi-kiz-s1.jpg', 'Saat 23.59: pencerede gökyüzünün en yeni yıldızı'],
  ['img/dunyada-yilbasi-kiz-s2.jpg', 'Filipinler: gece yarısı herkes zıplıyor'],
  ['img/dunyada-yilbasi-kiz-s3.jpg', 'Danimarka: sandalyeden yeni yıla atlayış'],
  ['img/dunyada-yilbasi-kiz-s4.jpg', 'İspanya: on iki çan, on iki üzüm'],
  ['img/dunyada-yilbasi-kiz-s5.jpg', 'Brezilya: beyaz giysiler ve yedi dalga'],
  ['img/dunyada-yilbasi-kiz-s6.jpg', 'Kolombiya: boş bavulla mahalle turu'],
  ['img/dunyada-yilbasi-kiz-s7.jpg', 'Evde: kapının eşiğinde kıpkırmızı bir nar']
];
const SPREADS_DUNYADA = [
  ['img/dunyada-yilbasi-s1.jpg', 'Saat 23.59: pencerede gökyüzünün en yeni yıldızı'],
  ['img/dunyada-yilbasi-s2.jpg', 'Filipinler: gece yarısı herkes zıplıyor'],
  ['img/dunyada-yilbasi-s3.jpg', 'Danimarka: sandalyeden yeni yıla atlayış'],
  ['img/dunyada-yilbasi-s4.jpg', 'İspanya: on iki çan, on iki üzüm'],
  ['img/dunyada-yilbasi-s5.jpg', 'Brezilya: beyaz giysiler ve yedi dalga'],
  ['img/dunyada-yilbasi-s6.jpg', 'Kolombiya: boş bavulla mahalle turu'],
  ['img/dunyada-yilbasi-s7.jpg', 'Evde: kapının eşiğinde kıpkırmızı bir nar']
];
const SPREADS_FLAMINGO = [
  ['img/kari-hic-gormemis-flamingo-s1.jpg', "Yılbaşı gecesi balkonda pembe bir misafir"],
  ['img/kari-hic-gormemis-flamingo-s2.jpg', "Atkı bitti, boyun bitmedi!"],
  ['img/kari-hic-gormemis-flamingo-s3.jpg', "Kızakla tepeden aşağı: vıııın!"],
  ['img/kari-hic-gormemis-flamingo-s4.jpg', "Kardan bir flamingo: tıpkı ikizi"],
  ['img/kari-hic-gormemis-flamingo-s5.jpg', "Buz pistinde balerin gibi dönen flamingo"],
  ['img/kari-hic-gormemis-flamingo-s6.jpg', "Gece yarısı tepede: Mutlu yıllar!"],
  ['img/kari-hic-gormemis-flamingo-s7.jpg', "Sabah: katlanmış atkı, pembe bir tüy ve bir resim"]
];
const SPREADS_FIL = [
  ['img/karla-oynayan-fil-yavrusu-s1.jpg', "Yılbaşı gecesi bahçede bir fil yavrusu"],
  ['img/karla-oynayan-fil-yavrusu-s2.jpg', "FUUUŞ! Hortumdan kar yağıyor"],
  ['img/karla-oynayan-fil-yavrusu-s3.jpg', "Kar tepesinden kızakla: vıııın!"],
  ['img/karla-oynayan-fil-yavrusu-s4.jpg', "Hortumun ucuyla çamın tepesine bir yıldız"],
  ['img/karla-oynayan-fil-yavrusu-s5.jpg', "Herkes fil yavrusunun sırtında, ormana doğru"],
  ['img/karla-oynayan-fil-yavrusu-s6.jpg', "Ay tepeye gelince: TURURUUU!"],
  ['img/karla-oynayan-fil-yavrusu-s7.jpg', "Sabah karda kocaman ayak izleri ve bir kalp"]
];
const SPREADS_ATATURK = [
  ['img/ataturkten-yeni-yil-dilegi-s1.jpg', "Yılbaşı gecesi: takvimin son yaprağı kâğıttan bir kuş oluyor"],
  ['img/ataturkten-yeni-yil-dilegi-s2.jpg', "Bursa, 1922: Atatürk'e bir gül"],
  ['img/ataturkten-yeni-yil-dilegi-s3.jpg', "Samsun, 1924: «Mürşit, yol gösteren demek»"],
  ['img/ataturkten-yeni-yil-dilegi-s4.jpg', "Ankara, 1926'nın son gecesi: karda kızak sevinci"],
  ['img/ataturkten-yeni-yil-dilegi-s5.jpg', "Kayseri, 1928: kara tahtada kendi adı"],
  ['img/ataturkten-yeni-yil-dilegi-s6.jpg', "1 Ocak 1929: balıkçıyla birlikte H-A-S-A-N"],
  ['img/ataturkten-yeni-yil-dilegi-s7.jpg', "Gece yarısı: yeni takvime ilk dilek"]
];
const SPREADS_ATATURK_KIZ = [
  ['img/ataturkten-yeni-yil-dilegi-kiz-s1.jpg', "Yılbaşı gecesi: takvimin son yaprağı kâğıttan bir kuş oluyor"],
  ['img/ataturkten-yeni-yil-dilegi-kiz-s2.jpg', "Bursa, 1922: Atatürk'e bir gül"],
  ['img/ataturkten-yeni-yil-dilegi-kiz-s3.jpg', "Samsun, 1924: «Mürşit, yol gösteren demek»"],
  ['img/ataturkten-yeni-yil-dilegi-kiz-s4.jpg', "Ankara, 1926'nın son gecesi: karda kızak sevinci"],
  ['img/ataturkten-yeni-yil-dilegi-kiz-s5.jpg', "Kayseri, 1928: kara tahtada kendi adı"],
  ['img/ataturkten-yeni-yil-dilegi-kiz-s6.jpg', "1 Ocak 1929: bir nineyle birlikte A-Y-Ş-E"],
  ['img/ataturkten-yeni-yil-dilegi-kiz-s7.jpg', "Gece yarısı: yeni takvime ilk dilek"]
];
const SPREADS_LAVIN = [
  ['img/deniz-kizi-kralligi-s1.jpg', 'Elif kumsalda deniz kabuğunu kulağına tutuyor'],
  ['img/deniz-kizi-kralligi-s2.jpg', 'Deniz kızı Mira dalgaların arasından çıkıyor'],
  ['img/deniz-kizi-kralligi-s3.jpg', 'Yan yan yürüyen yengeç ilk inciyi veriyor'],
  ['img/deniz-kizi-kralligi-s4.jpg', 'Bilge kaplumbağa ikinci inciyi sırtında taşıyor'],
  ['img/deniz-kizi-kralligi-s5.jpg', 'Parlayan balıklar mağaranın yolunu gösteriyor'],
  ['img/deniz-kizi-kralligi-s6.jpg', 'Elif ve Mira el ele üçüncü inciyi buluyor'],
  ['img/deniz-kizi-kralligi-s7.jpg', 'Deniz Kızı Krallığı’nda şenlik']
];

const SPREADS_BUZ = [
  ['img/buz-satosunun-sirri-s1.jpg', 'Asya kar küresini sallıyor, oda kar taneleriyle doluyor'],
  ['img/buz-satosunun-sirri-s2.jpg', 'Burnunu kaybeden kardan adam Kartopu ve geyik yavrusu Fındık'],
  ['img/buz-satosunun-sirri-s3.jpg', 'Fındık’a uzatılan elma ve açılan ikinci kapı'],
  ['img/buz-satosunun-sirri-s4.jpg', 'Donmuş bahçede atkıya sarılan minik kuş'],
  ['img/buz-satosunun-sirri-s5.jpg', 'Buz Kraliçesi’nin taht salonunda parlayan buz taşları'],
  ['img/buz-satosunun-sirri-s6.jpg', 'Kuzey ışıkları altında şatoda şenlik'],
  ['img/buz-satosunun-sirri-s7.jpg', 'Evde, kar küresindeki minik şato']
];
const SPREADS_DINO = [
  ['img/dinozorlarin-dogum-gunu-s1.jpg', 'Kerem dinozor kitabını açıyor, küçük yeşil dinozor göz kırpıyor'],
  ['img/dinozorlarin-dogum-gunu-s2.jpg', 'Yemyeşil ormanda küçük dinozor Fıstık ile tanışma'],
  ['img/dinozorlarin-dogum-gunu-s3.jpg', 'Sırtı dikenli dinozorun üstünden meyve toplamak'],
  ['img/dinozorlarin-dogum-gunu-s4.jpg', 'Kanatlı dinozor Rüzgâr ile vadinin üstünde uçuş'],
  ['img/dinozorlarin-dogum-gunu-s5.jpg', 'En küçük dinozor Minik ile yapraktan bir hediye'],
  ['img/dinozorlarin-dogum-gunu-s6.jpg', 'Koca Dede’ye sürpriz doğum günü partisi'],
  ['img/dinozorlarin-dogum-gunu-s7.jpg', 'Evde, elinde ışıl ışıl parlayan yaprak']
];

/* status: 'hazir' = can be ordered now, 'yakinda' = coming soon (interest list).
   book: a coloring book is sold only with its story book, as a Masal Seti */
const PRODUCTS = [
  { id: 'noel-babaya-surpriz-kiz', coverTitle: { box: [0, .22], sub: "ve Noel Baba'ya Sürpriz", font: 'sans', nameSize: 122, subSize: 33.5, block: 165, top: 12, fx: .87 }, aud: 'kiz', type: 'kitap', status: 'hazir', hero: 'Lina', title: "ve Noel Baba'ya Sürpriz",
    img: 'img/noel-babaya-surpriz-kiz-kapak.jpg', clean: 'img/noel-babaya-surpriz-kiz-temiz.jpg', alt: "Lina ve Noel Baba'ya Sürpriz kapağı: yeşil hediye kutusunu tutan kız, yanında Noel Baba, ren geyiği ve kutup hayvanları",
    short: "Herkese hediye getiren Noel Baba'ya ilk kez gizlice bir sürpriz hazırlayan bir kızın yılbaşı masalı.",   // one sentence for the cards
    desc: "Noel Baba herkese hediye getirir. Peki ona kim hediye verir? Hiç kimse! Yılbaşı gecesi kahramanımız en küçük ren geyiğiyle Karlar Ülkesi'ne uçar. Dostlarıyla birlikte Noel Baba'nın sırrını bulacak, çamını süsleyecek ve şafak sökmeden ona gizlice bir sürpriz hazırlayacak. Noel Baba ne diyecek? Sürprizin, dostluğun ve sevindirmenin masalı.",
    extra: [['img/noel-babaya-surpriz-kiz-arka.jpg', 'Arka kapak']], spreads: SPREADS_NOEL_KIZ },
  { id: 'ataturkten-yeni-yil-dilegi-kiz', coverTitle: { box: [0, .22], pre: "Atatürk'ten", post: 'İçin', sub: 'Yeni Yıl Dileği', font: 'sans', preSize: 41.5, nameSize: 72.6, subSize: 43.6, block: 186, top: 11, gap: 2.2, dx: 1.36, fx: .6 }, aud: 'kiz', type: 'kitap', status: 'hazir', pre: "Atatürk'ten", hero: 'Deniz', title: 'İçin Yeni Yıl Dileği',
    img: 'img/ataturkten-yeni-yil-dilegi-kiz-kapak.jpg', clean: 'img/ataturkten-yeni-yil-dilegi-kiz-temiz.jpg', alt: "Atatürk'ten Deniz İçin Yeni Yıl Dileği kapağı: ışıklı bir yılbaşı akşamında Atatürk, kâğıttan bir kuş tutan kızı omuzlarından kucaklıyor",
    short: "Kâğıttan bir kuşla takvimin eski sayfalarına uçup Atatürk'le tanışan bir kızın yılbaşı masalı.",   // one sentence for the cards
    desc: "Yılbaşı gecesi eski takvimin son yaprağı kâğıttan bir kuşa dönüşür ve kahramanımızı takvimin eski sayfalarına, Atatürk'ün yanına götürür: Bursa'da ona bir gül verir, Kayseri'de kara tahtaya kendi adını yazar, yeni yılın ilk gününde yaşlı bir nineye adını yazmayı öğretir… Yeni yıla öğrenerek ve öğrendiğini paylaşarak başlamanın masalı.",
    extra: [['img/ataturkten-yeni-yil-dilegi-kiz-arka.jpg', 'Arka kapak']], spreads: SPREADS_ATATURK_KIZ },
  { id: 'dunyada-yilbasi-kiz', coverTitle: { box: [0, .22], sub: 'ile Dünyada Yılbaşı', font: 'sans', nameSize: 122, subSize: 40, block: 165, top: 12, fx: .87 }, aud: 'kiz', type: 'kitap', status: 'hazir', hero: 'Melis', title: 'ile Dünyada Yılbaşı',
    img: 'img/dunyada-yilbasi-kiz-kapak.jpg', clean: 'img/dunyada-yilbasi-kiz-temiz.jpg', alt: 'Melis ile Dünyada Yılbaşı kapağı: uçan eski bir bavulun üstünde el sallayan kız, yanında minik bir yıldız, aşağıda gece şehirleri',
    short: 'Minik bir yıldızla bir gecede dünyayı dolaşıp her ülkede yeni yılı karşılayan bir kızın masalı.',   // one sentence for the cards
    desc: "Yılbaşı gecesi, saat 23.59. Gökyüzünün en yeni yıldızı bir soru sorar: «Yılbaşı ne demek?» Evdeki saat durur ve kahramanımız onunla yeni yılın peşinden dünyayı dolaşır: Filipinler'de zıplayan çocuklar, Danimarka'da sandalyeden yeni yıla bir atlayış, İspanya'da on iki üzüm, Brezilya'da yedi dalga, Kolombiya'da boş bir bavul... ve evde, kapının eşiğinde kıpkırmızı bir nar! Farklı gelenekler, aynı dilek: sevdiklerimiz mutlu olsun.",
    extra: [['img/dunyada-yilbasi-kiz-arka.jpg', 'Arka kapak']], spreads: SPREADS_DUNYADA_KIZ },
  { id: 'kari-hic-gormemis-flamingo', coverTitle: { box: [0, .22], sub: 've Karı Hiç Görmemiş Flamingo', font: 'sans', nameSize: 122, subSize: 25.5, block: 165, top: 12, fx: .87 }, aud: 'kiz', type: 'kitap', status: 'hazir', hero: 'Azra', title: 've Karı Hiç Görmemiş Flamingo',
    img: 'img/kari-hic-gormemis-flamingo-kapak.jpg', clean: 'img/kari-hic-gormemis-flamingo-temiz.jpg', alt: 'Azra ve Karı Hiç Görmemiş Flamingo kapağı: karlı balkonda atkılı pembe bir flamingoya sarılan gülen kız',
    short: 'Hayatında hiç kar görmemiş bir flamingoya karın bütün güzelliklerini gösteren bir kızın masalı.',   // one sentence for the cards
    desc: "Yılbaşı gecesi balkona pembe bir misafir konar: hayatında hiç kar görmemiş bir flamingo! Kahramanımız ona karın bütün güzelliklerini gösterir: kar tanelerini, kızağı, kardan bir flamingoyu, buz pistini ve gece yarısı ışıl ışıl parlayan şehri. Misafiri sıcacık karşılamanın ve dünyanın öbür ucunda bir dost bulmanın masalı.",
    extra: [['img/kari-hic-gormemis-flamingo-arka.jpg', 'Arka kapak']], spreads: SPREADS_FLAMINGO },
  { id: 'buz-satosunun-sirri', coverTitle: { box: [0, .25], sub: 've Buz Şatosunun Sırrı', font: 'sans', nameSize: 140, subSize: 41, block: 190, top: 14 }, aud: 'kiz', type: 'kitap', status: 'hazir', hero: 'Asya', title: 've Buz Şatosunun Sırrı',
    img: 'img/buz-satosunun-sirri-kapak.jpg', clean: 'img/buz-satosunun-sirri-temiz.jpg', alt: 'Asya ve Buz Şatosunun Sırrı kapağı: geyik yavrusu, kardan adam ve buz şatosu önünde gülümseyen kız',
    short: 'Kar küresinden çıkan bir buz şatosunda, küçük iyiliklerin büyük gücünü keşfeden bir kış macerası.',   // one sentence for the cards
    desc: 'Karlı bir akşam, masadaki kar küresi sallanınca kahramanımız kendini kapıları anahtarla açılmayan bir buz şatosunun önünde bulur. Burnunu kaybeden kardan adam Kartopu ve hep aç geyik yavrusu Fındık ile her kapının ardında bir sır bekler. Karşılık beklemeden yapılan küçük iyiliklerin büyük gücünü anlatan sıcacık bir kış masalı.',
    extra: [['img/buz-satosunun-sirri-arka.jpg', 'Arka kapak']], spreads: SPREADS_BUZ },
  { id: 'gokkusagi-unicornu', coverTitle: { box: [0, .2], sub: 've Gökkuşağı Unicornu', font: 'sans', nameSize: 122, subSize: 36, block: 165, top: 12, fx: .87 }, aud: 'kiz', type: 'kitap', status: 'hazir', hero: 'Ada', title: 've Gökkuşağı Unicornu',
    img: 'img/gokkusagi-unicornu-kapak.jpg', clean: 'img/gokkusagi-unicornu-temiz.jpg', alt: 'Ada ve Gökkuşağı Unicornu kapağı: gökkuşağı yeleli yavru unicorna yanak yanağa sarılan kız',
    short: 'Fırtınada düşen yavru unicornun gökkuşağını, her iyilikle bir renk ekleyerek geri getiren bir masal.',   // one sentence for the cards
    desc: 'Yağmurlu bir akşam kahramanımız balkonda ıslak bir yavru unicorn bulur. Fırtına onu gökkuşağından düşürmüş, boynuzu sönmüş, gökkuşağı kaybolmuş. Ama unicornun boynuzu iyilikle yanar: her iyilik bir renk! Kırmızı, turuncu, sarı... Gökkuşağı geri gelecek mi? İyiliğin, dostluğun ve renklerin masalı.',
    extra: [['img/gokkusagi-unicornu-arka.jpg', 'Arka kapak']], spreads: SPREADS_ADA },
  { id: 'sihirli-firca', coverTitle: { box: [0, .2], sub: 've Sihirli Fırça', font: 'sans', nameSize: 122, subSize: 40, block: 165, top: 12, fx: .87 }, aud: 'kiz', type: 'kitap', status: 'hazir', hero: 'Duru', title: 've Sihirli Fırça',
    img: 'img/sihirli-firca-kapak.jpg', clean: 'img/sihirli-firca-temiz.jpg', alt: 'Duru ve Sihirli Fırça kapağı: altın saplı fırçadan renkli boya kurdelesi akıtan kız ve kucağında tavşan',
    short: 'Çizdiği her şey canlanan sihirli bir fırçayla, renkleri kaybolan bir ülkeye renklerini geri veren bir yolculuk.',   // one sentence for the cards
    desc: 'Bir akşam kahramanımız penceresinde ağlayan gri bir kelebek bulur: ülkesinin bütün renkleri kaybolmuş! Altın saplı sihirli fırçayla ne çizerse canlanır: bir kapı, bir kayık, bir balon, upuzun bir kaydırak... Yolda bir tavşan, bir kirpi ve bir ayıcık da onlara katılır. Renkleri kim aldı? Paylaşmanın, dostluğun ve renklerin masalı.',
    extra: [['img/sihirli-firca-arka.jpg', 'Arka kapak']], spreads: SPREADS_FIRCA },
  { id: 'minik-pandalar', coverTitle: { box: [0, .27], sub: 've Minik Pandalar', font: 'sans', nameSize: 140, subSize: 46, block: 190, top: 14 }, aud: 'kiz', type: 'kitap', status: 'hazir', hero: 'Ela', title: 've Minik Pandalar',
    img: 'img/minik-pandalar-kapak.jpg', clean: 'img/minik-pandalar-temiz.jpg', alt: 'Ela ve Minik Pandalar kapağı: bambu ormanında kocaman bir karpuza sarılan kız ve üç minik panda',
    short: 'Üç minik pandayla kaçan kocaman bir karpuzun peşinde, kahkahalarla dolu bir bambu ormanı şenliği.',   // one sentence for the cards
    desc: 'Bambu ormanında şenlik var: kahramanımız ve üç minik panda, herkes yesin diye kocaman bir karpuz götürüyor. Ama karpuz kaçıyor! Yokuş aşağı, taştan taşa, kütüğün içinden... Bir kovalamaca, bir sürü kahkaha ve paylaşınca büyüyen bir şenliğin masalı.',
    extra: [['img/minik-pandalar-arka.jpg', 'Arka kapak']], spreads: SPREADS_PANDA },
  { id: 'sihirli-kutuphane', coverTitle: { box: [0, .27], sub: 've Sihirli Kütüphane', font: 'script', nameSize: 141, subSize: 29, block: 166, top: 10, glow: 4.3, gold: 1.5 }, aud: 'kiz', type: 'kitap', status: 'hazir', hero: 'Zeynep', title: 've Sihirli Kütüphane',
    img: 'img/sihirli-kutuphane-kapak.jpg', clean: 'img/sihirli-kutuphane-temiz.jpg', alt: 'Zeynep ve Sihirli Kütüphane kapağı: parlayan bir kitap tutan kız ve kedi',
    short: 'Tozlu bir kitabın içinde, sonları kaybolmuş masalları cesaretiyle tamamlayan bir kütüphane macerası.',   // one sentence for the cards
    desc: 'Yağmurlu bir öğleden sonra, okul kütüphanesinde tozlu bir kitap açılır ve kahramanımız kendini sonları kaybolmuş masalların içinde bulur. Korkan küçük bir şövalye, yalnız bir dev ve yüz yıldır bekleyen bir taş aslan: hepsinin masalı onun yardımını bekliyor. Cesaretin, iyiliğin, dürüstlüğün ve kendine inanmanın masalı.',
    extra: [['img/sihirli-kutuphane-arka.jpg', 'Arka kapak']], spreads: SPREADS_DUA },
  { id: 'deniz-kizi-kralligi', coverTitle: { box: [0, .25], sub: 've Deniz Kızı Krallığı', font: 'script', nameSize: 116, subSize: 24, block: 136, top: 11, glow: 3.5, gold: 1.2 }, aud: 'kiz', type: 'kitap', status: 'hazir', hero: 'Elif', title: 've Deniz Kızı Krallığı',
    img: 'img/deniz-kizi-kralligi-kapak.jpg', clean: 'img/deniz-kizi-kralligi-temiz.jpg', alt: 'Elif ve Deniz Kızı Krallığı kapağı: parlayan deniz kabuğu tutan kız ve deniz kızı',
    short: 'Küçük deniz kızı Mira’yla, krallığın kaybolan üç incisini aramak için denizin derinliklerine bir yolculuk.',   // one sentence for the cards
    desc: 'Bir yaz sabahı kumsalda bulunan deniz kabuğu kulağa bir şarkı fısıldar ve kahramanımız kendini dalgaların altında bulur. Küçük deniz kızı Mira, yan yan yürüyen yengeç ve bilge kaplumbağayla birlikte, krallığın kaybolan üç incisini aramak için denizin derinliklerine yolculuk başlar. Dostluğun ve cesaretin parıl parıl bir deniz masalı.',
    extra: [['img/deniz-kizi-kralligi-arka.jpg', 'Arka kapak']], spreads: SPREADS_LAVIN },
  { id: 'noel-babaya-hediye', coverTitle: { box: [0, .22], sub: "ve Noel Baba'ya Sürpriz", font: 'sans', nameSize: 122, subSize: 33.5, block: 165, top: 12, fx: .87 }, aud: 'erkek', type: 'kitap', status: 'hazir', hero: 'Edis', title: "ve Noel Baba'ya Sürpriz",
    img: 'img/noel-babaya-hediye-kapak.jpg', clean: 'img/noel-babaya-hediye-temiz.jpg', alt: "Edis ve Noel Baba'ya Sürpriz kapağı: yeşil hediye kutusunu tutan çocuk, yanında Noel Baba, ren geyiği ve kutup hayvanları",
    short: "Herkese hediye getiren Noel Baba'ya ilk kez gizlice bir sürpriz hazırlayan bir çocuğun yılbaşı masalı.",   // one sentence for the cards
    desc: "Noel Baba herkese hediye getirir. Peki ona kim hediye verir? Hiç kimse! Yılbaşı gecesi kahramanımız en küçük ren geyiğiyle Karlar Ülkesi'ne uçar. Dostlarıyla birlikte Noel Baba'nın sırrını bulacak, çamını süsleyecek ve şafak sökmeden ona gizlice bir sürpriz hazırlayacak. Noel Baba ne diyecek? Sürprizin, dostluğun ve sevindirmenin masalı.",
    extra: [['img/noel-babaya-hediye-arka.jpg', 'Arka kapak']], spreads: SPREADS_NOEL },
  { id: 'ataturkten-yeni-yil-dilegi', coverTitle: { box: [0, .22], pre: "Atatürk'ten", post: 'İçin', sub: 'Yeni Yıl Dileği', font: 'sans', preSize: 41.5, nameSize: 72.6, subSize: 43.6, block: 186, top: 11, gap: 2.2, dx: 1.36, fx: .6 }, aud: 'erkek', type: 'kitap', status: 'hazir', pre: "Atatürk'ten", hero: 'Atlas', title: 'İçin Yeni Yıl Dileği',
    img: 'img/ataturkten-yeni-yil-dilegi-kapak.jpg', clean: 'img/ataturkten-yeni-yil-dilegi-temiz.jpg', alt: "Atatürk'ten Atlas İçin Yeni Yıl Dileği kapağı: ışıklı bir yılbaşı akşamında Atatürk, kâğıttan bir kuş tutan çocuğu omuzlarından kucaklıyor",
    short: "Kâğıttan bir kuşla takvimin eski sayfalarına uçup Atatürk'le tanışan bir çocuğun yılbaşı masalı.",   // one sentence for the cards
    desc: "Yılbaşı gecesi eski takvimin son yaprağı kâğıttan bir kuşa dönüşür ve kahramanımızı takvimin eski sayfalarına, Atatürk'ün yanına götürür: Bursa'da ona bir gül verir, Kayseri'de kara tahtaya kendi adını yazar, yeni yılın ilk gününde bir balıkçıya adını yazmayı öğretir… Yeni yıla öğrenerek ve öğrendiğini paylaşarak başlamanın masalı.",
    extra: [['img/ataturkten-yeni-yil-dilegi-arka.jpg', 'Arka kapak']], spreads: SPREADS_ATATURK },
  { id: 'dunyada-yilbasi', coverTitle: { box: [0, .22], sub: 'ile Dünyada Yılbaşı', font: 'sans', nameSize: 122, subSize: 40, block: 165, top: 12, fx: .87 }, aud: 'erkek', type: 'kitap', status: 'hazir', hero: 'Can', title: 'ile Dünyada Yılbaşı',
    img: 'img/dunyada-yilbasi-kapak.jpg', clean: 'img/dunyada-yilbasi-temiz.jpg', alt: 'Can ile Dünyada Yılbaşı kapağı: uçan eski bir bavulun üstünde el sallayan çocuk, yanında minik bir yıldız, aşağıda gece şehirleri',
    short: 'Minik bir yıldızla bir gecede dünyayı dolaşıp her ülkede yeni yılı karşılayan bir çocuğun masalı.',   // one sentence for the cards
    desc: "Yılbaşı gecesi, saat 23.59. Gökyüzünün en yeni yıldızı bir soru sorar: «Yılbaşı ne demek?» Evdeki saat durur ve kahramanımız onunla yeni yılın peşinden dünyayı dolaşır: Filipinler'de zıplayan çocuklar, Danimarka'da sandalyeden yeni yıla bir atlayış, İspanya'da on iki üzüm, Brezilya'da yedi dalga, Kolombiya'da boş bir bavul... ve evde, kapının eşiğinde kıpkırmızı bir nar! Farklı gelenekler, aynı dilek: sevdiklerimiz mutlu olsun.",
    extra: [['img/dunyada-yilbasi-arka.jpg', 'Arka kapak']], spreads: SPREADS_DUNYADA },
  { id: 'karla-oynayan-fil-yavrusu', coverTitle: { box: [0, .22], sub: 've Karla Oynayan Fil Yavrusu', font: 'sans', nameSize: 122, subSize: 27, block: 165, top: 12, fx: .87 }, aud: 'erkek', type: 'kitap', status: 'hazir', hero: 'Batu', title: 've Karla Oynayan Fil Yavrusu',
    img: 'img/karla-oynayan-fil-yavrusu-kapak.jpg', clean: 'img/karla-oynayan-fil-yavrusu-temiz.jpg', alt: 'Batu ve Karla Oynayan Fil Yavrusu kapağı: karlı bahçede hortumuyla gülen çocuğa sarılan sevimli bir fil yavrusu',
    short: "Afrika'dan gelen bir fil yavrusuyla karda oynayan bir çocuğun masalı.",   // one sentence for the cards
    desc: "Yılbaşı gecesi bahçede bir sürpriz: Afrika'dan gelen, hayatında hiç kar görmemiş bir fil yavrusu! Kahramanımız ve yeni dostu hortumdan kar yağdırır, kocaman bir kar tepesinden kayar, çama yıldız takar ve ormandaki şenliğe herkesi sırtında taşır. Kocaman ama yumuşacık bir kalbin ve gerçek gücün ne demek olduğunu anlatan bir masal.",
    extra: [['img/karla-oynayan-fil-yavrusu-arka.jpg', 'Arka kapak']], spreads: SPREADS_FIL },
  { id: 'dinozorlarin-dogum-gunu', coverTitle: { box: [0, .23], sub: 've Dinozorların Doğum Günü', font: 'sans', nameSize: 140, subSize: 31, block: 190, top: 14 }, aud: 'erkek', type: 'kitap', status: 'hazir', hero: 'Kerem', title: 've Dinozorların Doğum Günü',
    img: 'img/dinozorlarin-dogum-gunu-kapak.jpg', clean: 'img/dinozorlarin-dogum-gunu-temiz.jpg', alt: 'Kerem ve Dinozorların Doğum Günü kapağı: pasta tutan çocuk ve yavru dinozorlar',
    short: 'Yemyeşil bir ormanda, yüz yaşına giren Koca Dede’ye dinozor arkadaşlarıyla hazırlanan sürpriz bir parti.',   // one sentence for the cards
    desc: 'Bir akşam dinozor kitabının sayfasındaki küçük dinozor göz kırpar ve kahramanımız kendini yemyeşil bir ormanda bulur. Koca Dede yüz yaşına giriyor; Fıstık, Rüzgâr ve Minik ile birlikte ona sürpriz bir parti hazırlanır. Paylaşınca büyüyen mutluluğun masalı.',
    extra: [['img/dinozorlarin-dogum-gunu-arka.jpg', 'Arka kapak']], spreads: SPREADS_DINO },
  { id: 'kayip-ay-isigi', coverTitle: { box: [0, .17], sub: 've Kayıp Ay Işığı', font: 'sans', nameSize: 122, subSize: 40, block: 165, top: 12, fx: .87 }, aud: 'erkek', type: 'kitap', status: 'hazir', hero: 'Ege', title: 've Kayıp Ay Işığı',
    img: 'img/kayip-ay-isigi-kapak.jpg', clean: 'img/kayip-ay-isigi-temiz.jpg', alt: 'Ege ve Kayıp Ay Işığı kapağı: astronot kıyafetli çocuk, gülümseyen Ay ve küçük yıldız',
    short: 'Kaybolan Ay’ı bulmak için oyuncak bir roketle Ay’ın karanlık tarafına cesur bir uzay yolculuğu.',   // one sentence for the cards
    desc: 'Bir gece Ay kaybolur ve dünyanın her yerinde çocuklar korkulu rüyalar görmeye başlar. Penceredeki oyuncak roket gerçek bir uzay gemisine dönüşünce kahramanımız, küçük bir yıldızla birlikte Ay’ın karanlık tarafına cesur bir yolculuğa çıkar. Cesaretin, iyiliğin ve kendine inanmanın masalı.',
    extra: [['img/kayip-ay-isigi-arka.jpg', 'Arka kapak']], spreads: SPREADS_AY },
  { id: 'buyuk-yaris', coverTitle: { box: [0, .26], sub: 've Büyük Yarış', font: 'sans', nameSize: 123, subSize: 43, block: 180, top: 13, fx: .87 }, aud: 'erkek', type: 'kitap', status: 'hazir', hero: 'Poyraz', title: 've Büyük Yarış',
    img: 'img/buyuk-yaris-kapak.jpg', clean: 'img/buyuk-yaris-temiz.jpg', alt: 'Poyraz ve Büyük Yarış kapağı: yarış tulumlu çocuk, kırmızı spor araba ve start çizgisindeki robotlar',
    short: 'Neon ışıklı bir şehirde robotlarla yarışılan, turbonun yalnızca iyiliklerle dolduğu Büyük Yarış.',   // one sentence for the cards
    desc: 'Bir akşam raftaki oyuncak kırmızı araba vınlar, farları yanıp söner ve kocaman, gerçek bir spor arabaya dönüşür. Kahramanımız, neon ışıklı bir şehirde robotlarla Büyük Yarış’a katılır. Ama bu yarışta en hızlı olmak yetmez: Kıvılcım’ın altın turbosu yalnızca iyiliklerle dolar. İyiliğin, dostluğun ve cesaretin masalı.',
    extra: [['img/buyuk-yaris-arka.jpg', 'Arka kapak']], spreads: SPREADS_YARIS },
  { id: 'denizi-kurtariyor', coverTitle: { box: [0, .23], sub: 'Denizi Kurtarıyor', font: 'sans', nameSize: 125, subSize: 41, block: 170, top: 13, fx: .87 }, aud: 'erkek', type: 'kitap', status: 'hazir', hero: 'Mert', title: 'Denizi Kurtarıyor',
    img: 'img/denizi-kurtariyor-kapak.jpg', clean: 'img/denizi-kurtariyor-temiz.jpg', alt: 'Mert Denizi Kurtarıyor kapağı: sarı denizaltının lombozundan sarkan çocuk yavru balinaya sarılıyor',
    short: 'Yavru balina Köpük’ü evine kavuşturmak için Mavi Koy’u temizleyen bir deniz macerası.',   // one sentence for the cards
    desc: 'Bir akşam raftaki oyuncak sarı denizaltı mavi mavi parlar ve büyür. Kahramanımız denizin altında, evinin yolunu kaybetmiş yavru balina Köpük’ü bulur. Ama Köpük’ün evi Mavi Koy çöple dolmuştur. Birlikte temizlerlerse anne balina yavrusunu bulabilir mi? Doğayı korumanın, iyiliğin ve dostluğun masalı.',
    extra: [['img/denizi-kurtariyor-arka.jpg', 'Arka kapak']], spreads: SPREADS_BALINA },
  { id: 'kaybolan-minik-aslan', coverTitle: { box: [0, .22], sub: 've Kaybolan Minik Aslan', font: 'sans', nameSize: 124, subSize: 34, block: 168, top: 12.4, fx: .87 }, aud: 'erkek', type: 'kitap', status: 'hazir', hero: 'Emir', title: 've Kaybolan Minik Aslan',
    img: 'img/kaybolan-minik-aslan-kapak.jpg', clean: 'img/kaybolan-minik-aslan-temiz.jpg', alt: 'Emir ve Kaybolan Minik Aslan kapağı: futbol kalesinin önünde topuyla oturan çocuk ve yanağını ona yaslayan minik aslan',
    short: 'Kaybolan minik aslanı takımının büyük maçına yetiştiren bir yolculuk.',   // one sentence for the cards
    desc: 'Bütün gece süren fırtınanın sabahında kahramanımız, top sepetinde ağlayan minik bir aslan bulur. Akşam aslancığın takımının büyük maçı vardır, ama köyü çok uzaktadır. Gelincik yollarından, mısır tarlalarından ve rüzgârlı tepelerden geçen bir yolculuk: arkadaşını asla yarı yolda bırakmamanın masalı.',
    extra: [['img/kaybolan-minik-aslan-arka.jpg', 'Arka kapak']], spreads: SPREADS_ASLAN },

  { id: 'deniz-kizi-kralligi-boyama', book: 'deniz-kizi-kralligi', coverTitle: { box: [0, .215], sub: 've Deniz Kızı Krallığı' }, aud: 'kiz', type: 'boyama', status: 'hazir', hero: 'Elif', title: 've Deniz Kızı Krallığı',
    img: 'img/deniz-kizi-kralligi-boyama-kapak.jpg', alt: 'Elif ve Deniz Kızı Krallığı boyama ve etkinlik kitabının kapağı',
    desc: '«Masalın kahramanı sensin, renkleri de sen seç!» 8 boyama sayfası ve 7 etkinlik: dalgalar, labirent, sayma, eşini bulma, farklı olanı bulma, noktaları birleştirme ve kendi resmin.',
    extra: [['img/deniz-kizi-kralligi-boyama-ornek.jpg', 'Örnek sayfalar: renkli kitaptan sahneler'], ['img/deniz-kizi-kralligi-boyama-arka.jpg', 'Arka kapak']], pages: PAGES_BOYAMA_LAVIN },
  { id: 'sihirli-kutuphane-boyama', book: 'sihirli-kutuphane', coverTitle: { box: [.015, .235], sub: 've Sihirli Kütüphane' }, aud: 'kiz', type: 'boyama', status: 'hazir', hero: 'Zeynep', title: 've Sihirli Kütüphane',
    img: 'img/sihirli-kutuphane-boyama-kapak.jpg', alt: 'Zeynep ve Sihirli Kütüphane boyama ve etkinlik kitabının kapağı',
    desc: '«Masalın kahramanı sensin, renkleri de sen seç!» 7 boyama sayfası ve 7 etkinlik: şifreli mesaj, kelime avı, harfli labirent, bilmeceler, sihirli kareler, masal bulmacası ve kendi masalını yazacağın bir sayfa.',
    extra: [['img/sihirli-kutuphane-boyama-ornek.jpg', 'Örnek sayfalar: renkli kitaptan sahneler'], ['img/sihirli-kutuphane-boyama-arka.jpg', 'Arka kapak']], pages: PAGES_BOYAMA_DUA },
  { id: 'buz-satosunun-sirri-boyama', book: 'buz-satosunun-sirri', coverTitle: { box: [0, .29], sub: 've Buz Şatosunun Sırrı' }, aud: 'kiz', type: 'boyama', status: 'hazir', hero: 'Asya', title: 've Buz Şatosunun Sırrı',
    img: 'img/buz-satosunun-sirri-boyama-kapak.jpg', alt: 'Asya ve Buz Şatosunun Sırrı boyama ve etkinlik kitabının kapağı',
    desc: '«Masalın kahramanı sensin, renkleri de sen seç!» 7 boyama sayfası ve 7 etkinlik: şifreli mesaj, kelime avı, harfli labirent, bilmeceler, sihirli kareler, masal bulmacası ve kendi masalını yazacağın bir sayfa.',
    extra: [['img/buz-satosunun-sirri-boyama-ornek.jpg', 'Örnek sayfalar: renkli kitaptan sahneler'], ['img/buz-satosunun-sirri-boyama-arka.jpg', 'Arka kapak']], pages: PAGES_BOYAMA_BUZ },
  { id: 'minik-pandalar-boyama', book: 'minik-pandalar', coverTitle: { box: [0, .27], sub: 've Minik Pandalar' }, aud: 'kiz', type: 'boyama', status: 'hazir', hero: 'Ela', title: 've Minik Pandalar',
    img: 'img/minik-pandalar-boyama-kapak.jpg', alt: 'Ela ve Minik Pandalar boyama ve etkinlik kitabının kapağı',
    desc: '«Masalın kahramanı sensin, renkleri de sen seç!» 8 boyama sayfası ve 7 etkinlik: yollar, labirent, sayma, eşini bulma, farklı olanı bulma, noktaları birleştirme ve kendi resmin.',
    extra: [['img/minik-pandalar-boyama-ornek.jpg', 'Örnek sayfalar: renkli kitaptan sahneler'], ['img/minik-pandalar-boyama-arka.jpg', 'Arka kapak']], pages: PAGES_BOYAMA_PANDA },
  { id: 'dinozorlarin-dogum-gunu-boyama', book: 'dinozorlarin-dogum-gunu', coverTitle: { box: [0, .215], sub: 've Dinozorların Doğum Günü' }, aud: 'erkek', type: 'boyama', status: 'hazir', hero: 'Kerem', title: 've Dinozorların Doğum Günü',
    img: 'img/dinozorlarin-dogum-gunu-boyama-kapak.jpg', alt: 'Kerem ve Dinozorların Doğum Günü boyama ve etkinlik kitabının kapağı',
    desc: '«Masalın kahramanı sensin, renkleri de sen seç!» 8 boyama sayfası ve 7 etkinlik: yollar, labirent, sayma, eşini bulma, farklı olanı bulma, noktaları birleştirme ve kendi resmin.',
    extra: [['img/dinozorlarin-dogum-gunu-boyama-ornek.jpg', 'Örnek sayfalar: renkli kitaptan sahneler'], ['img/dinozorlarin-dogum-gunu-boyama-arka.jpg', 'Arka kapak']], pages: PAGES_BOYAMA_DINO }
];

const GIFT_SVG = '<svg viewBox="0 0 64 64"><rect x="10" y="26" width="44" height="30" rx="2" fill="#6b1d2a" stroke="#e2b56b" stroke-width="1.2"/><rect x="7" y="19" width="50" height="9" rx="1.5" fill="#7d2534" stroke="#e2b56b" stroke-width="1.2"/><rect x="29" y="19" width="6" height="37" fill="#e2b56b"/><path d="M32 19c-6-9-15-8-13-2 1 3 7 3 13 2zM32 19c6-9 15-8 13-2-1 3-7 3-13 2z" fill="none" stroke="#e2b56b" stroke-width="1.6"/><circle cx="32" cy="40" r="6" fill="#8d2e3d" stroke="#f4dfb3" stroke-width="1"/><path d="M32 43.4c-1.9-1.6-3.3-2.7-3.3-4a1.7 1.7 0 0 1 3.3-.6 1.7 1.7 0 0 1 3.3.6c0 1.3-1.4 2.4-3.3 4z" fill="#f4dfb3"/></svg>';
const CART_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a1 1 0 0 1-1 .8H7.2a1 1 0 0 1-1-.8z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/></svg>';
const ARCH_SVG = '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M3 26 V52 C15 49 26 50 32 55 C38 50 49 49 61 52 V26 Z" fill="var(--gold, #e2b56b)" opacity=".6"/><path d="M6 23 V48 C15 45 26 46 32 51 C38 46 49 45 58 48 V23 Z" fill="var(--gold-pale, #f4dfb3)" stroke="var(--ink, #160a0c)" stroke-width="1.2"/><path d="M32 26 C26 12 9 11 8 23 C8 33 22 40 32 49 C42 40 56 33 56 23 C55 11 38 12 32 26 Z" fill="var(--gold, #e2b56b)" stroke="var(--ink, #160a0c)" stroke-width="1.6" stroke-linejoin="round"/><path d="M32 26 V48 M14 22 C18 20 23 21 27 24 M14 27.5 C18 25.5 23 26.5 27 29.5 M50 22 C46 20 41 21 37 24 M50 27.5 C46 25.5 41 26.5 37 29.5" fill="none" stroke="var(--ink, #160a0c)" stroke-width="1.4" stroke-linecap="round"/></svg>';   // the Masaliya mark: an open book whose pages make a heart

const NAV = [
  ['urunler.html', 'Ürünlerimiz'],   // 17.11: back to «Ürünlerimiz» — the page now shows the book, the puzzle and the gift box
  ['nasil.html', 'Nasıl Hazırlanır?'],
  ['siparis.html', 'Sipariş Takibi']
];
const NAV_ALL = [...NAV, ['gizlilik.html', 'Gizlilik'], ['sss.html', 'SSS']];
// pages that count as "Ürünlerimiz" in the menu
const IN_PRODUCTS = ['urunler.html', 'kizlar.html', 'erkekler.html', 'yetiskinler.html', 'urun.html'];
const isCurrent = (h, cur) => h === cur || (h === 'urunler.html' && IN_PRODUCTS.includes(cur));
// the WhatsApp mark (17.11, her choice A): a white speech bubble with a handset, on WhatsApp green
const WA_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 4.2A11.6 11.6 0 0 0 6.1 21.8L4.6 27.4l5.8-1.5A11.6 11.6 0 1 0 16 4.2z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M11.6 10.4c.3-.6.6-.6.9-.6h.7c.2 0 .5 0 .7.6l1 2.3c.1.3 0 .6-.1.8l-.7.9c-.2.2-.2.4 0 .7.5.9 1.2 1.7 2 2.4.8.6 1.6 1 2.4 1.3.3.1.5 0 .7-.2l.9-1.1c.2-.3.5-.3.8-.2l2.2 1c.3.2.5.3.5.5 0 .4-.1 1.4-.8 2-.7.6-1.6.9-2.3.9-1 0-3.1-.6-5.1-2.4-2.3-2-3.3-4.5-3.4-5.4-.1-.9.3-2 .7-2.5z" fill="currentColor"/></svg>';
// the corner flag's mark (17.11, her choice 1): WhatsApp's own logo — the official glyph (Simple Icons, CC0) in white on the green disc —
// with a fine gold ring around it, so it reads as WhatsApp at once and belongs to the burgundy-and-gold flag
const WA_FLAG_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true"><defs><linearGradient id="wa-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4dfb3"/><stop offset=".5" stop-color="#e2b56b"/><stop offset="1" stop-color="#a87a35"/></linearGradient></defs><circle cx="16" cy="16" r="15.2" fill="#25D366" stroke="url(#wa-gold)" stroke-width="1.6"/><path transform="translate(16 16) scale(.74) translate(-12 -12)" fill="#fff" d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
function waLink(text) { return WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text || 'Merhaba Masaliya, bilgi almak istiyorum.')}` : '#whatsapp'; }

const thumb = src => src.replace('img/', 'img/t/');
const blurred = src => src.replace('img/', 'img/b/');   // the cover, small and already blurred: the ground of a row card (17.11)
// a cover in WebP at the size the place needs (17.11, «hızlandırma»): 'c' 450 px for the small row cards, 'w' 800 px for the big ones
// and the book page; anything that is not a cover stays as it is
const coverSrc = (src, kind) => kind && /^img\/[^/]+-kapak\.jpg$/.test(src) ? src.replace('img/', `img/${kind}/`).replace(/\.jpg$/, '.webp') : src;
// old phones without WebP: the original JPEG
const jpgBack = src => `data-src0="${src}" onerror="this.onerror=null;this.src=this.dataset.src0"`;
// phones get the medium copy of a page (img/m/); zooming in always shows the full size
const pageSrc = src => matchMedia('(max-width: 760px)').matches ? src.replace('img/', 'img/m/') : src;
const NUM_TR = new Intl.NumberFormat('tr-TR');   // made once: toLocaleString made a new formatter for every price (17.11, «hızlandırma»)
const fmt = n => NUM_TR.format(n) + ' TL';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = s => s ? s.split(' ').map(w => w.charAt(0).toLocaleUpperCase('tr-TR') + w.slice(1)).join(' ') : s;
const here = () => location.pathname.split('/').pop() || 'index.html';

function fullTitle(p, name) {
  if (!p.hero) return esc(p.title);
  return `${p.pre ? esc(p.pre) + ' ' : ''}<span class="ad">${esc(cap(name) || p.hero)}</span> ${esc(p.title)}`;   // pre: a name inside the title (18.11)
}
function priceLine(p) {
  if (p.status !== 'hazir') return 'Yakında';
  if (p.book) return 'Yalnızca masal kitabıyla, Masal Seti içinde';
  const pr = PRICES[p.type];
  if (p.type === 'kitap' && pr && pr.hard) return `Sert Kapak ${fmt(pr.hard)}${pr.digital ? ` · Dijital ${fmt(pr.digital)}` : ''}`;
  const known = pr ? Object.values(pr).filter(Boolean) : [];
  return known.length ? fmt(Math.min(...known)) : 'Fiyat yakında';
}

/* ---------- Gold paper-cut heroes: girls, boys, adults (home page 3D scene, Ürünlerimiz page) ---------- */
// the heroes on the home page and on Ürünlerimiz, without hidden collections
const shownHeroes = () => HEROES.filter(h => h.soon || !(h.aud && AUDIENCES[h.aud].hidden));
const HEROES = [
  { href: 'kizlar.html', jewel: ['#7d3442', '#521a26', '#24090f'], ink: ['#b83a4b', '#6b1d2a'], parts: [
    ['c', 60, 31, 7.5], ['p', 'M66 27 l-5 -3.5 v7z M66 27 l5 -3.5 v7z'], ['c', 60, 47, 14],
    ['p', 'M46 44 q-5 18 3 28 q3 -8 5 -18z M74 44 q5 18 -3 28 q-3 -8 -5 -18z'], ['r', 56, 58, 8, 8],
    ['p', 'M47 66 h26 l16 58 q-29 8 -58 0z'], ['p', 'M50 55 h20 v13 h-20z'], ['s', 'M50 70 q-9 13 -11.5 30', 6.6], ['c', 49.5, 69.5, 5], ['c', 70.5, 69.5, 5], ['p', 'M75.8 77.8 L93.4 57.8 C96.2 54.9 91.8 50.6 89.0 53.4 L69.2 71.2z'],   // 17.11, her words «eski kollar daha orantılıydı»: one tapered arm, wide at the shoulder, raised as before
    ['s', 'M91 55 l7 -17', 2.4], ['p', 'M99 30 l2.4 5.6 6 .6 -4.6 4 1.4 6 -5.2 -3.2 -5.2 3.2 1.4 -6 -4.6 -4 6 -.6z'],
    ['r', 51, 124, 6, 18], ['r', 63, 124, 6, 18], ['e', 53, 143, 6, 3], ['e', 67, 143, 6, 3]] },   // 17.11, her words «kolu ayrık… silüet olsun»: arms as rounded strokes out of round shoulders, the hair one mass down to the dress
  { href: 'erkekler.html', jewel: ['#3c4a73', '#232c4d', '#0d1020'], ink: ['#4a63ad', '#1c2550'], parts: [
    ['p', 'M49 66 q-22 26 -30 66 q18 -6 40 -8z'], ['c', 60, 46, 14],
    ['p', 'M45 42 q2 -14 16 -15 q4 -6 9 -2 q-1 3 -3 4 q8 3 8 13 q-6 -6 -14 -6 q-8 0 -16 6z'], ['r', 56, 57, 8, 8],
    ['p', 'M44 71 q0 -6 7 -6 h18 q7 0 7 6 v44 h-32z'], ['p', 'M44 112 h32 v5 h-32z'], ['s', 'M49 71 q-6 13 -6.5 29', 6.6],
    ['p', 'M75.8 78.8 L92.0 62.8 C95.4 59.9 90.9 54.7 87.6 57.6 L69.2 71.2z'], ['s', 'M89 59 l14 -30', 3.2], ['p', 'M84 56 l12 6 -1.6 3 -12 -6z'],
    ['r', 50, 117, 7, 25], ['r', 63, 117, 7, 25], ['e', 52, 143, 6.5, 3], ['e', 68, 143, 6.5, 3]] },
  { href: 'yetiskinler.html', aud: 'yetiskin', soon: true, jewel: ['#3a6458', '#1f3f37', '#0a1a17'], ink: ['#3f7d68', '#173326'], parts: [
    // two grown-ups hand in hand (everyday clothes, not a bride and groom)
    // her: long hair, a dress to the knee
    ['p', 'M30 44 q-3 -20 12 -20 q15 0 12 20 q2 14 -3 22 q-1 -10 -3 -15 h-12 q-2 5 -3 15 q-5 -8 -3 -22z'], ['c', 42, 40, 10.5], ['r', 39, 50, 6, 7],
    ['p', 'M33 57 h18 l9 58 q-18 5 -36 0z'], ['p', 'M34 61 q-8 14 -8 30 l4.5 0 q1 -12 7 -21z'], ['p', 'M49 60 l13 31 -4 2.4 -12.5 -28z'],
    ['r', 36, 114, 4.5, 26], ['r', 44, 114, 4.5, 26], ['e', 38.5, 141, 5, 2.6], ['e', 47, 141, 5, 2.6],
    // him: short hair, jacket and trousers
    ['c', 81, 37, 11], ['p', 'M70 35 q0 -13 11 -13 q11 0 11 12 q-5 -5 -11 -5 q-6 0 -11 6z'], ['r', 78, 47, 6, 7],
    ['p', 'M68 54 h26 l2 52 h-30z'], ['p', 'M93 58 q7 14 6 31 l-5 0 q0 -14 -5 -24z'], ['p', 'M70 58 l-9 33 4 1.6 10 -31z'],
    ['r', 70, 105, 8.5, 36], ['r', 83, 105, 8.5, 36], ['e', 73, 142, 6.5, 3], ['e', 89, 142, 6.5, 3],
    // the joined hands
    ['c', 61.5, 93, 3.4]] }
];
// picked = the window just tapped (17.11): a light ivory window, the figure in the window's own colour
// layer: 'all' (the whole card), 'bg' (window and frame without the figure), 'fig' (only the figure, on a transparent card) — for the jump on a tap
function drawHeroCard(h, W = 512, H = 704, picked = false, layer = 'all', k = 3.15) {   // k: the figure's size (17.11: taller windows, larger figures)
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), m = 14, R = (W - 2 * m) / 2;
  const arch = new Path2D(); arch.moveTo(m, H - m); arch.lineTo(m, m + R); arch.arc(W / 2, m + R, R, Math.PI, 0); arch.lineTo(W - m, H - m); arch.closePath();
  x.save(); x.clip(arch);
  if (layer !== 'fig') {
  const g = x.createRadialGradient(W / 2, H * .42, 10, W / 2, H * .45, H * .7);
  const bg = picked ? ['#fffaf0', '#f5e6c8', '#dcc49a'] : h.jewel;
  g.addColorStop(0, bg[0]); g.addColorStop(.45, bg[1]); g.addColorStop(1, bg[2]);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  let s = 5; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  // velvet nap: fine dark and light fibres, a few faint stars
  for (let i = 0; i < 2600; i++) { x.fillStyle = r() < .5 ? 'rgba(255,240,220,.025)' : (picked ? 'rgba(120,80,30,.03)' : 'rgba(0,0,0,.08)'); x.fillRect(r() * W, r() * H, 1 + r() * 2, 1); }
  for (let i = 0; i < 26; i++) { x.fillStyle = picked ? `rgba(201,150,76,${.2 + r() * .3})` : `rgba(240,215,170,${.15 + r() * .3})`; x.beginPath(); x.arc(r() * W, r() * H * .6, .5 + r() * 1.1, 0, 6.283); x.fill(); }
  const vign = x.createRadialGradient(W / 2, H * .5, W * .2, W / 2, H * .5, H * .75);
  vign.addColorStop(0, 'rgba(0,0,0,0)'); vign.addColorStop(1, picked ? 'rgba(120,80,30,.18)' : 'rgba(0,0,0,.45)');
  x.fillStyle = vign; x.fillRect(0, 0, W, H);
  }
  // the figure in gold
  if (layer !== 'bg') {
  const ox = W / 2 - 60 * k, oy = H - m - 160 * k - 18;
  // 17.11, her words «stick figür gibi… çizgilerini yok etsek»: every part used to cast its own little shadow on the others, which drew
  // seams (hair over head, arm over body, belt, cape); now the parts are drawn together on their own layer, as one silhouette, and
  // the pressed-foil shadow goes once around the whole figure
  const main = x, layerC = document.createElement('canvas'); layerC.width = W; layerC.height = H;
  { const x = layerC.getContext('2d');
  x.translate(ox, oy); x.scale(k, k);
  const gold = x.createLinearGradient(0, 10, 0, 150);
  if (picked && h.ink) { gold.addColorStop(0, h.ink[0]); gold.addColorStop(1, h.ink[1]); }
  else { gold.addColorStop(0, '#f1dcae'); gold.addColorStop(.5, '#d4a960'); gold.addColorStop(1, '#a1742f'); }
  x.fillStyle = gold; x.strokeStyle = gold; x.lineCap = 'round';
  for (const p of h.parts) {
    if (p[0] === 'c') { x.beginPath(); x.arc(p[1], p[2], p[3], 0, 6.283); x.fill(); }
    else if (p[0] === 'e') { x.beginPath(); x.ellipse(p[1], p[2], p[3], p[4], 0, 0, 6.283); x.fill(); }
    else if (p[0] === 'r') { x.fillRect(p[1], p[2], p[3], p[4]); }
    else if (p[0] === 's') { x.lineWidth = p[2]; x.stroke(new Path2D(p[1])); }
    else x.fill(new Path2D(p[1]));
  }
  }
  main.shadowColor = picked ? 'rgba(80,40,20,.25)' : 'rgba(0,0,0,.45)'; main.shadowBlur = 3 * k / 3.15; main.shadowOffsetY = 1.5 * k / 3.15;   // pressed foil, not a glow
  main.drawImage(layerC, 0, 0); main.shadowColor = 'transparent';
  }
  if (h.soon && layer !== 'fig') {
    // not open yet (17.11): like an unexplored part of a map in a game — a dark veil with drifting mist, the figures only faintly seen
    x.setTransform(1, 0, 0, 1, 0, 0); x.shadowColor = 'transparent';
    x.fillStyle = 'rgba(4,6,6,.88)'; x.fillRect(0, 0, W, H);   // 17.11: darker (.64 → .88), her words «daha da mı karartsak»
    let f = 11; const fr = () => (f = (f * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 10; i++) {
      const fx = fr() * W, fy = H * (.2 + fr() * .8), rr = 70 + fr() * 150, fg = x.createRadialGradient(fx, fy, 0, fx, fy, rr);
      fg.addColorStop(0, 'rgba(150,168,160,.11)'); fg.addColorStop(1, 'rgba(150,168,160,0)'); x.fillStyle = fg; x.fillRect(0, 0, W, H);
    }
    // not open yet (17.11, her words «çok yakında ifadesini sevmedim… kaldırsak mı?»): no words; a small faint gold padlock low in the
    // window, under the figures' feet (a tap on the window shows a short note, see index.html)
    x.setTransform(1, 0, 0, 1, 0, 0); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 6; x.shadowOffsetY = 1;
    const lx = W / 2, ly = H - m - 40, lc = 'rgba(232,205,150,.5)';
    x.strokeStyle = lc; x.lineWidth = 5; x.lineCap = 'round';
    x.beginPath(); x.moveTo(lx - 12, ly - 14); x.lineTo(lx - 12, ly - 24); x.arc(lx, ly - 24, 12, Math.PI, 0); x.lineTo(lx + 12, ly - 14); x.stroke();
    x.fillStyle = lc; x.beginPath(); x.roundRect ? x.roundRect(lx - 20, ly - 15, 40, 30, 5) : x.rect(lx - 20, ly - 15, 40, 30); x.fill();
    x.shadowColor = 'transparent'; x.fillStyle = 'rgba(10,14,12,.75)'; x.beginPath(); x.arc(lx, ly - 3, 4, 0, 6.283); x.fill(); x.fillRect(lx - 1.6, ly - 1, 3.2, 8);
  }
  x.restore();
  if (layer === 'fig') return c;
  // double gold frame (the closed window's frame is dimmer, so it does not invite a tap, 17.11)
  x.strokeStyle = h.soon ? 'rgba(207,164,97,.45)' : '#cfa461'; x.lineWidth = 4; x.stroke(arch);
  // no inner line any more (17.11, her words «iç çerçeve çizgisini beğenmedim, karmaşık göstermiş metni»): the name has the arch to itself
  return c;
}


/* ---------- Which product this page shows ----------
   Each product has its own page (e.g. dua.html, built by tools/build-pages.js) that names it in
   <body data-product>. The old urun.html#id addresses still work and forward to the new page. */
const productId = () => document.body.dataset.product || location.hash.slice(1);
// addresses used before products were named after their stories
const OLD_IDS = { dua: 'sihirli-kutuphane', lavin: 'deniz-kizi-kralligi', 'boyama-lavin': 'deniz-kizi-kralligi-boyama', 'boyama-dua': 'sihirli-kutuphane-boyama' };
const currentProduct = () => { const id = productId(); return PRODUCTS.find(x => x.id === (OLD_IDS[id] || id)); };
const productHref = p => `${p.id}.html`;

/* ---------- Back button target ---------- */
function backHref() {
  if (document.body.dataset.page === 'urun') {
    const p = currentProduct() || PRODUCTS[0];
    return `${AUDIENCES[p.aud].page}#${p.aud === 'yetiskin' ? p.occ : TYPES[p.type].tab}`;
  }
  if (AUDIENCES[document.body.dataset.page]) return 'urunler.html';   // a collection: back to the three choices
  return './';   // home (17.11: no «#sec» in the address any more)
}

/* ---------- Header, menu, footer ---------- */
function renderChrome() {
  const cur = here();
  const head = document.getElementById('site-head');
  if (head) {
    head.className = 'site-head';
    head.innerHTML = `<div class="wrap">
      <div class="head-left">
        <a class="back" id="back" href="${backHref()}"><span aria-hidden="true">←</span> Geri dön</a>
        <a class="brand" href="./" aria-label="Masaliya ana sayfa">${ARCH_SVG}<span>MASALİYA</span></a>
      </div>
      <nav class="nav" aria-label="Ana menü">${NAV.map(([h, t]) => `<a href="${h}"${isCurrent(h, cur) ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
      <div class="head-right">
        <a class="cart-link" href="sepet.html" aria-label="Sepetim">${CART_SVG}<span class="cart-count" data-cart-count hidden></span></a>
        <a class="btn head-cta" href="urunler.html">Masalını Seç</a>
        <button class="menu-btn" type="button" data-open-menu>Menü</button>
      </div>
    </div>`;
  }
  // WhatsApp concierge: since 17.11 (her choice) a floating flag only on the home page, beside the seal on the first screen; on the
  // other pages it sat over the book cards — there the footer link, and on a book page a line under the order buttons
  if (document.body.dataset.page === 'home') {
    const wa = document.createElement('a');
    wa.className = 'wa'; wa.href = waLink(); wa.target = WHATSAPP ? '_blank' : ''; wa.rel = 'noopener';
    wa.setAttribute('aria-label', 'WhatsApp’tan danışmanınıza yazın'); wa.title = 'WhatsApp’tan danışmanınıza yazın';
    wa.innerHTML = WA_FLAG_SVG;
    document.body.appendChild(wa);
    let waTick = 0;
    // the home page's first screen (17.11, her words «mühür hizasından çıksa»): the flag sits level with the psychologist's seal; once
    // the visitor heads down to the books it glides to its corner, the same place as on every other page
    const seal = document.body.dataset.page === 'home' && document.querySelector('.psy-seal');
    const waLift = () => {
      if (!seal) return;
      // measured from the flag's resting place (bottom right), not its current one, which may be mid-glide
      const s = seal.getBoundingClientRect(), h = wa.offsetHeight, rest = innerHeight - (parseFloat(getComputedStyle(wa).bottom) || 0) - h;
      if (!s.height || s.top + scrollY > innerHeight) { wa.style.setProperty('--wa-lift', '0px'); return; }
      wa.style.setProperty('--wa-lift', `${Math.round(s.top + scrollY + s.height / 2 - h / 2 - rest)}px`);
    };
    const waPlace = () => {
      waTick = 0;
      // her words: over the books it goes all the way in; once the books panel has passed (from «3 fotoğraf» down to the end) it comes
      // out again — so it hides exactly while the books panel runs behind it
      if (seal) {
        // 17.11, her choice: when the page is pulled down past its top (the iPhone's stretch), the flag goes down with the page and
        // comes back with it, so it never leaves the seal's side (Safari reports the pull as a negative scroll position)
        wa.style.setProperty('--wa-pull', `${Math.round(Math.max(0, -scrollY))}px`);
        wa.classList.toggle('wa-up', wa.style.getPropertyValue('--wa-lift') !== '0px');
        // 17.11, her words «scroll down yaptıkça responsive olarak»: the flag goes into the edge step by step with the finger (no timed
        // animation): out while the books panel is 140 px or more below it, all the way in once the panel reaches it, and out again,
        // step by step, as the panel's end passes it
        const f = wa.getBoundingClientRect(), hb = document.querySelector('.hb-box'), h = hb && hb.getBoundingClientRect();
        const cl = v => Math.max(0, Math.min(1, v)), ease = v => v * v * (3 - 2 * v);
        const pin = h ? ease(Math.min(cl((f.bottom + 140 - h.top) / 140), cl((h.bottom - f.top + 100) / (f.height + 100)))) : 0;
        wa.style.setProperty('--wa-in', pin.toFixed(3)); wa.classList.toggle('wa-away', pin > .6);
      }
      const bar = document.getElementById('buybar'), barUp = bar && !bar.classList.contains('away') && !bar.classList.contains('hold') && getComputedStyle(bar).display !== 'none';
      wa.style.bottom = barUp ? `${bar.offsetHeight + 14}px` : '';
      const r = wa.getBoundingClientRect();
      const hit = [...document.querySelectorAll('.buy-actions, #pay-btn, .slots .slot')]   /* and the photo boxes (17.11): never over «3 · Gülen yüz» */.some(el => { const b = el.getBoundingClientRect(); return b.height && b.left < r.right + 8 && b.right > r.left - 8 && b.top < r.bottom + 8 && b.bottom > r.top - 8; });
      wa.classList.toggle('wa-off', hit);
    };
    const waSoon = () => { if (!waTick) waTick = requestAnimationFrame(waPlace); };
    addEventListener('scroll', waSoon, { passive: true }); addEventListener('resize', () => { waLift(); waSoon(); });
    document.addEventListener('transitionend', e => { if (e.target.id === 'buybar') waSoon(); });
    waLift(); waPlace();
    // 17.11, her words «site açıldığında aşağıdan yukarı geliyor… sabit gelsin»: the flag is in its place beside the seal from the start;
    // when the page finishes loading (pictures, fonts) and the seal settles, the flag follows it at once, never gliding
    // until the seal's place is known the flag stays out of sight, then it simply appears there (no movement); every later
    // re-measure (pictures, fonts) moves it without any glide
    const waShow = () => { waLift(); waPlace(); if (!seal || wa.style.getPropertyValue('--wa-lift') !== '0px' || document.readyState === 'complete') wa.classList.remove('wa-wait'); };
    if (seal) { wa.classList.add('wa-wait', 'wa-still'); addEventListener('scroll', () => wa.classList.remove('wa-still'), { once: true, passive: true }); }
    waShow(); requestAnimationFrame(waShow);
    addEventListener('load', waShow);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(waShow);
    setTimeout(waPlace, 300);
  }
  document.addEventListener('click', e => {
    const w = e.target.closest('a[href="#whatsapp"]');
    if (!w) return;
    e.preventDefault();
    if (WHATSAPP) { window.open(waLink(), '_blank', 'noopener'); return; }
    let t = document.getElementById('wa-toast');
    if (!t) { t = document.createElement('div'); t.id = 'wa-toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = 'WhatsApp hattımız çok yakında burada olacak.';
    t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 3200);
  });
  // "Geri dön" returns to the page the visitor actually came from on this site
  const back = document.getElementById('back');
  if (back) back.addEventListener('click', e => {
    let fromHere = false;
    try { fromHere = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (err) {}
    if (fromHere && history.length > 1) { e.preventDefault(); history.back(); }
  });
  const menu = document.createElement('div');
  menu.className = 'menu'; menu.id = 'menu'; menu.hidden = true;
  menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', 'Menü');
  const mark = h => (isCurrent(h, cur) && h !== 'urunler.html') || h === cur ? ' aria-current="page"' : '';
  menu.innerHTML = `<button class="btn ghost close" type="button" data-close-menu>Kapat</button>
    <nav><a href="./"${cur === 'index.html' || cur === '' ? ' aria-current="page"' : ''}>Ana Sayfa</a>
      <a href="urunler.html"${mark('urunler.html')}>Ürünlerimiz</a>
      <div class="menu-sub">${Object.values(AUDIENCES).filter(a => !a.hidden).map(a => `<a href="${a.page}"${a.page === cur ? ' aria-current="page"' : ''}>${a.name}</a>`).join('')}</div>
      ${NAV_ALL.slice(1).map(([h, t]) => `<a href="${h}"${mark(h)}>${t}</a>`).join('')}
      <a href="sepet.html"${cur === 'sepet.html' ? ' aria-current="page"' : ''}>Sepetim <span class="cart-count" data-cart-count hidden></span></a></nav>`;
  document.body.appendChild(menu);
  let opener = null;
  const closeMenu = () => { if (menu.hidden) return; menu.hidden = true; document.body.style.overflow = ''; if (opener) opener.focus(); };
  document.addEventListener('click', e => {
    const o = e.target.closest('[data-open-menu]');
    if (o) { opener = o; menu.hidden = false; document.body.style.overflow = 'hidden'; menu.querySelector('nav a').focus(); }
    if (e.target.closest('[data-close-menu]') || (e.target.closest('#menu a'))) closeMenu();
  });
  document.addEventListener('keydown', e => {
    if (menu.hidden) return;
    if (e.key === 'Escape') closeMenu();
    if (e.key === 'Tab') {   // keep keyboard focus inside the open menu
      const f = [...menu.querySelectorAll('a, button')], first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  const foot = document.getElementById('site-foot');
  if (foot) {
    foot.className = 'site-foot';
    foot.innerHTML = `<div class="wrap">
      <a class="brand" href="./">${ARCH_SVG}<span>MASALİYA</span></a>
      <nav aria-label="Alt menü">${[...NAV_ALL, ['mesafeli-satis.html', 'Satış Sözleşmesi'], ['kvkk.html', 'KVKK']].map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}</nav>
      <a class="foot-wa" href="${waLink()}"${WHATSAPP ? ' target="_blank" rel="noopener"' : ''}>${WA_SVG} WhatsApp’tan özel danışmanınıza yazın</a>
      <p>Kişiye özel masal kitapları · masaliya.com</p>
      <p>© 2026 Masaliya</p>
    </div>`;
  }
}

/* ---------- Product card ---------- */
/* tale titles never run to a third line (16.11, her words «Masal isimleri 3 satır olmasın… her zaman 2 satıra sığdır»):
   a title that would take three lines gets a slightly smaller font, step by step, until it fits two */
function fitTitles() {
  // the home rows' titles («Kız Çocukları Masalları», 17.11): one size for both, as large as fits on one line next to the medallion
  // and «Tümü»; on a wide screen the CSS size
  const heads = [...document.querySelectorAll('.row-head')].filter(h => h.offsetParent);
  if (heads.length) {
    const ts = heads.map(h => h.querySelector('h3')); ts.forEach(t => { t.style.fontSize = ''; });
    let k = 1;
    heads.forEach((h, i) => { const over = h.scrollWidth - h.clientWidth, w = ts[i].getBoundingClientRect().width; if (over > 0 && w) k = Math.min(k, (w - over - 2) / w); });
    if (k < 1) ts.forEach(t => { t.style.fontSize = (parseFloat(getComputedStyle(t).fontSize) * k).toFixed(2) + 'px'; });
  }
  const lines = h => { const cs = getComputedStyle(h); const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.1; return (h.getBoundingClientRect().height - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - parseFloat(cs.borderTopWidth) - parseFloat(cs.borderBottomWidth)) / lh; };
  // the largest size (from the CSS size down) at which the title keeps to `max` lines; 2.5 = two lines plus rounding, a third line is 3
  const fit = (h, max) => { let fs = parseFloat(getComputedStyle(h).fontSize), n = 0; while (lines(h) > max && n++ < 40) { fs *= .96; h.style.fontSize = fs.toFixed(2) + 'px'; } return fs; };
  // the book page title: as large as it can be in two lines
  document.querySelectorAll('#p-title').forEach(h => { h.style.fontSize = ''; if (h.offsetParent) fit(h, 2.5); });
  // the cards (17.11, her «hepsi aynı büyüklükte» and «A»): ONE size for every title on the page, as large as the titles allow in
  // two lines; the single longest title, if it would have to be far smaller than the CSS size to stay in two lines (below 62 % of
  // it: Kerem ve Dinozorların Doğum Günü), takes three lines at that size instead of making all the others small
  const copies = [...document.querySelectorAll('.card.book[data-copy] h3')];
  const cards = [...document.querySelectorAll('.card.book:not([data-copy]) h3')].filter(h => { h.style.fontSize = ''; return h.offsetParent; });
  copies.forEach(h => { h.style.fontSize = ''; });
  if (cards.length) {
    const base = parseFloat(getComputedStyle(cards[0]).fontSize), floor = base * .62;
    const lim = h => 2.5;   // two lines everywhere; the single longest title may take a third (17.11: the row cards too, with Fraunces small capitals)
    const fits = cards.map(h => { const f = fit(h, lim(h)); h.style.fontSize = ''; return f; });
    // only the one longest title may take a third line (and only when it would otherwise be far smaller): all the rest keep to two
    const sorted = [...fits].sort((x, y) => x - y);
    let S = sorted.length > 1 && (sorted[0] < floor || sorted[0] < sorted[1] * .85) ? sorted[1] : sorted[0], n = 0;   // or far smaller than the next one (17.11)
    const set = () => cards.concat(copies).forEach(h => { h.style.fontSize = S.toFixed(2) + 'px'; });
    set();
    while (cards.some(h => lines(h) > lim(h) + 1) && n++ < 20) { S *= .96; set(); }   // never more than one line over
  }
  // phones (17.11): a card's summary keeps to three lines, so the cover reaches the button line; rather a slightly
  // smaller font than a cut sentence (down to 11.5 px; below that the line clamp cuts it)
  document.querySelectorAll('.card.book > p').forEach(p => {
    p.style.fontSize = '';
    if (!p.offsetParent || getComputedStyle(p).webkitLineClamp === 'none') return;
    let fs = parseFloat(getComputedStyle(p).fontSize), n = 0;
    while (p.scrollHeight > p.clientHeight + 1 && fs > 11.5 && n++ < 12) { fs *= .96; p.style.fontSize = fs.toFixed(2) + 'px'; }
  });
}
// small capitals by hand (17.11): every run of lower-case letters goes into <span class="sc">, which CSS shows in capitals a little
// smaller; with lang="tr" the capitals are Turkish (i → İ, ı → I) in every browser
function smallCaps(el) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [];
  while (walk.nextNode()) if (!walk.currentNode.parentNode.closest('.sc')) nodes.push(walk.currentNode);   // twice on one title changes nothing
  nodes.forEach(n => {
    const parts = n.data.split(/([a-zçğıöşüâîû]+)/);
    if (parts.length < 2) return;
    const frag = document.createDocumentFragment();
    parts.forEach((t, i) => { if (!t) return; if (i % 2) { const sp = document.createElement('span'); sp.className = 'sc'; sp.textContent = t; frag.appendChild(sp); } else frag.appendChild(document.createTextNode(t)); });
    n.replaceWith(frag);
  });
}
// the markup of a swipe row of book cards (17.11): the home rows, the collection pages, «Diğer masallarımız»
function rowHTML(list, label, cls = '') {
  return `<div class="row-wrap"><div class="book-row${cls ? ' ' + cls : ''}" role="group" tabindex="0" aria-label="${esc(label)}">${list.map((b, i) => card(b, true, /\bbig\b/.test(cls) ? 'w' : 'c', i < 3)).join('')}</div><button class="row-arrow prev" type="button" aria-label="Önceki masallar">‹</button><button class="row-arrow next" type="button" aria-label="Sonraki masallar">›</button></div>
        <div class="row-dots" aria-hidden="true"></div>`;
}
// the book cards in a grid (17.11): the cover 450 px on a phone (two in a row), 800 px on a computer (three in a row)
function gridHTML(list) { return `<div class="book-grid">${list.map(b => card(b, true, 'cw')).join('')}</div>`; }
// each row card's ground is its own cover (a small copy), blurred; the titles in hand-made small capitals (17.11)
function litCards(root) {
  root.querySelectorAll(':is(.book-row, .book-grid) .card').forEach(c => { const im = c.querySelector('.visual img'); if (im) c.style.setProperty('--cover', `url("${blurred(im.dataset.src0 || im.getAttribute('src'))}")`); });
  root.querySelectorAll(':is(.book-row, .book-grid) .card.book h3').forEach(smallCaps);
  // the sharp cover fades in over the blurred one once it has arrived (17.11)
  root.querySelectorAll('.card.book .visual img').forEach(im => { const on = () => im.classList.add('in'); if (im.complete && im.naturalWidth) on(); else { im.addEventListener('load', on, { once: true }); im.addEventListener('error', on, { once: true }); } });
}
// a swipe row of books (17.11): the dots follow the scroll, the arrows (computer) move it by a screenful; a row that fits needs neither
function rowNav(w, endless = true) {   // endless: false = a row that ends (the empty cart, 17.11)
  const row = w.querySelector('.book-row'), dots = w.nextElementSibling, prev = w.querySelector('.prev'), next = w.querySelector('.next');
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = () => { const c = row.querySelector('.card'); return c ? c.getBoundingClientRect().width + (parseFloat(getComputedStyle(row).columnGap) || 0) : row.clientWidth; };
  // the row never ends (17.11, her «bu karusel hiçbir zaman bitmesin, başa dönsün»): the books are there three times in a row and
  // the view stays on the middle copy; when it drifts into the first or the last copy it is moved by one copy, with no visible jump
  const orig = [...row.children], n0 = orig.length;
  let loop = false;
  const setW = () => n0 * step();
  const makeLoop = () => {
    if (!endless || loop || n0 < 2 || row.scrollWidth - row.clientWidth < 4) return;
    const copy = () => orig.map(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); k.querySelectorAll('a, button').forEach(a => a.tabIndex = -1); k.dataset.copy = '1'; return k; });
    row.prepend(...copy()); row.append(...copy());
    loop = true; w.classList.add('loop');
    row.scrollLeft += setW();
  };
  const wrap = () => {
    if (!loop || row.classList.contains('dragging')) return;
    const W = setW();
    if (row.scrollLeft < W * .5) row.scrollLeft += W;
    else if (row.scrollLeft > W * 1.5) row.scrollLeft -= W;
  };
  const update = () => {
    const max = row.scrollWidth - row.clientWidth, s = step();
    if (loop) {
      // one dot per book; the arrows always work
      const at = ((Math.round(row.scrollLeft / s) % n0) + n0) % n0;
      if (dots && dots.children.length !== n0) dots.innerHTML = '<i></i>'.repeat(n0);
      if (dots) [...dots.children].forEach((d, i) => d.classList.toggle('on', i === at));
      prev.disabled = next.disabled = false; w.classList.remove('fits');
      return;
    }
    const n = max > 2 ? Math.round(max / s) + 1 : 1, at = Math.min(n - 1, Math.round(row.scrollLeft / s));
    w.classList.toggle('fits', n < 2);
    if (dots && dots.children.length !== n) dots.innerHTML = '<i></i>'.repeat(n);
    if (dots) [...dots.children].forEach((d, i) => d.classList.toggle('on', i === at));
    prev.disabled = row.scrollLeft < 4; next.disabled = row.scrollLeft > max - 4;
  };
  // 17.11, her words «çok yavaş kayıyor»: the browser's own smooth scroll, with snapping, took half a second or more and could
  // settle late; now a quick 0.32 s glide of our own, snapping off while it runs and back on at the end
  let glide = 0;
  const go = d => {
    wrap(); const s = step(), dist = d * Math.max(s, Math.floor(row.clientWidth / s) * s);
    if (reduce()) { row.scrollLeft += dist; return; }
    cancelAnimationFrame(glide);
    const from = row.scrollLeft, to = Math.max(0, Math.min(row.scrollWidth - row.clientWidth, from + dist)), t0 = performance.now(), dur = 320;
    row.style.scrollSnapType = 'none';
    const tick = now => { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3); row.scrollLeft = from + (to - from) * e;
      if (k < 1) glide = requestAnimationFrame(tick); else { row.style.scrollSnapType = ''; glide = 0; } };
    glide = requestAnimationFrame(tick);
  };
  prev.addEventListener('click', () => go(-1)); next.addEventListener('click', () => go(1));
  // with a mouse the row can also be dragged sideways (17.11, her «desktopta da mouse ile kaydırma»); a drag does not open a book
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let x0 = 0, s0 = 0, moved = false, down = false;
    row.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button !== 0) return; wrap(); down = true; moved = false; x0 = e.clientX; s0 = row.scrollLeft; });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - x0;
      if (!moved && Math.abs(dx) > 5) { moved = true; row.classList.add('dragging'); }
      if (moved) { row.scrollLeft = s0 - dx; e.preventDefault(); }
    });
    addEventListener('pointerup', () => {
      if (!down) return; down = false;
      if (!moved) return;
      row.classList.remove('dragging');
      // settle on the nearest card
      const s = step(), to = Math.round(row.scrollLeft / s) * s;
      row.scrollTo({ left: to, behavior: reduce() ? 'auto' : 'smooth' });
    });
    row.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    row.addEventListener('dragstart', e => e.preventDefault());
  }
  // the move back to the middle copy is made once the row has come to rest (a finger may still be on it while it scrolls)
  let raf = 0, rest = 0, touching = false;
  row.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  row.addEventListener('touchend', () => { touching = false; clearTimeout(rest); rest = setTimeout(() => { if (!touching) wrap(); }, 160); }, { passive: true });
  row.addEventListener('scroll', () => {
    cancelAnimationFrame(raf); raf = requestAnimationFrame(update);
    clearTimeout(rest); rest = setTimeout(() => { if (!touching) wrap(); }, 160);
  }, { passive: true });
  const relayout = () => { const was = loop ? (row.scrollLeft % setW()) : 0; makeLoop(); if (loop) { row.scrollLeft = setW() + was; } update(); };
  addEventListener('resize', relayout); if (document.fonts) document.fonts.ready.then(relayout);
  update();
  // made once the page has opened and the phone is idle (17.11, «hız»): the rows are below the first screen
  const later = window.requestIdleCallback ? f => requestIdleCallback(f, { timeout: 1500 }) : f => setTimeout(f, 200);
  const start = () => later(() => { makeLoop(); update(); });
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
}
let fitTimer;
addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitTitles, 120); });
if (document.fonts) document.fonts.ready.then(() => fitTitles());
// a tap anywhere on a book card (cover, title, summary) opens the book, as the button does (17.11); a swipe of a row is no tap,
// links and buttons inside keep their own; Ctrl/Cmd or the middle button open a new tab
document.addEventListener('click', e => {
  const c = e.target.closest && e.target.closest('.card');
  if (!c || e.defaultPrevented || e.target.closest('a, button, input, label, select, textarea')) return;
  const a = c.querySelector('a.card-cta'); if (!a) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey) window.open(a.href, '_blank'); else location.href = a.href;
});
document.addEventListener('auxclick', e => {
  const c = e.button === 1 && e.target.closest && e.target.closest('.card'); if (!c || e.target.closest('a')) return;
  const a = c.querySelector('a.card-cta'); if (a) window.open(a.href, '_blank');
});
function card(p, withPrice = false, size = '', eager = false) {
  const set = size === 'cw' && coverSrc(p.img, 'c') !== p.img ? ` srcset="${coverSrc(p.img, 'c')} 450w, ${coverSrc(p.img, 'w')} 800w" sizes="(max-width: 720px) 38vw, 360px"` : '';
  const visual = `<img src="${coverSrc(p.img, size === 'cw' ? 'c' : size)}"${set} ${set ? jpgBack(p.img).replace('this.src=', "this.removeAttribute('srcset');this.src=") : jpgBack(p.img)} alt="${esc(p.alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;   // the first books of a home row load with the page (17.11)
  const kind = p.aud === 'yetiskin' ? OCCASIONS[p.occ] : TYPES[p.type].one;
  // 17.11, her words «sadece İncele Sipariş ver butonu tıklanabilir olsun»: a card with the button is a plain frame and only the
  // button is a link; a card without a button stays one link as before
  const cta = p.status === 'hazir' && !p.book, tag = cta ? 'div' : 'a';
  return `<${tag} class="card${p.type === 'kitap' ? ' book' : ''}${p.aud ? ' aud-' + p.aud : ''}"${cta ? '' : ` href="${productHref(p)}"`}>
    <div class="visual">${p.status === 'yakinda' ? '<span class="badge">Yakında</span>' : ''}${visual}</div>
    ${p.type === 'kitap' ? '' : `<div class="meta"><span>${kind}</span></div>`}
    <h3>${fullTitle(p)}${p.type !== 'kitap' && p.aud !== 'yetiskin' ? `<small class="t-kind">${TYPES[p.type].one}</small>` : ''}</h3>
    <p>${esc(p.short || p.desc)}</p>
    ${cta ? `<a class="btn card-cta" href="${productHref(p)}">İncele<span class="cta-plus" aria-hidden="true">+</span>Sipariş ver</a>` : ''}
  </${tag}>`;
}

/* ---------- Collection page (kizlar / erkekler / yetiskinler) ---------- */
function renderCollection(aud) {
  const tabsEl = document.getElementById('tabs'), grid = document.getElementById('grid');
  if (!PRODUCTS.some(p => p.aud === aud && p.status === 'hazir')) {
    tabsEl.hidden = true;
    grid.className = 'waitlist';
    grid.innerHTML = `<div class="panel">
        <p class="eyebrow">Atölyede hazırlanıyor</p>
        <h2>Yetişkinler için masallar çok yakında</h2>
        <p class="lede">Çiftler, büyükanne ve büyükbabalar, bütün aile ve doğum günleri için kişiye özel kitaplar hazırlıyoruz. İlk kitaplar hazır olduğunda size haber verelim.</p>
        <ul class="chips">${Object.values(OCCASIONS).map(o => `<li>${o}</li>`).join('')}</ul>
        <form class="inline-form" id="wait"><label for="wait-email" hidden>E-posta</label><input id="wait-email" type="email" required placeholder="E-posta adresiniz"><button class="btn" type="submit">Haber Ver</button></form>
        <p class="form-note" id="wait-note" aria-live="polite"></p>
      </div>`;
    document.getElementById('wait').addEventListener('submit', e => { e.preventDefault(); document.getElementById('wait-note').textContent = 'Önizleme sürümü: haber listesi site yayına alınırken bağlanacak.'; });
    return;
  }
  const isAdult = aud === 'yetiskin';
  const filters = isAdult
    ? [['hepsi', 'Hepsi'], ...Object.entries(OCCASIONS)]
    : Object.entries(TYPES).filter(([k]) => k !== 'boyama' || SELL.boyama).map(([, t]) => [t.tab, t.label || t.name]);
  const items = PRODUCTS.filter(p => p.aud === aud && onSale(p));
  // the page keeps an empty line for the prices, so filling it moves nothing
  const pnOld = document.getElementById('price-note');
  if (!isAdult && PRICES.kitap.hard && !(pnOld && pnOld.innerHTML.trim())) {
    const pn = pnOld || document.createElement('p'); pn.id = 'price-note'; pn.className = 'price-note';
    // 17.11, her words: no «Ücretsiz kargo» here; «Sert kapak – basılı» so it reads as the printed book next to the digital one
    pn.innerHTML = `<span>Basılı Sert Kapak <b>${fmt(PRICES.kitap.hard)}</b></span><span>Dijital PDF <b>${fmt(PRICES.kitap.digital)}</b></span>`;   // «Basılı» / «Dijital» side by side (17.11)
    if (!pnOld) tabsEl.after(pn);
    dealRun();
  }
  function show() {
    let key = location.hash.slice(1);
    if (!filters.some(([k]) => k === key)) key = filters[0][0];
    tabsEl.innerHTML = filters.map(([k, t]) => `<a class="tab" href="#${k}" aria-current="${k === key}">${t}</a>`).join('');
    const list = isAdult
      ? items.filter(p => key === 'hepsi' || p.occ === key)
      : items.filter(p => TYPES[p.type].tab === key);
    // the books: every one at once, in a grid of the home page's cards — two in a row on a phone, three on a computer (17.11, her
    // words: the swipe row only on the home page); anything else stays the old grid
    if (list.length && list.every(p => p.type === 'kitap')) {
      grid.className = 'coll-grid';
      grid.innerHTML = gridHTML(list);
      litCards(grid); fitTitles();
      return;
    }
    grid.className = `grid${list.length === 1 ? ' n1' : list.length === 2 ? ' n2' : ''}`;
    grid.innerHTML = list.length ? list.map(p => card(p)).join('') : '<p class="empty">Bu bölüm için yeni ürünler hazırlanıyor.</p>';
    fitTitles();
  }
  addEventListener('hashchange', show);
  show();
}

/* ---------- Cart page ---------- */
const ILLER = ['Adana', 'Adıyaman', 'Afyonkarahisar', 'Ağrı', 'Aksaray', 'Amasya', 'Ankara', 'Antalya', 'Ardahan', 'Artvin', 'Aydın', 'Balıkesir', 'Bartın', 'Batman', 'Bayburt', 'Bilecik', 'Bingöl', 'Bitlis', 'Bolu', 'Burdur', 'Bursa', 'Çanakkale', 'Çankırı', 'Çorum', 'Denizli', 'Diyarbakır', 'Düzce', 'Edirne', 'Elazığ', 'Erzincan', 'Erzurum', 'Eskişehir', 'Gaziantep', 'Giresun', 'Gümüşhane', 'Hakkari', 'Hatay', 'Iğdır', 'Isparta', 'İstanbul', 'İzmir', 'Kahramanmaraş', 'Karabük', 'Karaman', 'Kars', 'Kastamonu', 'Kayseri', 'Kilis', 'Kırıkkale', 'Kırklareli', 'Kırşehir', 'Kocaeli', 'Konya', 'Kütahya', 'Malatya', 'Manisa', 'Mardin', 'Mersin', 'Muğla', 'Muş', 'Nevşehir', 'Niğde', 'Ordu', 'Osmaniye', 'Rize', 'Sakarya', 'Samsun', 'Şanlıurfa', 'Siirt', 'Sinop', 'Şırnak', 'Sivas', 'Tekirdağ', 'Tokat', 'Trabzon', 'Tunceli', 'Uşak', 'Van', 'Yalova', 'Yozgat', 'Zonguldak'];
const DRAFT_KEY = 'masaliya-teslimat', FIELDS = ['c-name', 'c-il', 'c-ilce', 'c-adres', 'c-posta', 'c-phone', 'c-email'];

// 17.11, her words «o boşluğu nasıl doldurabiliriz»: beside the payment form on a computer (under it on a phone) — what happens
// next, one more story to add (the campaign said where it applies) and three quiet reassurances
function cartSide(items, hardN) {
  const inCart = new Set(items.map(it => it.product));
  const pool = PRODUCTS.filter(p => p.type === 'kitap' && p.status === 'hazir' && onSale(p) && !inCart.has(p.id) && !(p.aud && AUDIENCES[p.aud] && AUDIENCES[p.aud].hidden));
  const firstAud = (PRODUCTS.find(p => p.id === (items[0] || {}).product) || {}).aud;
  const ny = ['kari-hic-gormemis-flamingo', 'karla-oynayan-fil-yavrusu', 'dunyada-yilbasi-kiz', 'dunyada-yilbasi', 'noel-babaya-surpriz-kiz', 'noel-babaya-hediye'];
  const rank = p => (ny.includes(p.id) ? 0 : 2) + (p.aud === firstAud ? 0 : 1);
  const seen = new Set(), picks = [];
  for (const p of pool.slice().sort((a, b) => rank(a) - rank(b))) {   // no two look-alike covers (the same art for a girl and a boy)
    if (seen.has(p.title)) continue; seen.add(p.title); picks.push(p); if (picks.length === 3) break;   // a girl's and a boy's version share the title and the art
  }
  const deal = pairOn() && hardN % 2 === 1 ? `<p class="cs-deal">Sert kapak ikinci kitapta <b>%${PAIR_DEAL.pct} indirim</b> · ${PAIR_DEAL.untilText}’a kadar</p>` : '';
  return `<aside class="cart-side">
    <section class="cs-next"><h2>Sırada ne var?</h2>
      <ol><li><b>Bugün</b><span>Ödemeniz alınır, fotoğraflarınız tasarımcımıza ulaşır.</span></li>
        <li><b>3 gün</b><span>Bütün sayfaların önizlemesi e-postanıza gelir.</span></li>
        <li><b>Onayınızla <span class="cs-eta">(tahminen ${shipAt()} kargoda)</span></b><span>Baskı ve ücretsiz kargo</span></li></ol></section>
    ${picks.length ? `<section class="cs-more"><h2>Bir masal daha ekleyin</h2>${deal}
      <div class="cs-picks">${picks.map(p => `<a class="cs-pick" href="${productHref(p)}"><img src="${thumb(p.img)}" alt="" loading="lazy"><span>${esc((p.pre ? p.pre + ' ' : '') + (p.hero ? p.hero + ' ' : '') + p.title)}</span></a>`).join('')}</div></section>` : ''}
    <ul class="cs-trust"><li>Uzman Psikolog onaylı masallar</li><li>Fotoğraflarınız teslimden sonra silinir</li><li><a href="${waLink()}"${WHATSAPP ? ' target="_blank" rel="noopener"' : ''}>Sorunuz mu var? WhatsApp’tan yazın</a></li></ul>
  </aside>`;
}

function renderCart() {
  const root = document.getElementById('cart');
  if (!root) return;
  let draft = {};
  try { draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY)) || {}; } catch (e) {}
  function show(msg) {
    const items = cart.all();
    // the page heading says «Masalınız neredeyse hazır» (17.11); with an empty cart that would not be true
    const head = document.querySelector('.page-head h1');
    if (head) head.textContent = items.length ? 'Masalınız neredeyse hazır' : 'Kimin masalını yazalım?';   // 17.11, her words: the empty cart leads on to the stories
    const lede = document.querySelector('.page-head .lede'); if (lede) lede.hidden = !items.length;   // «after you pay…» only with books in the cart
    if (!items.length) {
      // 17.11, her words «sepetiniz henüz boş… farklı bir yönlendirme, yine satışa»: an invitation instead of an empty box — the two
      // windows of the home page (a tap opens the collection), the campaign if it runs, and this season's stories to pick from
      // 17.11, her words: look-alike covers never side by side (Melis and Can, Lina and Edis share their art), a girl and a boy in turn
      const ny = ['dunyada-yilbasi-kiz', 'noel-babaya-hediye', 'kari-hic-gormemis-flamingo', 'dunyada-yilbasi', 'noel-babaya-surpriz-kiz', 'karla-oynayan-fil-yavrusu']
        .map(id => PRODUCTS.find(p => p.id === id)).filter(p => p && onSale(p));
      // 17.11, her words: under them every other story, in the same cards — a girl's and a boy's in turn
      const others = PRODUCTS.filter(p => p.type === 'kitap' && p.status === 'hazir' && onSale(p) && !ny.includes(p) && !(p.aud && AUDIENCES[p.aud] && AUDIENCES[p.aud].hidden));
      const gs = others.filter(p => p.aud !== 'erkek'), bs = others.filter(p => p.aud === 'erkek'), rest = [];
      while (gs.length || bs.length) { if (gs.length) rest.push(gs.shift()); if (bs.length) rest.push(bs.shift()); }
      root.innerHTML = `<div class="cart-invite">
        <p class="ci-lede">Sepetiniz henüz boş. Sevdiğiniz çocuğun kahramanı olacağı masalı seçin; adını ve 3 fotoğrafını ekleyin, gerisi bizde.</p>
        <nav class="ci-doors" aria-label="Koleksiyonlar">${HEROES.filter(h => !h.soon).slice(0, 2).map((h, i) => `<a class="ci-door" href="${h.href}"><img alt="" width="512" height="704" data-ci="${HEROES.indexOf(h)}"><b>${i ? 'Erkek Çocukları' : 'Kız Çocukları'}</b></a>`).join('')}</nav>
        ${pairOn() ? `<p class="ci-deal">✦ <span class="ci-long">Yılbaşına özel: i</span><span class="ci-short">İ</span>kinci kitapta <b>%${PAIR_DEAL.pct} indirim</b> · ${PAIR_DEAL.untilText}’a kadar ✦</p>` : ''}
        ${ny.length ? `<div class="ci-row"><h2>Yılbaşı Masalları</h2><div id="related">${rowHTML(ny, 'Yılbaşı masalları')}</div></div>` : ''}
        ${rest.length ? `<div class="ci-row"><h2>Diğer Masallar</h2><div class="ci-more">${rowHTML(rest, 'Diğer masallar')}</div></div>` : ''}
      </div>`;
      root.querySelectorAll('img[data-ci]').forEach(img => { const cv = drawHeroCard(HEROES[+img.dataset.ci]); if (cv.toBlob) cv.toBlob(b => { img.src = URL.createObjectURL(b); }); else img.src = cv.toDataURL(); });
      litCards(root); fitTitles(); root.querySelectorAll('.row-wrap').forEach(w => rowNav(w, false));   // 17.11, her words: not endless here (fast swiping outran the pictures) — a row that ends, arrows and dots still work
      return;
    }
    const off = pairOff(items), full = items.reduce((a, it) => a + it.price.total, 0) - off;
    // a promotion code written here (17.11, her «поле… прямо на сайте, до «Ödemeye geç»»): checked by the order server, the total
    // below already without it. The discount belongs to this very cart: when books are added or removed the same code is checked
    // again (25.11: the giveaway codes work with any number of books; a blogger's 100 % code with one, promo.single)
    const cartKey = items.map(it => it.id).sort().join();
    const promo = draft.promo && (draft.promo.cart || draft.promo.item) === cartKey ? draft.promo : null;
    const again = draft.promo && !promo ? draft.promo.code : '';
    if (again) { delete draft.promo; try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) {} }
    const total = promo ? Math.max(0, full - promo.off) : full;
    const ships = items.some(it => it.cover !== 'digital');
    const hardN = items.filter(it => it.cover === 'hard').length;
    // the campaign: what was taken off, or how to get it with one more book
    const deal = (promo && promo.single) || !pairOn() ? '' : off   // with a one-book code applied, no «add one more book» hint (a second book would end the code)
      ? `<div class="deal-line"><span>2 kitap indirimi <small>İkinci sert kapak kitapta %${PAIR_DEAL.pct} · ${PAIR_DEAL.untilText}’a kadar</small></span><strong>−${fmt(off)}</strong></div>`
      : hardN % 2 === 1 ? `<p class="deal-hint">Bir sert kapak kitap daha ekleyin: ikinci kitapta <b>%${PAIR_DEAL.pct} indirim</b>, ${PAIR_DEAL.untilText}’a kadar. <a href="urunler.html">Kitapları gör</a></p>` : '';
    root.innerHTML = `<div class="cart-grid">
      <ul class="cart-items">${items.map(it => `<li>
        <img src="${thumb(it.img)}" alt="">
        <div><b>${esc(it.title)}</b><small>${esc(it.setName)} · ${esc(it.contents)}${it.giftBox ? ' · hediye kutusu' : ''}</small>
          <button type="button" class="cart-remove" data-remove="${it.id}" aria-label="${esc(it.title)} sepetten çıkar"><span aria-hidden="true">✕</span> Sepetten çıkar</button></div>
        <span class="cart-price">${fmt(it.price.total)}</span></li>`).join('')}
      </ul>
      <form class="panel cart-pay" id="pay">
        ${deal}
        <div class="total"><span>Toplam <small>${items.length} kitap · Türkiye içi kargo ücretsiz</small></span><strong>${fmt(total)}</strong></div>
        <div class="promo" id="promo-box">${promo   /* small, under the price (17.11, her «под ценой небольшое поле… совсем маленькое») */
          ? `<p class="promo-on">Promosyon kodu <b>${esc(promo.code)}</b> · −${fmt(promo.off)} <button type="button" class="promo-x" id="promo-x">Kaldır</button></p>`
          : `<div class="promo-row"><input id="c-promo" aria-label="Promosyon kodu" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="40" placeholder="Promosyon kodu"><button type="button" class="promo-apply" id="promo-apply">Uygula</button></div>`}
          <p class="promo-note" id="promo-note" aria-live="polite"></p>
        </div>
        ${ships ? ETA() : ''}
        ${ships ? `<span class="step">Teslimat adresi</span>
        <label class="field" for="c-name">Alıcının adı soyadı<input id="c-name" autocomplete="shipping name" maxlength="80"></label>
        <div class="field-row">
          <label class="field" for="c-il">İl<input id="c-il" list="iller" autocomplete="shipping address-level1" maxlength="40"></label>
          <label class="field" for="c-ilce">İlçe<input id="c-ilce" autocomplete="shipping address-level2" maxlength="40"></label>
        </div>
        <datalist id="iller">${ILLER.map(i => `<option value="${i}">`).join('')}</datalist>
        <label class="field" for="c-adres">Açık adres<textarea id="c-adres" rows="3" autocomplete="shipping street-address" maxlength="300" placeholder="Mahalle, sokak, bina ve daire numarası"></textarea></label>
        <label class="field" for="c-posta">Posta kodu (isteğe bağlı)<input id="c-posta" inputmode="numeric" autocomplete="shipping postal-code" maxlength="5"></label>` : `<span class="step">Ad soyad</span>
        <label class="field" for="c-name">Adınız soyadınız<input id="c-name" autocomplete="name" maxlength="80"></label>`}
        <span class="step">İletişim</span>
        <label class="field" for="c-phone">Telefon<input id="c-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="05xx xxx xx xx"></label>
        <label class="field" for="c-email">E-posta<input id="c-email" type="email" autocomplete="email" placeholder="ornek@mail.com"></label>
        <label class="consent" for="ok-terms"><input type="checkbox" id="ok-terms"><span><a href="mesafeli-satis.html" target="_blank">Ön Bilgilendirme Formu</a>’nu ve <a href="mesafeli-satis.html#sozlesme" target="_blank">Mesafeli Satış Sözleşmesi</a>’ni okudum, onaylıyorum.</span></label>
        <button class="btn" type="submit" id="pay-btn">${total ? 'Ödemeye geç' : 'Siparişi tamamla'}</button>
        <div class="secure-pay">
          <span class="cards" aria-label="Visa, Mastercard, Apple Pay, Google Pay">${CARD_MARKS}</span>
          <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4.5" y="10" width="15" height="11" rx="2" fill="currentColor"/></svg>Stripe ile güvenli ödeme · 3D Secure · Kart bilgileriniz bizde saklanmaz · Ödeme Türk lirası ile alınır</span>
          <small class="fee-note">Bankanız ek işlem komisyonu uygularsa, farkı aynı gün iade ediyoruz.</small>
        </div>
        <p class="form-note" id="pay-note" aria-live="polite">${msg || ''}</p>
        <a class="link" href="urunler.html">+ Başka bir masal ekle</a>
      </form>
      ${cartSide(items, hardN)}
    </div>`;
    const form = document.getElementById('pay');
    FIELDS.forEach(k => { const el = document.getElementById(k); if (el && draft[k]) el.value = draft[k]; });
    form.addEventListener('input', e => { if (FIELDS.includes(e.target.id)) { draft[e.target.id] = e.target.value; try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (err) {} } });
    root.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', () => { cart.remove(b.dataset.remove); show(); }));
    const keepPromo = v => { if (v) draft.promo = v; else delete draft.promo; try { sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft)); } catch (e) {} };
    const promoX = document.getElementById('promo-x');
    if (promoX) promoX.addEventListener('click', () => { keepPromo(null); show(); });
    const promoIn = document.getElementById('c-promo'), promoBtn = document.getElementById('promo-apply'), promoNote = document.getElementById('promo-note');
    const applyPromo = async () => {
      const code = promoIn.value.trim().toUpperCase().replace(/\s+/g, '');
      if (!code) { promoNote.textContent = 'Lütfen kodunuzu yazın.'; promoIn.focus(); return; }
      const payBtn = document.getElementById('pay-btn');   // no payment at the old total while the code is being checked
      promoBtn.disabled = payBtn.disabled = true; promoNote.textContent = 'Kod kontrol ediliyor…';
      try {
        const res = await fetch(ORDER_API + '/api/kod', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code, items: items.map(it => it.id) }) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok) throw new Error(out.error || 'Kod şu anda kontrol edilemedi.');
        keepPromo({ code: out.code, off: out.off, cart: cartKey, single: !!out.single });
        show();
        const n = document.getElementById('promo-note'); if (n) n.textContent = out.total ? 'Kod uygulandı.' : 'Kod uygulandı: siparişiniz ücretsiz.';
      } catch (err) { promoBtn.disabled = payBtn.disabled = false; promoNote.textContent = err.message; }
    };
    if (promoBtn) { promoBtn.addEventListener('click', applyPromo); promoIn.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); applyPromo(); } }); }
    if (again && promoBtn) { promoIn.value = again; applyPromo(); }   // the cart changed: the same code for the new cart
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const note = document.getElementById('pay-note'), btn = document.getElementById('pay-btn');
      const rawPhone = document.getElementById('c-phone').value.trim(), phone = rawPhone.replace(/\D/g, '');
      const mail = document.getElementById('c-email').value.trim();
      const say = (t, focus) => { note.textContent = t; if (focus) focus.focus(); };
      const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
      const name = val('c-name'), address = ships ? { il: val('c-il'), ilce: val('c-ilce'), adres: val('c-adres'), posta: val('c-posta') } : null;
      if (name.length < 3 || !/\s/.test(name)) return say(ships ? 'Lütfen alıcının adını ve soyadını yazın.' : 'Lütfen adınızı ve soyadınızı yazın.', document.getElementById('c-name'));
      if (ships) {
        if (address.il.length < 3) return say('Lütfen ili yazın.', document.getElementById('c-il'));
        if (address.ilce.length < 2) return say('Lütfen ilçeyi yazın.', document.getElementById('c-ilce'));
        if (address.adres.length < 10) return say('Lütfen açık adresi mahalle, sokak, bina ve daire numarasıyla yazın.', document.getElementById('c-adres'));
        if (address.posta && !/^\d{5}$/.test(address.posta)) return say('Posta kodu 5 rakamdan oluşur. Bilmiyorsanız boş bırakabilirsiniz.', document.getElementById('c-posta'));
      }
      // Turkish numbers in any common form (0532…, +90 532…, 0090 532…, with dots, dashes or brackets) become 0532 123 45 67
      const tr = phone.replace(/^(?:00)?90(?=0?\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
      const cleanPhone = tr.length === 10 ? `0${tr.slice(0, 3)} ${tr.slice(3, 6)} ${tr.slice(6, 8)} ${tr.slice(8)}` : /^\s*(\+|00)/.test(rawPhone) && phone.length >= 10 && phone.length <= 15 ? '+' + phone.replace(/^00/, '') : '';
      if (!/^[\d\s().+\-\u00a0]+$/.test(rawPhone) || !cleanPhone) return say('Lütfen telefon numaranızı yalnızca rakamlarla yazın, örneğin 0532 123 45 67.', document.getElementById('c-phone'));
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return say('Lütfen geçerli bir e-posta adresi yazın.', document.getElementById('c-email'));
      if (!document.getElementById('ok-terms').checked) return say('Devam etmek için Ön Bilgilendirme Formu’nu ve Mesafeli Satış Sözleşmesi’ni onaylayın.', document.getElementById('ok-terms'));
      btn.disabled = true; say('Ödeme sayfası hazırlanıyor…');
      try {
        const res = await fetch(ORDER_API + '/api/order', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ items: items.map(it => it.id), name, address, phone: cleanPhone, email: mail, consentTerms: true, promo: promo ? promo.code : undefined }) });
        const out = await res.json().catch(() => ({}));
        if (out.promo) { keepPromo(null); show(out.error); return; }
        if (res.status === 409 && out.missing) { out.missing.forEach(id => cart.remove(id)); show(out.error); return; }
        if (!res.ok || !out.url) throw new Error(out.error || 'Sipariş oluşturulamadı.');
        location.href = out.url;
      } catch (err) {
        btn.disabled = false; say(`${err.message} Lütfen tekrar deneyin; sorun sürerse bize yazın.`);
      }
    });
  }
  show(new URLSearchParams(location.search).get('odeme') === 'iptal' ? 'Ödeme tamamlanmadı. Kitaplarınız sepette duruyor; istediğiniz zaman tekrar deneyebilirsiniz.' : '');
  if (location.hash === '#odeme') { const f = document.getElementById('pay'); if (f) { f.scrollIntoView({ block: 'center' }); document.getElementById('c-phone').focus({ preventScroll: true }); } }
}

/* ---------- A special order (15.12, her words: «такую же ссылку, как финальная на сайте… чтобы она заполнила все свои данные и нажала
   «Оплатить»… и чтобы она упала в систему»): ozel.html?k=<key>, a story written for one customer, not in the catalogue. The order
   server knows the book and its price (2.900 TL, no codes); here only the gift box (+300 TL) and the same delivery form as the cart,
   then the Stripe page. The order joins the common list. ---------- */
function renderSpecial() {
  const root = document.getElementById('ozel');
  if (!root) return;
  const key = new URLSearchParams(location.search).get('k') || '';
  const OZ_DRAFT = 'masaliya-ozel-' + key;
  let draft = {};
  try { draft = JSON.parse(sessionStorage.getItem(OZ_DRAFT)) || {}; } catch (e) {}
  const stop = (text, paid) => {
    const lede = document.querySelector('.page-head .lede'); if (lede) lede.hidden = true;
    root.innerHTML = `<div class="panel oz-msg"><p>${esc(text)}</p>${paid ? '<a class="btn" href="siparis.html">Sipariş takibi</a>' : `<a class="btn" href="${waLink('Merhaba Masaliya, özel sipariş ödeme bağlantım açılmıyor.')}"${WHATSAPP ? ' target="_blank" rel="noopener"' : ''}>Bize yazın</a>`}</div>`;
  };
  root.innerHTML = '<p class="oz-wait">Yükleniyor…</p>';
  fetch(ORDER_API + '/api/ozel?k=' + encodeURIComponent(key))
    .then(r => r.json().catch(() => ({})))
    .then(info => info && info.price ? show(info) : stop((info && info.error) || 'Bu ödeme bağlantısı geçerli değil ya da süresi dolmuş. Lütfen bize yazın.', info && info.paid))
    .catch(() => stop('Sayfa şu anda yüklenemedi. Lütfen biraz sonra tekrar deneyin.'));

  function show(info, msg) {
    const box = info.giftBox || 0;
    root.innerHTML = `<div class="cart-grid">
      <ul class="cart-items"><li>
        <img src="img/logo/masaliya-isaret-altin.png" alt="" class="oz-mark">
        <div><b>${esc(info.title)}</b><small>Size özel masal · Sert kapak · size özel yazılıp resimlenen masal</small></div>
        <span class="cart-price">${fmt(info.price)}</span></li>
      </ul>
      <form class="panel cart-pay" id="pay">
        ${box ? `<label class="gift-opt" for="gift-box">
          <input type="checkbox" id="gift-box">
          <span class="gift-art" aria-hidden="true">${GIFT_SVG}</span>
          <span class="gift-text"><b>Hediye Kutusu</b></span>   <!-- no caption here (15.12, her words «подпись под Hediye Kutusu убери») -->
          <span class="gift-price">+ ${fmt(box)}</span>
        </label>` : ''}   <!-- no note field here (15.12, her words «NOT KARTINA NE YAZALIM раздел убери») -->
        <div class="total"><span>Toplam <small>1 kitap · Türkiye içi kargo ücretsiz</small></span><strong id="oz-total">${fmt(info.price)}</strong></div>
        <span class="step">Teslimat adresi</span>
        <label class="field" for="c-name">Alıcının adı soyadı<input id="c-name" autocomplete="shipping name" maxlength="80"></label>
        <div class="field-row">
          <label class="field" for="c-il">İl<input id="c-il" list="iller" autocomplete="shipping address-level1" maxlength="40"></label>
          <label class="field" for="c-ilce">İlçe<input id="c-ilce" autocomplete="shipping address-level2" maxlength="40"></label>
        </div>
        <datalist id="iller">${ILLER.map(i => `<option value="${i}">`).join('')}</datalist>
        <label class="field" for="c-adres">Açık adres<textarea id="c-adres" rows="3" autocomplete="shipping street-address" maxlength="300" placeholder="Mahalle, sokak, bina ve daire numarası"></textarea></label>
        <label class="field" for="c-posta">Posta kodu (isteğe bağlı)<input id="c-posta" inputmode="numeric" autocomplete="shipping postal-code" maxlength="5"></label>
        <span class="step">İletişim</span>
        <label class="field" for="c-phone">Telefon<input id="c-phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="05xx xxx xx xx"></label>
        <label class="field" for="c-email">E-posta<input id="c-email" type="email" autocomplete="email" placeholder="ornek@mail.com"></label>
        <label class="consent" for="ok-terms"><input type="checkbox" id="ok-terms"><span><a href="mesafeli-satis.html" target="_blank">Ön Bilgilendirme Formu</a>’nu ve <a href="mesafeli-satis.html#sozlesme" target="_blank">Mesafeli Satış Sözleşmesi</a>’ni okudum, onaylıyorum.</span></label>
        <button class="btn" type="submit" id="pay-btn">Ödemeye geç</button>
        <div class="secure-pay">
          <span class="cards" aria-label="Visa, Mastercard, Apple Pay, Google Pay">${CARD_MARKS}</span>
          <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4.5" y="10" width="15" height="11" rx="2" fill="currentColor"/></svg>Stripe ile güvenli ödeme · 3D Secure · Kart bilgileriniz bizde saklanmaz · Ödeme Türk lirası ile alınır</span>
          <small class="fee-note">Bankanız ek işlem komisyonu uygularsa, farkı aynı gün iade ediyoruz.</small>
        </div>
        <p class="form-note" id="pay-note" aria-live="polite">${msg || ''}</p>
      </form>
      <aside class="cart-side">
        <section class="cs-next"><h2>Sırada ne var?</h2>
          <ol><li><b>Bugün</b><span>Ödemeniz alınır, masalınız çizilmeye başlar.</span></li>
            <li><b>3 gün</b><span>Bütün sayfaların önizlemesi e-postanıza gelir.</span></li>
            <li><b>Onayınızla</b><span>Baskı ve ücretsiz kargo</span></li></ol></section>
        <ul class="cs-trust"><li>Onayınız olmadan hiçbir şey basılmaz</li><li>Fotoğraflarınız teslimden sonra silinir</li><li><a href="${waLink()}"${WHATSAPP ? ' target="_blank" rel="noopener"' : ''}>Sorunuz mu var? WhatsApp’tan yazın</a></li></ul>
      </aside>
    </div>`;
    const form = document.getElementById('pay'), gift = document.getElementById('gift-box');
    const keys = ['c-name', 'c-il', 'c-ilce', 'c-adres', 'c-posta', 'c-phone', 'c-email'];
    keys.forEach(k => { const el = document.getElementById(k); if (el && draft[k]) el.value = draft[k]; });
    const total = () => { document.getElementById('oz-total').textContent = fmt(info.price + (gift && gift.checked ? box : 0)); };
    if (gift) { gift.checked = !!draft.gift; gift.addEventListener('change', () => { draft.gift = gift.checked; try { sessionStorage.setItem(OZ_DRAFT, JSON.stringify(draft)); } catch (e) {} total(); }); }
    total();
    form.addEventListener('input', e => { if (keys.includes(e.target.id)) { draft[e.target.id] = e.target.value; try { sessionStorage.setItem(OZ_DRAFT, JSON.stringify(draft)); } catch (err) {} } });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const note = document.getElementById('pay-note'), btn = document.getElementById('pay-btn');
      const rawPhone = document.getElementById('c-phone').value.trim(), phone = rawPhone.replace(/\D/g, '');
      const mail = document.getElementById('c-email').value.trim();
      const say = (t, focus) => { note.textContent = t; if (focus) focus.focus(); };
      const val = id => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
      const name = val('c-name'), address = { il: val('c-il'), ilce: val('c-ilce'), adres: val('c-adres'), posta: val('c-posta') };
      if (name.length < 3 || !/\s/.test(name)) return say('Lütfen alıcının adını ve soyadını yazın.', document.getElementById('c-name'));
      if (address.il.length < 3) return say('Lütfen ili yazın.', document.getElementById('c-il'));
      if (address.ilce.length < 2) return say('Lütfen ilçeyi yazın.', document.getElementById('c-ilce'));
      if (address.adres.length < 10) return say('Lütfen açık adresi mahalle, sokak, bina ve daire numarasıyla yazın.', document.getElementById('c-adres'));
      if (address.posta && !/^\d{5}$/.test(address.posta)) return say('Posta kodu 5 rakamdan oluşur. Bilmiyorsanız boş bırakabilirsiniz.', document.getElementById('c-posta'));
      // the same phone forms as the cart: 0532…, +90 532…, 0090 532… become 0532 123 45 67
      const tr = phone.replace(/^(?:00)?90(?=0?\d{10}$)/, '').replace(/^0(?=\d{10}$)/, '');
      const cleanPhone = tr.length === 10 ? `0${tr.slice(0, 3)} ${tr.slice(3, 6)} ${tr.slice(6, 8)} ${tr.slice(8)}` : /^\s*(\+|00)/.test(rawPhone) && phone.length >= 10 && phone.length <= 15 ? '+' + phone.replace(/^00/, '') : '';
      if (!/^[\d\s().+\- ]+$/.test(rawPhone) || !cleanPhone) return say('Lütfen telefon numaranızı yalnızca rakamlarla yazın, örneğin 0532 123 45 67.', document.getElementById('c-phone'));
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(mail)) return say('Lütfen geçerli bir e-posta adresi yazın.', document.getElementById('c-email'));
      if (!document.getElementById('ok-terms').checked) return say('Devam etmek için Ön Bilgilendirme Formu’nu ve Mesafeli Satış Sözleşmesi’ni onaylayın.', document.getElementById('ok-terms'));
      btn.disabled = true; say('Ödeme sayfası hazırlanıyor…');
      try {
        const res = await fetch(ORDER_API + '/api/order', { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ special: key, giftBox: !!(gift && gift.checked), name, address, phone: cleanPhone, email: mail, consentTerms: true }) });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.url) throw new Error(out.error || 'Sipariş oluşturulamadı.');
        location.href = out.url;
      } catch (err) {
        btn.disabled = false; say(`${err.message} Lütfen tekrar deneyin; sorun sürerse bize yazın.`);
      }
    });
    if (new URLSearchParams(location.search).get('odeme') === 'iptal' && !msg) document.getElementById('pay-note').textContent = 'Ödeme tamamlanmadı. Bilgileriniz duruyor; istediğiniz zaman tekrar deneyebilirsiniz.';
  }
}

/* ---------- Product page helpers ---------- */
const DATE_TR = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long' });   // made once (17.11)
const trDate = d => DATE_TR.format(d);
// n working days from today, skipping Saturdays and Sundays
const inWorkDays = n => { const d = new Date(); while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; };
const inDays = n => { const d = new Date(); d.setDate(d.getDate() + n); return d; };
// 16.12, her words «дизайн 3 дня обычных, 5 рабочих дней печать»: 3 calendar days of design, then 5 working days of printing
const shipDay = () => { const d = inDays(3); let n = 5; while (n > 0) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) n--; } return d; };
// the date in the locative: Aralık'ta, Nisan'da, Eylül'de (15.12)
const AY_DA = { 'Ocak': 'ta', 'Şubat': 'ta', 'Mart': 'ta', 'Nisan': 'da', 'Mayıs': 'ta', 'Haziran': 'da', 'Temmuz': 'da', 'Ağustos': 'ta', 'Eylül': 'de', 'Ekim': 'de', 'Kasım': 'da', 'Aralık': 'ta' };
// 16.12, her words «не пиши, к какой дате будет доставлено, т. к. этого мы не знаем»: we promise the day the parcel
// leaves us, not the day it arrives — the courier's own days are not ours to promise
const shipAt = () => { const d = trDate(shipDay()); return `${d}'${AY_DA[d.split(' ').pop()] || 'da'}`; };
const etaAt = () => `${shipAt()} yola çıkıyor`;
const ETA = () => `<p class="eta">Sert kapak: <b>${shipAt()} kargoya veriyoruz</b><small>Kargo süresi firmaya göre değişir · tarih, önizleme onayınıza göre değişebilir</small></p>`;

// a cover with the visitor's name set in place of the sample hero's name
const COVER_FONTS = { sans: '"Nunito", "Arial Rounded MT Bold", sans-serif', script: '"Great Vibes", "Snell Roundhand", cursive', sub: '"Lora", Georgia, serif' };
// the lettering of the printed covers, redrawn with the visitor's name: same fonts, sizes, colours, glow and place
function drawCoverName(canvas, img, p, name) {
  const W = img.naturalWidth, H = img.naturalHeight, ct = p.coverTitle, [y0, y1] = ct.box;
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d');
  c.drawImage(img, 0, 0, W, H);
  if (!img.dataset.clean) {
    // no clean cover: soften the painted title away first
    c.save(); c.beginPath(); c.rect(0, y0 * H, W, (y1 - y0) * H); c.clip();
    c.filter = 'blur(22px)'; c.drawImage(img, -40, -40, W + 80, H + 80); c.filter = 'none';
    const fade = c.createLinearGradient(0, y0 * H, 0, y1 * H);
    fade.addColorStop(0, 'rgba(20,10,8,.10)'); fade.addColorStop(.5, 'rgba(20,10,8,.22)'); fade.addColorStop(1, 'rgba(20,10,8,.06)');
    c.fillStyle = fade; c.fillRect(0, y0 * H, W, (y1 - y0) * H);
    c.restore();
  }
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  if (ct.pre != null) {
    // the name inside the first line (18.11, «Atatürk'ten ATLAS İçin / Yeni Yıl Dileği», white Nunito Black as the book):
    // three pieces on one baseline, the name larger; a long name makes both lines smaller together, as in the book
    const mm = W / 213.9, pt = .3528 * mm, font = s => `900 ${s}px ${COVER_FONTS.sans}`;
    const piece = (t, size) => { c.font = font(size * pt); const m = c.measureText(t); return { t, size, w: m.width, a: m.actualBoundingBoxAscent, d: m.actualBoundingBoxDescent }; };
    const line1 = k => [piece(ct.pre + ' ', ct.preSize * k), piece(name, ct.nameSize * k), piece(' ' + ct.post, ct.preSize * k)];
    let l1 = line1(1);
    const w1 = l1.reduce((s, r) => s + r.w, 0), k = w1 > ct.block * mm ? ct.block * mm / w1 : 1;
    if (k < 1) l1 = line1(k);
    const l2 = piece(ct.sub, ct.subSize * k), cx = W / 2 + (ct.dx || 0) * mm;
    const base1 = ct.top * mm + Math.max(...l1.map(r => r.a));
    const base2 = base1 + Math.max(...l1.map(r => r.d)) + ct.gap * mm * k + l2.a;
    const runs = []; let x = cx - l1.reduce((s, r) => s + r.w, 0) / 2;
    l1.forEach(r => { runs.push({ t: r.t, f: font(r.size * pt), x, y: base1 }); x += r.w; });
    runs.push({ t: l2.t, f: font(l2.size * pt), x: cx - l2.w / 2, y: base2 });
    c.textAlign = 'left';
    const away = W * 4, f = ct.fx || 1;
    const glow = (color, blur, dy = 0, times = 1) => {
      c.save(); c.fillStyle = '#000'; c.shadowColor = color; c.shadowBlur = blur; c.shadowOffsetX = away; c.shadowOffsetY = dy;
      for (let n = 0; n < times; n++) runs.forEach(r => { c.font = r.f; c.fillText(r.t, r.x - away, r.y); });
      c.restore();
    };
    glow('rgba(40,28,18,.7)', 7 * mm * f, 0, 2);
    glow('rgba(50,32,20,.75)', 1.2 * mm * f, 1.7 * mm * f);
    c.save(); c.fillStyle = '#FFFFFC'; runs.forEach(r => { c.font = r.f; c.fillText(r.t, r.x, r.y); }); c.restore();
    return;
  }
  if (ct.font === 'sans' || ct.font === 'script') {
    const mm = W / 213.9, pt = .3528 * mm, block = ct.block * mm;
    const nameFont = s => ct.font === 'sans' ? `900 ${s}px ${COVER_FONTS.sans}` : `400 ${s}px ${COVER_FONTS.script}`;
    const subFont = s => ct.font === 'sans' ? `900 ${s}px ${COVER_FONTS.sans}` : `italic 600 ${s}px ${COVER_FONTS.sub}`;
    // the size shrinks only when the text is wider than its block
    const fitTo = (font, size, text) => { c.font = font(size); const w = c.measureText(text).width; if (w > block) { size *= block / w; c.font = font(size); } return c.measureText(text); };
    const nm = fitTo(nameFont, ct.nameSize * pt, name), nameFontNow = c.font;
    const sm = fitTo(subFont, ct.subSize * pt, ct.sub), subFontNow = c.font;
    const nameBase = ct.top * mm + nm.actualBoundingBoxAscent;
    const subBase = nameBase + nm.actualBoundingBoxDescent + 1 * mm + sm.actualBoundingBoxAscent;
    const away = W * 4;
    const glow = (color, blur, dy = 0, times = 1) => {
      c.save(); c.fillStyle = '#000'; c.shadowColor = color; c.shadowBlur = blur; c.shadowOffsetX = away; c.shadowOffsetY = dy;
      for (let k = 0; k < times; k++) { c.font = nameFontNow; c.fillText(name, W / 2 - away, nameBase); c.font = subFontNow; c.fillText(ct.sub, W / 2 - away, subBase); }
      c.restore();
    };
    const letters = color => { c.save(); c.fillStyle = color; c.font = nameFontNow; c.fillText(name, W / 2, nameBase); c.font = subFontNow; c.fillText(ct.sub, W / 2, subBase); c.restore(); };
    if (ct.font === 'sans') {
      const f = ct.fx || 1;
      // wide soft dark-brown halo, a shadow below, then near-white letters
      glow('rgba(40,28,18,.7)', 7 * mm * f, 0, 2);
      glow('rgba(50,32,20,.75)', 1.2 * mm * f, 1.7 * mm * f);
      letters('#FFFFFC');
    } else {
      // wide plum glow, a narrow gold halo over it, then warm white letters
      glow('rgba(92,46,110,1)', ct.glow * mm, 0, 3);
      glow('rgba(240,190,70,1)', ct.gold * mm, 0, 2);
      letters('#FFFDF5');
    }
    return;
  }
  const mid = (y0 + (y1 - y0) * .58) * H;
  let size = W * .2;
  c.shadowColor = 'rgba(30,10,4,.55)'; c.shadowBlur = W * .02;
  do { c.font = `italic 500 ${size}px "Cormorant Garamond", Garamond, serif`; size -= 2; } while (c.measureText(name).width > W * .8 && size > W * .07);
  const g = c.createLinearGradient(0, mid - size, 0, mid);
  g.addColorStop(0, '#fff6dc'); g.addColorStop(.6, '#f1d08e'); g.addColorStop(1, '#c9974a');
  c.fillStyle = g; c.fillText(name, W / 2, mid);
  c.font = `italic 500 ${W * .052}px "Cormorant Garamond", Garamond, serif`; c.fillStyle = '#fff2d6';
  c.fillText(ct.sub, W / 2, mid + W * .075);
}

// full-screen page viewer, shared by every product page
function openLightbox(pages, start) {
  let box = document.getElementById('lightbox');
  if (!box) {
    box = document.createElement('div'); box.id = 'lightbox'; box.className = 'lightbox'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Sayfa');
    box.innerHTML = `<img alt=""><button class="lb-close" type="button" aria-label="Kapat">✕</button>
      <button class="lb-prev" type="button" aria-label="Önceki sayfa">←</button><button class="lb-next" type="button" aria-label="Sonraki sayfa">→</button><span class="lb-count"></span>`;
    document.body.appendChild(box);
  }
  let cur = start;
  const img = box.querySelector('img'), count = box.querySelector('.lb-count');
  const go = i => { cur = (i + pages.length) % pages.length; img.src = pages[cur][0]; img.alt = pages[cur][1]; count.textContent = `${cur + 1} / ${pages.length}`; };
  const close = () => { box.hidden = true; document.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  const key = e => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') go(cur - 1); if (e.key === 'ArrowRight') go(cur + 1); };
  box.querySelector('.lb-close').onclick = close;
  box.querySelector('.lb-prev').onclick = () => go(cur - 1);
  box.querySelector('.lb-next').onclick = () => go(cur + 1);
  box.onclick = e => { if (e.target === box) close(); };
  swipe(img, () => go(cur + 1), () => go(cur - 1));
  document.addEventListener('keydown', key);
  go(start); box.hidden = false; document.body.style.overflow = 'hidden';
  box.querySelector('.lb-close').focus();
}
function swipe(el, next, prev) {
  let x0 = null;
  el.onpointerdown = e => { x0 = e.clientX; };
  el.onpointerup = e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 40) { dx < 0 ? next() : prev(); el.dataset.swiped = '1'; } };
}

/* ---------- Product page ---------- */
function renderProduct() {
  const root = document.getElementById('product');
  function show() {
    const p = currentProduct();
    if (p && !onSale(p)) { const b = PRODUCTS.find(x => x.id === p.book); location.replace(b && onSale(b) ? productHref(b) : (AUDIENCES[p.aud] || {}).page || 'urunler.html'); return; }
    if (!p) {
      // an address we don't know: say so instead of quietly showing another book
      document.title = 'Bulunamadı · Masaliya';
      root.innerHTML = `<div class="notfound"><p class="eyebrow">Sayfa bulunamadı</p><h1>Bu masal rafta yok</h1><p class="lede">Aradığınız ürün kaldırılmış ya da adresi değişmiş olabilir.</p><a class="btn" href="urunler.html">Ürünlerimize göz atın</a></div>`;
      document.getElementById('related').innerHTML = '';
      return;
    }
    const a = AUDIENCES[p.aud];
    if (!document.body.dataset.product) document.title = `${p.pre ? p.pre + ' ' : ''}${p.hero ? p.hero + ' ' : ''}${p.title} · Masaliya`;
    const crumbs = document.getElementById('crumbs');
    crumbs.innerHTML = `<a href="${a.page}">${a.name}</a> · ${p.aud === 'yetiskin' ? OCCASIONS[p.occ] : TYPES[p.type].name}`;

    const shots = p.img ? [[p.img, p.alt], ...(p.extra || [])] : [];
    const gallery = `<div class="gallery"><div class="main"><img id="g-main" src="${coverSrc(shots[0][0], 'w')}" ${jpgBack(shots[0][0])} fetchpriority="high" alt="${esc(shots[0][1])}"></div>
         ${shots.length > 1 ? `<div class="thumbs">${shots.map((s, i) => `<button type="button" data-shot="${i}" aria-current="${i === 0}" aria-label="${esc(s[1])}"><img src="${thumb(s[0])}" alt=""></button>`).join('')}</div>` : ''}</div>`;

    const pr = PRICES[p.type] || {};
    const formats = FORMATS[p.type] || [];
    const book = p.book && PRODUCTS.find(x => x.id === p.book);
    const orderable = p.status === 'hazir' && !book;
    // options without a price can't be chosen yet; the first priced one starts selected
    const firstPriced = (formats.find(([k]) => pr[k]) || [])[0];
    const singlePrice = formats.length ? null : Object.values(pr).find(Boolean) || null;
    const options = formats.length ? `
        <div class="covers" role="radiogroup" aria-label="Seçenekler" style="--n:${formats.length}">
          ${formats.map(([k, name, note]) => `<label class="cover-opt${pr[k] ? '' : ' off'}"><input type="${p.spreads ? 'checkbox' : 'radio'}" name="cover" value="${k}" data-price="${pr[k] || ''}"${pr[k] ? '' : ' disabled'}${k === firstPriced && !p.spreads ? ' checked' : ''}><b>${name}</b><span>${pr[k] ? fmt(pr[k]) : 'Fiyat yakında'}</span><small>${note}</small></label>`).join('')}
        </div>` : '';
    const coloring = PRODUCTS.find(x => x.book === p.id && onSale(x));
    // the add-ons as "+" choices; together they pick the set (none = the book alone)
    const EXTRAS = { boyama: ['Boyama Kitabı', 'Aynı kahramanla boyama ve etkinlik', coloring && coloring.img], yapboz: ['35 Parça Ahşap Puzzle', 'Kitaptan bir sahne', puzzleImg(p)] };
    const extraParts = Object.keys(EXTRAS).filter(k => SELL[k] && SETS.some(st => st.items.some(([t]) => t === k)));
    const askedParts = ((SETS.find(st => st.id === new URLSearchParams(location.search).get('set')) || {}).items || []).map(([t]) => t);
    const extrasHtml = p.type === 'kitap' && extraParts.length ? `<div class="extras" id="extras">${extraParts.map(k => {
      const f = Object.keys(PRICES[k]).find(x => PRICES[k][x]);
      const pic = EXTRAS[k][2];
      return `<label class="extra-opt"><input type="checkbox" data-part="${k}"${askedParts.includes(k) ? ' checked' : ''}><b class="ex-title">${EXTRAS[k][0]}</b>${pic ? `<span class="ex-pic"><img src="${thumb(pic)}" alt="" loading="lazy"></span>` : ''}<span class="ex-text"><span class="ex-price">+ ${fmt(PRICES[k][f])}</span><small>${EXTRAS[k][1]}</small></span></label>`;
    }).join('')}</div>` : '';
    const askedSet = new URLSearchParams(location.search).get('set');
    const wantSet = SETS.some(st => st.id === askedSet) ? askedSet : SETS[0].id;
    const buy = orderable ? `
      <form id="buy" class="info" style="gap:18px" autocomplete="off">
        ${p.hero ? `<label class="field" for="kahraman"><span class="step">1 · Kahramanın adı</span><input id="kahraman" name="kahraman-search" class="script" type="text" maxlength="16" placeholder="Adı" autocomplete="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore data-bwignore data-form-type="other"><small class="hint">Bu isim kapakta ve her sayfada yer alır.</small></label>` : ''}
        <label class="field" for="hero-about"><span class="step">2 · Kahraman hakkında <span class="opt">(opsiyonel<sup>*</sup>)</span></span><textarea id="hero-about" name="about-search" rows="1" maxlength="400" autocomplete="off" data-lpignore="true" data-1p-ignore data-form-type="other" placeholder="Örneğin: 5 yaşında, kıvırcık saçlı, dinozor sever"></textarea></label>
        <div class="field"><span class="step">3 · Üç fotoğraf</span>
          <div class="slots">
            ${PHOTO_SLOTS.map((t, i) => `<label class="slot" for="ph-${i + 1}"><input id="ph-${i + 1}" type="file" accept="image/*"><span class="slot-img"></span><span class="slot-plus" aria-hidden="true">+</span><span class="slot-state" aria-hidden="true"></span><b>${i + 1} · ${t}</b></label>`).join('')}
          </div>
          <ul class="slot-msgs" id="slot-msgs" aria-live="polite"></ul>
          <span class="slot-hint" id="slot-hint">Yüzü net görünen, yakın çekim 3 fotoğraf. Uygun olmayanı hemen size söyleriz.</span>
        </div>
        ${p.hero && p.type === 'kitap' ? `<div class="more-heroes" id="more-heroes"></div>
        <button type="button" class="add-hero" id="add-hero"><span class="ah-plus" aria-hidden="true">+</span><span class="ah-text"><b id="add-hero-t">İkinci kahramanı ekle</b><small>Kardeşi, annesi, babası, arkadaşı ya da evcil hayvanı · ücretsiz</small></span></button>` : ''}
        <span class="step">4 · Seçenekler</span>
        ${options}
        ${p.type === 'kitap' ? `
        ${extrasHtml}
        <div class="sets" role="radiogroup" aria-label="Set" hidden>
          ${SETS.map(st => {
            const parts = st.items.map(([t, f]) => (PRICES[t] || {})[f]);
            const ready = parts.every(Boolean);
            return `<label class="set-opt${ready ? '' : ' off'}"><input type="radio" name="set" value="${st.id}" data-discount="${st.discount}" data-extra="${ready ? parts.reduce((a, b) => a + b, 0) : ''}"${st.id === wantSet ? ' checked' : ''}${ready ? '' : ' disabled'}>
              <b>${st.name}</b>${st.note ? `<small>${st.note}</small>` : ''}<span>${st.discount ? `%${Math.round(st.discount * 100)} avantajlı` : ready && st.items.length ? `+ ${fmt(parts.reduce((a, b) => a + b, 0))}` : ''}${ready || !st.items.length ? '' : ' · fiyat yakında'}</span></label>`;
          }).join('')}
        </div>
        ${coloring ? `<div class="addons">
          ${coloring ? `<a class="addon-card" href="${productHref(coloring)}"><img src="${thumb(coloring.img)}" alt="" loading="lazy"><span><b>Boyama kitabı</b><small>${coloring.pages.length} sayfa boyama ve etkinlik, aynı kahramanla · sayfalarına bakın</small></span></a>` : ''}
        </div>` : ''}
        ${PDF_ADDON_PRICE ? `<label class="pdf-opt${PDF_ADDON_PRICE ? '' : ' off'}" for="pdf-addon" id="pdf-wrap"><input type="checkbox" id="pdf-addon"${PDF_ADDON_PRICE ? '' : ' disabled'}><span><b>+ Dijital kopya (PDF)</b><small>Basılı kitabın yanında tablet ve telefon için</small></span><em>${PDF_ADDON_PRICE ? '+ ' + fmt(PDF_ADDON_PRICE) : 'Fiyat yakında'}</em></label>` : ''}` : ''}
        <label class="gift-opt" for="gift-box" id="gift-wrap">
          <input type="checkbox" id="gift-box">
          <span class="gift-art" aria-hidden="true">${GIFT_SVG}</span>
          <span class="gift-text"><b>Hediye Kutusu</b><small>Kurdele, Masaliya mührü ve el yazısıyla not kartı</small></span>
          <span class="gift-price">${GIFT_BOX_PRICE ? '+ ' + fmt(GIFT_BOX_PRICE) : 'Fiyat yakında'}</span>
        </label>
        <label class="field" for="gift-note" id="gift-note-wrap" hidden>Not kartına ne yazalım?<textarea id="gift-note" name="note-search" rows="3" maxlength="240" autocomplete="off" data-lpignore="true" data-1p-ignore data-form-type="other" placeholder="Sevgili Elif’e, ilk masalı olsun diye…"></textarea></label>
        <div class="total"><span>Toplam <small>Türkiye içi kargo ücretsiz</small></span><strong id="total"></strong></div>
        ${p.type === 'kitap' ? `<div id="eta-hard">${ETA()}</div><p class="eta" id="eta-digital" hidden>Dijital kitap: <b>3 gün içinde</b> e-postanıza gelir<small>Önizlemeyi onayladığınızda PDF hemen gönderilir</small></p>` : ''}
        <label class="consent" for="ok-kvkk"><input type="checkbox" id="ok-kvkk"><span>Fotoğrafların bu kitap için işlenmesine ve aktarılmasına, <a href="kvkk.html#acik-riza" target="_blank">KVKK Aydınlatma Metni</a> kapsamında açık rıza veriyorum.</span></label>   <!-- 17.11: shorter (the subject, the purpose, processing and transfer, the notice and «açık rıza» all kept), back down just before the order buttons -->
        <div class="buy-actions">
          <button class="btn ghost" type="submit" value="sepet" id="cart-btn">Sepete ekle</button>
          <button class="btn" type="submit" value="ode" id="pay-btn">Ödemeye geç</button>
        </div>
        <div class="secure-pay"><span class="cards" aria-label="Visa, Mastercard, Apple Pay, Google Pay">${CARD_MARKS}</span></div>
        <p class="form-note" id="buy-note" aria-live="polite"></p>
        <a class="buy-wa" href="${waLink()}"${WHATSAPP ? ' target="_blank" rel="noopener"' : ''}>${WA_FLAG_SVG}<span>Sorunuz mu var? <b>WhatsApp’tan yazın</b></span></a>   <!-- 17.11: in the page, at the moment of decision, instead of a floating button over the cards -->
      </form>`
      : book ? (() => {
        const set = SETS.find(st => st.id === 'masal-seti'), sup = SETS.find(st => st.id === 'super-set');
        const setPrice = st => fmt(setTotal(st));
        return `
      <div class="info addon">
        <p class="eyebrow">${set.name}</p>
        <p class="desc">Bu boyama kitabı tek başına satılmaz. <a href="${productHref(book)}">${fullTitle(book)}</a> kitabıyla birlikte, aynı kahramanla hazırlanır.</p>
        <p class="set-price">${set.name}: kitap + boyama kitabı · ${setPrice(set)}${sup ? `<br>${sup.name}: kitap + boyama kitabı + ahşap puzzle · ${setPrice(sup)}` : ''}</p>
        <a class="btn" href="${productHref(book)}?set=${set.id}#buy">${set.name}’ni oluştur</a>
      </div>`; })()
      : `
      <form id="interest" class="info" style="gap:14px">
        ${options}
        <p class="desc">Bu ürün şu an atölyede hazırlanıyor. Hazır olduğunda ilk size haber verelim.</p>
        <div class="inline-form"><label for="int-email" hidden>E-posta</label><input id="int-email" type="email" required placeholder="E-posta adresiniz"><button class="btn ghost" type="submit">Haber Ver</button></div>
        <p class="form-note" id="int-note" aria-live="polite"></p>
      </form>`;

    const inner = p.spreads || p.pages;
    // one viewer at the top: the cover first, then every page, then the back cover
    const viewerHtml = inner ? `<section class="p-viewer" id="inside" aria-label="Kitabın içinden">
        <div class="spread${p.spreads ? '' : ' portrait'} on-cover" id="spread" tabindex="0" role="button" aria-label="Sayfayı büyüt">
          <div class="cover-box main" id="cover-box" style="background: #2a1712 url('${thumb(shots[0][0])}') center / cover no-repeat"><img id="g-main" src="${coverSrc(shots[0][0], 'w')}" ${jpgBack(shots[0][0])} fetchpriority="high" alt="${esc(shots[0][1])}"></div>
          <img id="spread-img" src="" alt="" hidden>
          <button class="arrow ov ov-prev" id="prev" type="button" aria-label="Önceki sayfa">←</button><button class="arrow ov ov-next" id="next" type="button" aria-label="Sonraki sayfa">→</button>
        </div>
        <div class="viewer-bar"><span class="counter" id="counter" aria-live="polite"></span><button class="zoom" id="zoom" type="button" aria-label="Büyüt"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.3 15.3 21 21M10.5 7.8v5.4M7.8 10.5h5.4"/></svg>Büyüt</button></div>
        <div class="vthumbs${p.spreads ? '' : ' portrait'}" id="vthumbs" aria-label="Bütün sayfalar"></div>
      </section>` : '';
    // what is in it, and when it arrives if ordered today
    const content = p.spreads ? `${p.spreads.length * 2} iç sayfa ve kapak`
      : p.pages ? `${p.pages.length} sayfa boyama ve etkinlik` : '';
    const specs = orderable ? `<dl class="specs">
        <div><dt>Boyut</dt><dd>${p.type === 'kitap' ? '21 × 28 cm' : 'A4 · 21 × 29,7 cm'}</dd></div>
        ${content ? `<div><dt>İçerik</dt><dd>${content}</dd></div>` : ''}
        ${p.type === 'kitap' ? '<div><dt>Cilt</dt><dd>Sert kapak, sayfalar düz açılır</dd></div><div><dt>Kâğıt</dt><dd>Fujifilm fotoğraf kâğıdı</dd></div>' : ''}
        <div><dt>Tasarım</dt><dd>3 gün · Önizleme en geç ${trDate(inDays(3))}</dd></div>
        <div><dt>Baskı</dt><dd>Onayınızdan sonra 5 iş günü · Ücretsiz kargo</dd></div>
        ${p.type === 'kitap' ? `<div><dt>Kargo</dt><dd>Tahminen ${shipAt()} kargoda · ücretsiz</dd></div>` : ''}
        <div><dt>Gönderim</dt><dd>Yalnızca Türkiye içi</dd></div>
      </dl>` : '';
    root.innerHTML = `<div class="product">
      <div class="p-gallery">${inner ? viewerHtml : gallery}</div>
      <div class="p-head">
        <h1 id="p-title">${fullTitle(p)}</h1>
        <div class="meta"><span>${p.aud === 'yetiskin' ? OCCASIONS[p.occ] : TYPES[p.type].one}</span><span>${p.status === 'hazir' ? (p.type === 'kitap' ? '21 × 28 cm' : 'A4') : 'Yakında'}</span></div>
        ${orderable && p.type === 'kitap' && PRICES.kitap.hard ? `<p class="p-price"><span>Sert Kapak <b>${fmt(PRICES.kitap.hard)}</b></span>${PRICES.kitap.digital ? `<i aria-hidden="true">·</i><span>Dijital <b>${fmt(PRICES.kitap.digital)}</b></span>` : ''}</p>` : ''}
        ${p.type === 'kitap' ? `<div class="p-trust">${PSY_LINE}</div>` : ''}   <!-- 17.11: the promise line taken out (her words) -->
        <p class="desc clamp" id="p-desc">${esc(p.desc)}</p>
        <button type="button" class="more" id="desc-more" hidden>Devamını oku</button>
      </div>

      <div class="p-buy info">
        ${buy}
        ${specs ? `<div class="about"><p class="eyebrow">Kitap hakkında</p>${specs}</div>` : ''}
      </div>
    </div>
    ${orderable ? `<div class="buybar" id="buybar"><a class="btn" href="#buy">Masalını oluştur<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9.5l6 6 6-6"/></svg></a></div>` : ''}`;   // 17.11, her words: the bar at once, no arrow first

    // the description shows three lines; the rest opens on request
    const desc = document.getElementById('p-desc'), more = document.getElementById('desc-more');
    if (desc && more) {
      more.hidden = desc.scrollHeight <= desc.clientHeight + 2;
      more.addEventListener('click', () => { const open = desc.classList.toggle('clamp'); more.textContent = open ? 'Devamını oku' : 'Daha az'; });
      desc.classList.toggle('has-more', !more.hidden);
    }
    // Gallery thumbs
    root.querySelectorAll('[data-shot]').forEach(b => b.addEventListener('click', () => {
      const s = shots[+b.dataset.shot], m = document.getElementById('g-main');
      m.src = s[0]; m.alt = s[1]; coverShown = +b.dataset.shot === 0; paintCover();
      root.querySelectorAll('[data-shot]').forEach(x => x.setAttribute('aria-current', String(x === b)));
    }));
    // Live name: in the title, on the cover, in the dedication suggestion
    const nameIn = document.getElementById('kahraman');
    let coverShown = true, coverTimer = 0;
    const mainBox = root.querySelector('.gallery .main, #cover-box'), coverCanvas = document.createElement('canvas');
    coverCanvas.className = 'cover-name-canvas'; coverCanvas.setAttribute('aria-hidden', 'true');
    if (mainBox && p.coverTitle) mainBox.appendChild(coverCanvas);
    function paintCover() {
      const n = nameIn ? cap(nameIn.value.trim()) : '';
      const on = !!(p.coverTitle && coverShown && n && n !== p.hero);
      coverCanvas.hidden = !on;
      if (!on) return;
      const img = new Image(); img.src = p.clean || p.img; if (p.clean) img.dataset.clean = '1';
      const f = p.coverTitle.font, faces = f === 'sans' ? ['900 40px "Nunito"', '800 40px "Nunito"'] : f === 'script' ? ['400 40px "Great Vibes"', 'italic 600 40px "Lora"'] : ['italic 500 40px "Cormorant Garamond"'];
      Promise.all([img.decode(), ...faces.map(x => document.fonts.load(x, n + (p.coverTitle.pre || '') + (p.coverTitle.post || '') + p.coverTitle.sub))]).then(() => drawCoverName(coverCanvas, img, p, n)).catch(() => {});
    }
    if (nameIn) {
      const sync = () => {
        const n = cap(nameIn.value.trim());
        document.getElementById('p-title').innerHTML = fullTitle(p, nameIn.value.trim());
        smallCaps(document.getElementById('p-title'));
        fitTitles();
        clearTimeout(coverTimer); coverTimer = setTimeout(paintCover, 200);
      };
      nameIn.value = '';   // every visit starts empty, also after a reload
      nameIn.addEventListener('input', sync);
    }
    // Gift box and total
    // the puzzle and the gift box side by side, small like the cover choices (17.11, her «yan yana kutulara… küçültsek»)
    { const ex = document.getElementById('extras'), gw = document.getElementById('gift-wrap');
      if (gw && !gw.closest('.addon-pair')) { const pair = document.createElement('div'); pair.className = 'addon-pair'; pair.hidden = !!root.querySelector('input[name="cover"][value="hard"]'); (ex || gw).before(pair); if (ex) pair.appendChild(ex); pair.appendChild(gw); } }
    const giftBox = document.getElementById('gift-box');
    // Sert Kapak and Dijital can both be chosen: then the printed book comes with its PDF as well
    const coverChoice = () => {
      const h = root.querySelector('input[name="cover"][value="hard"]:checked'), d = root.querySelector('input[name="cover"][value="digital"]:checked');
      return { c: h || d || root.querySelector('input[name="cover"]:checked'), both: !!(h && d), digitalPrice: d ? +d.dataset.price : 0 };
    };
    let giftWanted = false;   // what the customer chose, kept while a digital format hides the box
    function total() {
      const { c, both, digitalPrice } = coverChoice(), t = document.getElementById('total');
      if (!t || !giftBox) return;
      // the e-book has nothing to put in a box
      const digital = !!c && c.value === 'digital';
      const eh = document.getElementById('eta-hard'), ed = document.getElementById('eta-digital');
      if (eh && ed) { eh.hidden = digital; ed.hidden = !digital; }
      // the e-book comes alone: sets go with the printed book only
      const setsBox = root.querySelector('.sets'), addons = root.querySelector('.addons'), extras = document.getElementById('extras');
      if (setsBox) {
        if (addons) addons.hidden = digital;
        if (extras) extras.hidden = digital;
        const tek = setsBox.querySelector('input[value="tek"]');
        if (digital && tek && !tek.checked) { tek.checked = true; if (extras) extras.querySelectorAll('input').forEach(x => { x.checked = false; }); }
      }
      // a set adds its parts (and takes off any discount); the PDF copy goes with printed books only
      const set = root.querySelector('input[name="set"]:checked'), pdf = document.getElementById('pdf-addon');
      let nothingToShip = digital && !(set && +set.dataset.extra > 0);
      // 17.11, her words «yalnızca sert kapak seçince mi çıksa»: the puzzle and the gift box appear once Sert Kapak is chosen
      const hardBox = root.querySelector('input[name="cover"][value="hard"]'), pair = root.querySelector('.addon-pair');
      if (hardBox && pair) {
        const hardOn = hardBox.checked;
        if (pair.hidden === hardOn) { pair.hidden = !hardOn; if (hardOn) { pair.classList.remove('pop'); void pair.offsetWidth; pair.classList.add('pop'); } }
        if (!hardOn) {
          nothingToShip = true;
          if (setsBox) { const tek = setsBox.querySelector('input[value="tek"]'); if (tek && !tek.checked) tek.checked = true; }
          if (extras) extras.querySelectorAll('input').forEach(x => { x.checked = false; });
          giftWanted = false;   // the extras start again from nothing when Sert Kapak is chosen again
        }
      }
      document.getElementById('gift-wrap').hidden = nothingToShip;
      giftBox.checked = !nothingToShip && giftWanted;
      document.getElementById('gift-note-wrap').hidden = !giftBox.checked;
      if (pdf) { document.getElementById('pdf-wrap').hidden = digital; if (digital) pdf.checked = false; }
      const base = c ? +c.dataset.price : singlePrice;
      if (!c && formats.length) {
        // nothing chosen yet: the gift box and puzzle add to the hard cover's price once it is chosen
        // 17.11, her words «Toplam, seçim yapın… anlaşılmıyor»: say what to do, quietly, instead of a big «Seçim yapın» where the price goes
        // 17.11: before a choice there is no total row at all (her «o kısmı hiç sevmedim»); it appears with the first choice
        t.closest('.total').hidden = true; t.textContent = ''; const bt = document.getElementById('buybar-total'); if (bt) bt.textContent = ''; return;
      }
      t.closest('.total').hidden = false;
      if (!base) { t.textContent = 'Fiyat yakında'; const bt = document.getElementById('buybar-total'); if (bt) bt.textContent = 'Fiyat yakında'; return; }
      let sum = base;
      if (set && set.dataset.extra) sum = Math.round((sum + +set.dataset.extra) * (1 - +set.dataset.discount));
      if (pdf && pdf.checked) sum += PDF_ADDON_PRICE || 0;
      if (both) sum += digitalPrice;
      sum += giftBox.checked ? (GIFT_BOX_PRICE || 0) : 0;
      t.textContent = fmt(sum) + (giftBox.checked && !GIFT_BOX_PRICE ? ' + hediye kutusu' : '');
      const bt = document.getElementById('buybar-total'); if (bt) bt.textContent = fmt(sum);
    }
    if (p.spreads) {
      root.querySelectorAll('input[name="cover"]').forEach(r => { r.checked = false; });
      if (giftBox) giftBox.checked = false;
      root.querySelectorAll('#extras input').forEach(x => { x.checked = false; });
    }
    const about = document.getElementById('hero-about');
    if (about) { const grow = () => { about.style.height = ''; about.style.height = Math.max(about.offsetHeight, about.scrollHeight + 2) + 'px'; }; about.addEventListener('input', grow); }
    const needHard = () => { if (!root.querySelector('input[name="cover"]:checked')) { const h = root.querySelector('input[name="cover"][value="hard"]'); if (h) h.checked = true; } };
    if (giftBox) giftBox.addEventListener('change', () => { if (giftBox.checked) needHard(); giftWanted = giftBox.checked; total(); });
    root.querySelectorAll('input[name="cover"], input[name="set"], #pdf-addon').forEach(r => r.addEventListener('change', total));
    // the "+" add-ons choose the matching set
    const extrasBox = document.getElementById('extras');
    if (extrasBox) {
      const pick = () => {
        if (extrasBox.querySelector('input:checked')) needHard();
        const parts = [...extrasBox.querySelectorAll('input:checked')].map(x => x.dataset.part).sort().join(',');
        const st = SETS.find(x => x.items.map(([t]) => t).sort().join(',') === parts) || SETS[0];
        const r = root.querySelector(`input[name="set"][value="${st.id}"]`); if (r) r.checked = true;
        total();
      };
      extrasBox.addEventListener('change', pick); pick();
    }
    total();
    // three photo slots: each photo is checked on the visitor's device as soon as it is chosen.
    // 18.11: the same for each extra hero, in a set of its own (extra = may be a pet: no human face needed)
    let checker = null;
    const loadChecker = () => (checker = checker || import(`./photo-check.js?v=${VER}`));
    function photoSet(box, extra = false) {
      const slots = [...box.querySelectorAll('.slot')];
      const checked = [];   // per slot: { level, messages, blob, accepted }
      const msgs = box.querySelector('.slot-msgs'), hint = box.querySelector('.slot-hint');
      function showMessages() {
        if (!msgs) return;
        // 17.11, her words: once a warning shows, the advice under the photos steps aside — the warning already says what to do
        if (hint) hint.hidden = checked.some(r => r && (r.level === 'warn' || r.level === 'bad'));
        msgs.innerHTML = slots.map((sl, i) => {
          const r = checked[i];
          if (!r || !r.messages.length) return '';
          const buttons = r.level === 'warn' && !r.accepted ? `<span class="msg-actions"><button type="button" data-use="${i}">Yine de bu fotoğrafı kullan</button><button type="button" data-pick="${i}">Başka fotoğraf seç</button></span>`
            : r.level === 'bad' ? `<span class="msg-actions"><button type="button" data-pick="${i}">Başka fotoğraf seç</button></span>` : '';
          return `<li class="${r.level}${r.accepted ? ' accepted' : ''}"><b>${i + 1} · ${PHOTO_SLOTS[i]}</b> ${r.messages.map(esc).join(' ')}${r.accepted ? ' <em>Bu fotoğraf kullanılacak.</em>' : ''}${buttons}</li>`;
        }).join('');
      }
      if (msgs) msgs.addEventListener('click', e => {
        const use = e.target.closest('[data-use]'), pick = e.target.closest('[data-pick]');
        if (use) { const i = +use.dataset.use; checked[i].accepted = true; slots[i].dataset.state = 'ok'; showMessages(); }
        if (pick) slots[+pick.dataset.pick].querySelector('input').click();
      });
      // the face checker (about 15 MB) loads only when someone reaches for a photo, not when the photo boxes come near (17.11, «hız»):
      // it had been loading with the page on a computer and slowing the cover down
      slots.forEach((slot, i) => {
        const input = slot.querySelector('input'), img = slot.querySelector('.slot-img');
        // start loading the face checker as soon as someone reaches for a photo
        ['pointerdown', 'focus'].forEach(ev => input.addEventListener(ev, () => loadChecker().then(m => m.warmUp()).catch(() => {}), { once: true }));
        input.addEventListener('change', async () => {
          const f = input.files[0];
          if (!f) return;
          iz('foto');
          slot.classList.add('filled');
          // the whole photo, uncut, as a small printed photo (17.11, her choice C)
          const old = img.querySelector('img'); if (old) { URL.revokeObjectURL(old.src); old.remove(); }
          img.appendChild(Object.assign(new Image(), { alt: '', decoding: 'async', src: URL.createObjectURL(f) }));
          slot.dataset.state = 'checking';
          checked[i] = { level: 'checking', messages: ['Fotoğraf kontrol ediliyor…'] };
          showMessages();
          let r;
          try { r = await (await loadChecker()).checkPhoto(f, i, { extra }); }
          catch (err) { r = { level: 'ok', messages: ['Otomatik kontrol yapılamadı; fotoğrafı biz kontrol edeceğiz.'], blob: f }; }
          if (input.files[0] !== f) return;   // another photo was chosen meanwhile
          checked[i] = r;
          iz(r.level === 'ok' ? 'foto_tamam' : 'foto_uyari', r.level === 'ok' ? '' : (r.codes || [])[0] || '');
          slot.dataset.state = r.level;
          if (r.level === 'bad') input.value = '';
          showMessages();
        });
      });
      return {
        slots, checked,
        busy: () => checked.some(r => r && r.level === 'checking'),
        missing: () => slots.map((sl, k) => k).filter(k => !checked[k] || !(checked[k].level === 'ok' || checked[k].accepted))
      };
    }
    const mainSet = document.getElementById('slot-msgs') ? photoSet(document.getElementById('slot-msgs').closest('.field')) : { slots: [], checked: [], busy: () => false, missing: () => [] };
    const slots = mainSet.slots, checked = mainSet.checked;
    // 18.11, her words «Добавить еще одного героя»: up to two more heroes in the book — free; numbered as the 2nd and the 3rd hero
    // (her words: «не экстра героя, а второго героя… третьего героя»). Each: a name, who they are to the hero
    // (written by the customer: ablası, dedesi, kedisi…) and three photos; a pet's photos are taken too
    const MAX_EXTRA = 2, extraHeroes = [], moreBox = document.getElementById('more-heroes'), addHero = document.getElementById('add-hero');
    let heroSeq = 0;
    const relabel = () => {
      extraHeroes.forEach((h, k) => { h.title.textContent = `${k + 2}. kahraman`; });
      if (addHero) addHero.hidden = extraHeroes.length >= MAX_EXTRA;
      const t = document.getElementById('add-hero-t'); if (t) t.textContent = `${['İkinci', 'Üçüncü'][Math.min(extraHeroes.length, 1)]} kahramanı ekle`;
    };
    if (addHero && moreBox) addHero.addEventListener('click', () => {
      if (extraHeroes.length >= MAX_EXTRA) return;
      const n = ++heroSeq, el = document.createElement('div'), off = 'autocomplete="off" autocorrect="off" spellcheck="false" data-lpignore="true" data-1p-ignore data-bwignore data-form-type="other"';
      el.className = 'hero-more'; el.setAttribute('role', 'group'); el.setAttribute('aria-labelledby', `hm-t-${n}`);
      el.innerHTML = `<div class="hm-head"><span class="step hm-title" id="hm-t-${n}"></span><button type="button" class="hm-del">Kaldır</button></div>
        <div class="hm-fields">
          <label class="field" for="hm-ad-${n}">Adı<input id="hm-ad-${n}" name="ek-ad-search-${n}" class="script" type="text" maxlength="16" placeholder="Adı" ${off}></label>
          <label class="field" for="hm-kim-${n}">1. kahramanın nesi?<input id="hm-kim-${n}" name="ek-kim-search-${n}" type="text" maxlength="30" placeholder="Örneğin: ablası, dedesi, kedisi" ${off}></label>
        </div>
        <div class="field hm-photos">
          <div class="slots">${PHOTO_SLOTS.map((t, i) => `<label class="slot" for="hm-ph-${n}-${i + 1}"><input id="hm-ph-${n}-${i + 1}" type="file" accept="image/*"><span class="slot-img"></span><span class="slot-plus" aria-hidden="true">+</span><span class="slot-state" aria-hidden="true"></span><b>${i + 1} · ${t}</b></label>`).join('')}</div>
          <ul class="slot-msgs" aria-live="polite"></ul>
          <span class="slot-hint">Yüzü net görünen 3 fotoğraf. Evcil hayvanın fotoğrafları da olur.</span>
        </div>`;
      moreBox.appendChild(el);
      const h = { el, title: el.querySelector('.hm-title'), name: el.querySelector(`#hm-ad-${n}`), rel: el.querySelector(`#hm-kim-${n}`), photos: photoSet(el, true) };
      h.name.addEventListener('blur', () => { if (h.name.value.trim()) h.name.value = cap(h.name.value.trim()); });
      el.querySelector('.hm-del').addEventListener('click', () => {
        extraHeroes.splice(extraHeroes.indexOf(h), 1); el.remove(); relabel();
        if (!addHero.hidden) addHero.focus({ preventScroll: true });
      });
      extraHeroes.push(h); relabel();
      el.classList.add('pop');
      try { h.name.focus({ preventScroll: true }); } catch (x) { h.name.focus(); }
      el.scrollIntoView({ block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
    const buyF = document.getElementById('buy');
    if (buyF) buyF.addEventListener('submit', async e => {
      e.preventDefault();
      const goPay = !e.submitter || e.submitter.value !== 'sepet';
      const note = document.getElementById('buy-note'), btns = [...buyF.querySelectorAll('.buy-actions button')];
      const { c, both } = coverChoice(), set = root.querySelector('input[name="set"]:checked');
      const name = nameIn ? nameIn.value.trim() : '';
      const say = (html, focus) => { note.innerHTML = html; if (focus) focus.focus(); };
      if (!c && formats.length) { const first = root.querySelector('.covers'); if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' }); return say('Lütfen önce Sert Kapak ya da Dijital Kitap seçin.'); }
      if (!(c ? c.dataset.price : singlePrice)) return say('Bu ürünün fiyatı yakında açıklanacak; şimdilik sipariş alamıyoruz.');
      if (nameIn && !name) return say('Lütfen kahramanın adını yazın.', nameIn);
      if (checked.some(r => r && r.level === 'checking')) return say('Fotoğraflar kontrol ediliyor, birkaç saniye bekleyin.');
      const missing = slots.map((sl, k) => k).filter(k => !checked[k] || !(checked[k].level === 'ok' || checked[k].accepted));
      if (missing.length) return say(`Lütfen 3 fotoğrafın hepsini uygun fotoğraflarla tamamlayın: ${missing.map(k => `${k + 1} · ${PHOTO_SLOTS[k]}`).join(', ')}.`, slots[missing[0]].querySelector('input'));
      for (const [k, h] of extraHeroes.entries()) {
        const who = `${k + 2}. kahraman`;
        if (!h.name.value.trim()) return say(`Lütfen ${who}ın adını yazın.`, h.name);
        if (!h.rel.value.trim()) return say(`Lütfen ${who} için «1. kahramanın nesi?» kutusunu doldurun (örneğin: ablası, kedisi).`, h.rel);
        if (h.photos.busy()) return say('Fotoğraflar kontrol ediliyor, birkaç saniye bekleyin.');
        const miss = h.photos.missing();
        if (miss.length) return say(`Lütfen ${who} için 3 fotoğrafın hepsini uygun fotoğraflarla tamamlayın: ${miss.map(j => `${j + 1} · ${PHOTO_SLOTS[j]}`).join(', ')}.`, h.photos.slots[miss[0]].querySelector('input'));
      }
      if (!document.getElementById('ok-kvkk').checked) return say('Fotoğrafları kitabınız için kullanabilmemiz için açık rızanız gerekiyor.', document.getElementById('ok-kvkk'));
      if (!ORDER_API) return say('Ödeme sistemi birkaç gün içinde açılıyor. Şimdilik sipariş alamıyoruz.');

      const gift = document.getElementById('gift-box');
      const item = {
        product: p.id, hero: cap(name), cover: c ? c.value : '', pdf: both, set: set ? set.value : 'tek',
        giftBox: !!(gift && gift.checked && !document.getElementById('gift-wrap').hidden),
        giftNote: (document.getElementById('gift-note') || {}).value || '', about: (document.getElementById('hero-about') || {}).value || '', consentKvkk: true,
        extras: extraHeroes.map(h => ({ name: cap(h.name.value.trim()), relation: h.rel.value.trim() }))
      };
      const data = new FormData();
      data.append('item', JSON.stringify(item));
      checked.forEach((r, k) => data.append(`photo${k + 1}`, r.blob, `foto-${k + 1}.jpg`));
      extraHeroes.forEach((h, k) => h.photos.checked.forEach((r, j) => data.append(`ek${k + 1}photo${j + 1}`, r.blob, `ek${k + 1}-foto-${j + 1}.jpg`)));
      iz('sepet_dene');
      btns.forEach(b => { b.disabled = true; }); say('Fotoğraflarınız yükleniyor…');
      try {
        const { status, out } = await new Promise((done, fail) => {
          const x = new XMLHttpRequest();
          x.open('POST', ORDER_API + '/api/item'); x.timeout = 180000;
          x.upload.onprogress = ev => { if (ev.lengthComputable) say(`Fotoğraflarınız yükleniyor… %${Math.min(99, Math.round(ev.loaded / ev.total * 100))}`); };
          x.onload = () => { let o = {}; try { o = JSON.parse(x.responseText); } catch (err) {} done({ status: x.status, out: o }); };
          x.onerror = () => { iz('sepet_hata', 'baglanti'); fail(new Error('Bağlantı kesildi.')); };
          x.ontimeout = () => { iz('sepet_hata', 'zaman'); fail(new Error('Yükleme çok uzun sürdü.')); };
          x.send(data);
        });
        if (status !== 200 || !out.id) { iz('sepet_hata', String(status)); throw new Error(out.error || 'Kitap sepete eklenemedi.'); }
        // the order server must have kept the extra heroes too (an older server would quietly drop them)
        if (extraHeroes.length && (!out.extras || out.extras.length !== extraHeroes.length)) throw new Error('2. ve 3. kahramanlar şu anda kaydedilemedi.');
        if (!cart.add({ ...out, img: p.img })) {
          // the browser (often a private tab) does not let the site keep a cart: the book is saved with us, finish over WhatsApp
          btns.forEach(b => { b.disabled = false; });
          return say(`Kitabınız kaydedildi (no: ${esc(out.id)}), ancak tarayıcınız sepeti saklamaya izin vermiyor. Siparişi tamamlamak için <a href="${waLink(`Merhaba, sepete eklenemeyen kitabım: ${out.id}`)}" target="_blank" rel="noopener">WhatsApp’tan yazın</a> ya da sayfayı Safari veya Chrome’da açın.`);
        }
        // both buttons open the cart; "Ödemeye geç" goes straight to the payment form there
        location.href = goPay ? 'sepet.html#odeme' : 'sepet.html';
      } catch (err) {
        btns.forEach(b => { b.disabled = false; });
        say(`${esc(err.message)} Lütfen tekrar deneyin; sorun sürerse bize yazın.`);
      }
    });
    const intF = document.getElementById('interest');
    if (intF) intF.addEventListener('submit', e => { e.preventDefault(); document.getElementById('int-note').textContent = 'Önizleme sürümü: haber listesi site yayına alınırken bağlanacak.'; });

    // inside the book: spreads for story books, single pages for coloring books
    if (inner) setupViewer([[shots[0][0], shots[0][1], 'cover'], ...inner, ...shots.slice(1).map(([src, alt]) => [src, alt, 'back'])], on => { coverShown = on; paintCover(); });
    // to step 1 of the order form, the hero's name, just under the sticky header (17.11). Her words: the page glides down slowly, not a jump —
    // our own ease (about 1.2–1.6 s), because the browser's smooth scroll is quick and iOS cuts it short; a touch or the wheel stops it
    function toName(done) {
      const t = document.querySelector('label[for="kahraman"]') || document.querySelector('.p-head');
      const head = document.getElementById('site-head'), stick = head && getComputedStyle(head).position === 'sticky' ? head.offsetHeight : 0;
      const from = scrollY, to = Math.max(0, Math.min(t.getBoundingClientRect().top + scrollY - stick - 16, document.documentElement.scrollHeight - innerHeight));
      if (matchMedia('(prefers-reduced-motion: reduce)').matches || Math.abs(to - from) < 4) { scrollTo({ top: to, behavior: 'instant' }); return done && done(); }
      const dur = Math.min(1600, 900 + Math.abs(to - from) * .3), t0 = performance.now(), ease = x => (1 - Math.cos(Math.PI * x)) / 2;   // a soft, even glide
      let stop = false; const halt = () => { stop = true; }, evs = ['wheel', 'touchstart', 'keydown'];
      evs.forEach(n => addEventListener(n, halt, { passive: true, once: true }));
      (function step(now) {
        if (stop) return;
        const k = Math.min(1, (now - t0) / dur); scrollTo({ top: from + (to - from) * ease(k), behavior: 'instant' });   // each step instant: html's own smooth scroll would fight it
        if (k < 1) requestAnimationFrame(step); else { evs.forEach(n => removeEventListener(n, halt)); done && done(); }
      })(t0);
    }
    // phone: a slim bar with «Masalını oluştur» stays at hand until the order form is on screen
    const bar = document.getElementById('buybar');
    if (bar && buyF && 'IntersectionObserver' in window) {
      // 17.11, her words: the bar stays at hand only on the way to the order form; once the form is reached it goes, and it does not
      // come back further down (over the details or «Diğer Masallarımız»); scrolling back up above the form brings it back
      let barTick = 0;
      const barPlace = () => { barTick = 0; bar.classList.toggle('away', buyF.getBoundingClientRect().top < innerHeight * .8); };   // the form's top within the upper 80 % of the screen, or above it
      addEventListener('scroll', () => { if (!barTick) barTick = requestAnimationFrame(barPlace); }, { passive: true }); addEventListener('resize', barPlace); barPlace();
      // «Masalını oluştur»: glides down to step 1, the hero's name. On a phone or tablet no focus, so no keyboard and no AutoFill bar
      // pops up on its own — they tap the field when ready; with a mouse the cursor waits in the field once the page has arrived
      bar.querySelector('a').addEventListener('click', e => {
        e.preventDefault();
        toName(() => { const inp = document.getElementById('kahraman'); if (inp && matchMedia('(hover: hover) and (pointer: fine)').matches) { try { inp.focus({ preventScroll: true }); } catch (x) { inp.focus(); } } });
      });
    }

    // Related
    // all our other stories: this collection first, then the others
    const others = PRODUCTS.filter(x => x.id !== p.id && x.type === p.type && x.status === 'hazir' && onSale(x) && !(x.aud && AUDIENCES[x.aud] && AUDIENCES[x.aud].hidden));
    const rel = [...others.filter(x => x.aud === p.aud), ...others.filter(x => x.aud !== p.aud)];
    const relEl = document.getElementById('related');
    if (rel.length && rel.every(x => x.type === 'kitap')) {   // the home page's cards in a grid, 2 / 3 in a row (17.11)
      relEl.className = 'coll-grid'; relEl.innerHTML = gridHTML(rel); litCards(relEl);
      smallCaps(document.getElementById('p-title')); fitTitles();
    } else { relEl.className = 'grid'; relEl.innerHTML = rel.map(p => card(p)).join(''); smallCaps(document.getElementById('p-title')); fitTitles(); }
    const rh = document.getElementById('related-head'); if (rh) rh.hidden = !rel.length;
    if (location.hash === '#inside' && document.getElementById('inside')) requestAnimationFrame(() => document.getElementById('inside').scrollIntoView());
    else scrollTo(0, 0);
  }
  addEventListener('hashchange', () => { if (document.body.dataset.product) return; show(); const b = document.getElementById('back'); if (b) b.href = backHref(); });
  show();
}

// slides: [src, alt, kind]; kind 'cover' / 'back' show in the upright cover frame, the rest are the pages
function setupViewer(slides, onCover) {
  let cur = 0;
  const img = document.getElementById('spread-img'), counter = document.getElementById('counter'), strip = document.getElementById('vthumbs');
  const frame = document.getElementById('spread'), box = document.getElementById('cover-box'), coverImg = document.getElementById('g-main');
  const pages = slides.filter(s => !s[2]).length;
  const label = i => slides[i][2] === 'cover' ? 'Kapak' : slides[i][2] === 'back' ? 'Arka kapak' : `${slides.slice(0, i).filter(s => !s[2]).length + 1} / ${pages}`;
  // every page as a thumbnail, so the whole book can be seen at a glance
  strip.innerHTML = slides.map(([src, alt, kind], i) => `<button type="button" data-i="${i}"${kind ? ' class="pt"' : ''} aria-label="${esc(label(i))}: ${esc(alt)}"><img src="${thumb(src)}" alt="" loading="lazy"></button>`).join('');
  function show(i, fade) {
    cur = (i + slides.length) % slides.length;
    const [src, alt, kind] = slides[cur];
    const apply = () => {
      frame.classList.toggle('on-cover', !!kind);
      box.hidden = !kind; img.hidden = !!kind;
      if (kind) {   // the cover in WebP (17.11), the JPEG if the phone cannot show it; not loaded twice
        const w = coverSrc(src, 'w');
        if (coverImg.getAttribute('src') !== w) { coverImg.onerror = () => { coverImg.onerror = null; coverImg.src = src; }; coverImg.src = w; }
        coverImg.alt = alt;
      } else { img.src = pageSrc(src); img.alt = alt; }
      onCover && onCover(kind === 'cover');
      frame.style.opacity = 1;
    };
    if (fade) { frame.style.opacity = .35; setTimeout(apply, 180); } else apply();
    counter.textContent = kind === 'cover' ? '' : label(cur);   // no «Kapak» under the cover (17.11)
    strip.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-current', String(k === cur)));
    const active = strip.children[cur];
    if (active && fade) strip.scrollTo({ left: active.offsetLeft - strip.clientWidth / 2 + active.clientWidth / 2, behavior: 'smooth' });
  }
  const go = i => show(i, true);
  show(0, false);
  strip.querySelectorAll('button').forEach((b, k) => { b.onclick = () => go(k); });
  document.getElementById('prev').onclick = e => { e.stopPropagation(); go(cur - 1); };
  document.getElementById('next').onclick = e => { e.stopPropagation(); go(cur + 1); };
  const all = slides.map(([src, alt]) => [src, alt]);
  document.getElementById('zoom').onclick = () => openLightbox(all, cur);
  swipe(frame, () => go(cur + 1), () => go(cur - 1));
  // 17.11, her words «görseli tıklayınca… görsel yukarı kalkıyor, kalkmasın»: on a phone a tap on the picture opens nothing
  // (the zoom view is the same width there and only jumped the picture up); «Büyüt» still opens it
  frame.addEventListener('click', () => { if (frame.dataset.swiped) { delete frame.dataset.swiped; return; } if (matchMedia('(max-width: 620px)').matches) return; openLightbox(all, cur); });
  frame.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') go(cur - 1);
    if (e.key === 'ArrowRight') go(cur + 1);
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLightbox(all, cur); }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.body.dataset.page === 'sepet') renderCart();
  if (document.body.dataset.page === 'ozel') renderSpecial();
  if (document.body.dataset.page === 'tesekkurler' && /siparis=MSL-/.test(location.search)) { cart.clear(); try { sessionStorage.removeItem(DRAFT_KEY); } catch (e) {} }
  document.querySelectorAll('[data-aud]').forEach(el => { if (AUDIENCES[el.dataset.aud] && AUDIENCES[el.dataset.aud].hidden) el.remove(); });
  // data-sell="boyama yapboz": shown while at least one of them is on sale
  // (hidden from the first paint by the style sheet, so a part that is not on sale never shows and then vanishes)
  document.querySelectorAll('[data-sell]').forEach(el => { if (!el.dataset.sell.split(' ').some(k => SELL[k])) el.remove(); else el.classList.add('sell-on'); });
  const setRows = document.querySelector('tr[data-set-rows]');
  if (setRows) {
    const sets = SETS.filter(st => st.items.length);
    setRows.outerHTML = sets.map((st, i) => `<tr${i ? '' : ' class="first"'}>${i ? '' : `<td rowspan="${sets.length}">Setler<br><small>sert kapaklı kitapla</small></td>`}<td class="opt">${st.name}: ${st.note.replace(/^Kitap/, 'kitap')}</td><td class="num">${fmt(setTotal(st))}</td></tr>`).join('');
  }
  renderChrome();
  cart.badge();
  const page = document.body.dataset.page;
  if (AUDIENCES[page]) renderCollection(page);
  if (page === 'urunler') dealRun();
  if (page === 'home') {
    // 15.12: the covers block on the first screen says the delivery date
    const hsEta = document.getElementById('hs-eta');
    if (hsEta) hsEta.textContent = `${etaAt()} · ücretsiz kargo`;
    // the seal on the first screen is a button: it glides to the psychologist's strip at the bottom of the page
    const seal = document.querySelector('.psy-seal'), strip = document.getElementById('uzman-onayi');
    if (seal && strip) seal.addEventListener('click', e => {
      e.preventDefault();
      strip.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: innerWidth < 720 ? 'start' : 'center' });
      // the frame lights up once the strip has arrived in front of us, not while the page is still moving (17.11)
      strip.classList.remove('flash');
      let t0 = 0, last = -1;
      const wait = now => {
        const r = strip.getBoundingClientRect(), still = Math.abs(r.top - last) < 1; last = r.top;
        if (!t0) t0 = now;
        if ((still && r.top < innerHeight && r.bottom > 0) || now - t0 > 2500) { void strip.offsetWidth; strip.classList.add('flash'); return; }
        requestAnimationFrame(wait);
      };
      setTimeout(() => requestAnimationFrame(wait), 120);
    });
    // the story books, with their prices, just below the opening scene
    // the story books, a boy's and a girl's in turn
    const all = PRODUCTS.filter(p => p.type === 'kitap' && p.status === 'hazir' && onSale(p));
    const boys = all.filter(p => p.aud === 'erkek'), girls = all.filter(p => p.aud === 'kiz');
    const books = [];
    for (let i = 0; i < Math.max(boys.length, girls.length); i++) { if (boys[i]) books.push(boys[i]); if (girls[i]) books.push(girls[i]); }
    books.push(...all.filter(p => !books.includes(p)));
    const g = document.getElementById('home-grid');
    if (g) {
      // 17.11: two swipe rows, «Kız Çocukları İçin» and «Erkek Çocukları İçin» (the order of the windows on the first screen),
      // each with «Tümü (n) ›» to its collection; dots under a row, gold arrows on a computer
      const rows = Object.entries(AUDIENCES).filter(([, a]) => !a.hidden).map(([k, a]) => [a, all.filter(p => p.aud === k), k]).filter(([, l]) => l.length);
      g.innerHTML = rows.map(([a, list, k]) => `<div class="row-head" data-aud="${k}"><a class="row-ico" href="${a.page}" aria-label="${a.name}: bütün masallar"></a><h3><span>${a.name.replace(/ları$|leri$/, m => m + 'na')}</span> <span>Özel Masallar</span></h3><i class="row-line" aria-hidden="true"></i><a href="${a.page}">Tümü (${list.length}) ›</a></div>
        ${rowHTML(list, a.name + ' masalları')}`).join('');
      // 17.11: each card's ground is its own cover (a small copy), blurred; the titles in hand-made small capitals; the window medallions
      litCards(g);
      g.querySelectorAll('.row-head').forEach(h => {
        const hero = HEROES.find(x => AUDIENCES[h.dataset.aud] && x.href === AUDIENCES[h.dataset.aud].page), box = h.querySelector('.row-ico');
        if (!hero || !box) return;
        // the window is drawn at its own size (the figure is scaled for 512 × 704), then the square around the figure goes into the circle
        const art = drawHeroCard(hero), sq = document.createElement('canvas'); sq.width = sq.height = 160;
        sq.getContext('2d').drawImage(art, 35, 202, 460, 460, 0, 0, 160, 160);   // the figure (with the star / the sword) fills the circle
        const img = new Image(); img.alt = ''; box.appendChild(img);
        if (sq.toBlob) sq.toBlob(b => { img.src = URL.createObjectURL(b); }); else img.src = sq.toDataURL();   // encoded off the main thread (17.11)
      });
      fitTitles();
      g.querySelectorAll('.row-wrap').forEach(w => rowNav(w));
      dealRun();
    }
  }
  if (page === 'urun') {
    dealRun();   // the running campaign line at the top, as on the home page
    // old urun.html#id links forward to the product's own page
    const p = currentProduct();
    if (!document.body.dataset.product && p) { location.replace(productHref(p)); return; }
    renderProduct();
  }
});

/* ---------- the gift (09.12, her words: the same look as artucky.com) — one multi-use code for everyone. The countdown runs to the
   real end of the offer (a timer that starts again at every visit would be a false claim). The e-mail and the tick go to the
   order worker (/api/hediye), which keeps them; the list is on its /admin/hediye page. ---------- */
const GIFT = { code: 'MASALRTK250', off: 250, until: '2026-12-20T23:59:59+03:00', untilText: '20 Aralık' };
(function giftSetup() {
  const run = () => {
    const page = document.body.dataset.page;
    if (!GIFT || Date.now() > Date.parse(GIFT.until) || ['sepet', 'siparis', 'tesekkurler', 'ozel'].includes(page)) return;   // ozel: a special order takes no codes (15.12)
    const KEY = 'masaliya-hediye';
    let st = {}; try { st = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
    const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} };
    if (st.closed && Date.now() - st.closed < 864e5 && !st.email) return;   // closed with × : not again today
    const ICON = '<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="13" width="22" height="14" rx="1.5"/><path d="M3.5 9h25v4h-25zM16 9v18M16 9c-2-4.5-8-5-8-1.6C8 9.4 13 9 16 9zm0 0c2-4.5 8-5 8-1.6C24 9.4 19 9 16 9z"/></svg>';
    const tag = document.createElement('div');
    tag.className = 'gift-tag';
    tag.innerHTML = '<button type="button" class="gift-x" aria-label="Kapat">×</button>';   // only the small × now: «HEDİYE» is in the ring
    const fab = document.createElement('button');
    fab.type = 'button'; fab.className = 'gift-fab'; fab.setAttribute('aria-label', 'Hediyeni aç');
    // 09.12, her words «очень дёшево смотрится… как плашка у психолога»: the badge is drawn exactly like the psychologist's seal —
    // the same scalloped gold edge, «HEDİYE» in burgundy inside the gold ring, a burgundy middle with a gold gift; smaller than
    // the seal; no amount on it (her words: the sum shows only after the gold is scratched)
    fab.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true" focusable="false"><defs>
      <radialGradient id="gs-g" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#f4dfb3"/><stop offset=".55" stop-color="#e2b56b"/><stop offset="1" stop-color="#b98a43"/></radialGradient>
      <radialGradient id="gs-b" cx="40%" cy="35%" r="75%"><stop offset="0" stop-color="#8a4a52"/><stop offset=".75" stop-color="#4a1620"/></radialGradient>
      <path id="gs-t" d="M 31,100 A 69,69 0 0 1 169,100"/><path id="gs-u" d="M 20,100 A 80,80 0 0 0 180,100"/></defs>
      <path d="M100.00,1.00L109.72,7.51L120.58,3.16L128.74,11.55L140.27,9.56L146.50,19.46L158.19,19.91L162.23,30.89L173.57,33.76L175.24,45.34L185.74,50.50L184.96,62.17L194.15,69.41L190.97,80.66L198.46,89.65L193.00,100.00L198.46,110.35L190.97,119.34L194.15,130.59L184.96,137.83L185.74,149.50L175.24,154.66L173.57,166.24L162.23,169.11L158.19,180.09L146.50,180.54L140.27,190.44L128.74,188.45L120.58,196.84L109.72,192.49L100.00,199.00L90.28,192.49L79.42,196.84L71.26,188.45L59.73,190.44L53.50,180.54L41.81,180.09L37.77,169.11L26.43,166.24L24.76,154.66L14.26,149.50L15.04,137.83L5.85,130.59L9.03,119.34L1.54,110.35L7.00,100.00L1.54,89.65L9.03,80.66L5.85,69.41L15.04,62.17L14.26,50.50L24.76,45.34L26.43,33.76L37.77,30.89L41.81,19.91L53.50,19.46L59.73,9.56L71.26,11.55L79.42,3.16L90.28,7.51L100.00,1.00Z" fill="url(#gs-g)"/>
      <circle cx="100" cy="100" r="88" fill="none" stroke="#6b1d2a" stroke-width="1.4" opacity=".55"/><circle cx="100" cy="100" r="54" fill="url(#gs-b)" stroke="#6b1d2a" stroke-width="2"/>
      <circle cx="100" cy="100" r="48" fill="none" stroke="#e2b56b" stroke-width="1" opacity=".7"/>
      <g class="gift-box-ico" fill="none" stroke="#f4dfb3" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">
        <rect x="76" y="93" width="48" height="12" rx="2.5"/><rect x="80" y="105" width="40" height="26" rx="2.5"/><path d="M100 93 V131"/>
        <path d="M100 92 C94 79 80 76 80 85 C80 91 92 92 100 92 Z M100 92 C106 79 120 76 120 85 C120 91 108 92 100 92 Z"/></g>
      <g font-family="Jost, 'Avenir Next', sans-serif" font-weight="600" fill="#4a1620">
        <text font-size="27" letter-spacing="5"><textPath href="#gs-t" startOffset="50%" text-anchor="middle">HEDİYE</textPath></text>
        <text font-size="21" letter-spacing="2"><textPath href="#gs-u" startOffset="50%" text-anchor="middle">KAZI, KEŞFET</textPath></text></g></svg>`;
    document.body.append(tag, fab);
    // the place: above the girls' window, level with the seal, on the home page's first screen; else the bottom-left corner
    const door = document.querySelector('a.door[href="kizlar.html"] .door-art'), seal = document.querySelector('.psy-seal');
    const place = () => {
      const up = page === 'home' && seal && scrollY < innerHeight * .55 && innerWidth < 1001;   // 15.12: the windows are gone, the badge follows the seal
      [fab, tag].forEach(el => { el.classList.toggle('gift-abs', !!up); el.style.left = el.style.top = el.style.bottom = ''; });
      if (!up) { const r = fab.getBoundingClientRect(); tag.style.left = (r.right - 13) + 'px'; tag.style.top = (r.top - 9) + 'px'; /* the × at the badge's top-right corner, off the letters */ tag.style.bottom = 'auto'; return; }
      const s = seal.getBoundingClientRect();
      const cx = Math.min(32 + fab.offsetWidth / 2, s.left - fab.offsetWidth / 2 - 10) + scrollX, cy = s.top + s.height / 2 + scrollY;   // 15.12: near the left edge (her «чуть левее»), but off the gold frame («чтобы на рамку не заезжало»)
      fab.style.left = (cx - fab.offsetWidth / 2) + 'px'; fab.style.top = (cy - fab.offsetHeight / 2) + 'px';
      tag.style.left = (cx - fab.offsetWidth / 2 - 9) + 'px'; tag.style.top = (cy - fab.offsetHeight / 2 - 9) + 'px';   // the × at the top left (at the right it sat on the letters and the seal)
    };
    // 12.12: on a phone the badge sat on top of the «Sert Kapak 2.900 TL» card and on the pages strip — it steps aside while they are on screen
    const clear = () => {
      const hide = ['#buy', '.thumbs', '.vthumbs'].some(sel => {
        const n = document.querySelector(sel);
        if (!n) return false;
        const r = n.getBoundingClientRect();
        return r.bottom > 40 && r.top < innerHeight - 30;
      });
      [fab, tag].forEach(el => el.classList.toggle('gift-off', hide));
    };
    const both = () => { place(); clear(); };
    both(); addEventListener('scroll', both, { passive: true }); addEventListener('resize', both); addEventListener('load', both);
    // the book page builds itself after load, so look again for a few seconds
    const poll = setInterval(clear, 500); setTimeout(() => clearInterval(poll), 12000);
    const modal = document.createElement('div');
    modal.className = 'gift-modal'; modal.hidden = true; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'Hediyeni Kazı');
    modal.innerHTML = `<div class="gift-card">
      <button class="gift-close" type="button" aria-label="Kapat">×</button>
      <div class="gift-timer" aria-label="Kampanyanın bitmesine kalan süre"><span><b>00</b><small>GÜN</small></span><i>:</i><span><b>00</b><small>SAAT</small></span></div>
      <p class="gift-eyebrow">YILBAŞI HEDİYEN SENİNLE ✨</p>
      <h2>Hediyeni Kazı <span>♡</span></h2>
      <p class="gift-quote"><span style="white-space:nowrap">" Yılbaşı hediyen seni bekliyor. "</span> Kazı, indirimini keşfet.</p>
      <div class="gift-box gift-s1">
        <div class="gift-scratch"><span class="gift-amount">${GIFT.off} TL</span><span class="gift-what">indirim · tüm ürünlerde</span><canvas aria-hidden="true"></canvas></div>
      </div>
      <form class="gift-box gift-s2" hidden novalidate>
        <h3>Son bir adım kaldı:</h3>
        <p>E-posta adresini gir, ${GIFT.off} TL indirim kodun bu ekranda gösterilsin.</p>
        <input type="email" name="email" placeholder="ornek@eposta.com" autocomplete="email" inputmode="email" required>
        <label class="gift-ok"><input type="checkbox" name="ok"><span>Kampanya e-postaları almak istiyorum.</span></label>
        <button class="gift-go" type="submit">Kodumu göster</button>
        <p class="gift-err" aria-live="polite"></p>
      </form>
      <div class="gift-box gift-s3" hidden>
        <h3>${GIFT.off} TL indirim kodun:</h3>
        <p>Sepette «Promosyon kodu» alanına yaz.</p>
        <div class="gift-code"><b>${GIFT.code}</b><button type="button" class="gift-copy">Kopyala</button></div>
        <a class="gift-go" href="index.html#home-grid">Masallara bak</a>
      </div>
      <p class="gift-foot">Tüm ürünlerde · ${GIFT.untilText}’a kadar · <a href="kvkk.html" target="_blank">KVKK</a></p>
    </div>`;
    document.body.appendChild(modal);
    const $ = s => modal.querySelector(s);
    const box = $('.gift-scratch'), cv = box.querySelector('canvas'), s1 = $('.gift-s1'), form = $('.gift-s2'), s3 = $('.gift-s3');
    // the countdown to the real end of the offer: days and hours, on the last day hours and minutes
    const tick = () => {
      const left = Math.max(0, Date.parse(GIFT.until) - Date.now()), d = Math.floor(left / 864e5), h = Math.floor(left / 36e5) % 24, m = Math.floor(left / 6e4) % 60;
      const cells = d ? [[d, 'GÜN'], [h, 'SAAT']] : [[h, 'SAAT'], [m, 'DAKİKA']];
      modal.querySelectorAll('.gift-timer > span').forEach((el, i) => { el.querySelector('b').textContent = String(cells[i][0]).padStart(2, '0'); el.querySelector('small').textContent = cells[i][1]; });
    };
    const showDone = () => { s1.hidden = true; form.hidden = true; s3.hidden = false; };
    const reveal = () => { if (box.classList.contains('done')) return; box.classList.add('done'); setTimeout(() => { s1.hidden = true; form.hidden = false; }, 900); };
    let painted = false;
    const paint = () => {
      const r = box.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
      const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
      const g = c.createLinearGradient(0, 0, r.width, r.height);
      g.addColorStop(0, '#f6dfa0'); g.addColorStop(.45, '#d6a64d'); g.addColorStop(.7, '#f0cf82'); g.addColorStop(1, '#a87a2c');
      c.fillStyle = g; c.fillRect(0, 0, r.width, r.height);
      c.fillStyle = 'rgba(255,255,255,.5)';
      for (let i = 0; i < 60; i++) { const x = (i * 97) % r.width, y = (i * 53) % r.height; c.beginPath(); c.arc(x, y, (i % 3) * .6 + .6, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(60,38,10,.6)'; c.font = '600 15px Jost, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('✦  BURAYI KAZI  ✦', r.width / 2, r.height / 2);
      painted = true;
    };
    let last = null, moves = 0;
    const scratch = (x, y) => {
      const c = cv.getContext('2d'); c.globalCompositeOperation = 'destination-out'; c.lineCap = 'round'; c.lineWidth = 38;
      c.beginPath(); if (last) c.moveTo(last.x, last.y); else c.moveTo(x - .1, y); c.lineTo(x, y); c.stroke(); last = { x, y };
      if (++moves % 8 === 0) {   // how much of the gold is gone
        const d = c.getImageData(0, 0, cv.width, cv.height).data; let clear = 0, n = 0;
        for (let i = 3; i < d.length; i += 64) { n++; if (d[i] < 40) clear++; }
        if (clear / n > .45) reveal();
      }
    };
    const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); last = null; scratch(...at(e)); });
    cv.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') scratch(...at(e)); });
    cv.addEventListener('pointerup', () => { last = null; });
    let timer;
    const open = () => {
      modal.hidden = false; document.documentElement.style.overflow = 'hidden'; tag.classList.add('gift-off'); fab.classList.add('gift-off');
      tick(); timer = setInterval(tick, 20000);
      if (st.email) showDone(); else if (!painted) requestAnimationFrame(paint);
    };
    const close = () => { modal.hidden = true; document.documentElement.style.overflow = ''; tag.classList.remove('gift-off'); fab.classList.remove('gift-off'); clearInterval(timer); };
    fab.addEventListener('click', open);
        tag.querySelector('.gift-x').addEventListener('click', () => { tag.remove(); fab.remove(); st.closed = Date.now(); save(); });
    $('.gift-close').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const email = form.email.value.trim(), err = $('.gift-err'), go = form.querySelector('.gift-go');
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) { err.textContent = 'E-posta adresini kontrol eder misin?'; form.email.focus(); return; }
      err.textContent = ''; go.disabled = true;
      // the order worker keeps the address and the consent; if it does not answer in time the visitor still gets the code
      try {
        const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 7000);
        await fetch(ORDER_API + '/api/hediye', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, ok: form.ok.checked }), signal: ctl.signal });
        clearTimeout(to);
      } catch (x) {}
      st.email = email; st.ok = form.ok.checked; st.at = Date.now(); save();
      showDone();
    });
    $('.gift-copy').addEventListener('click', async e => {
      try { await navigator.clipboard.writeText(GIFT.code); e.target.textContent = 'Kopyalandı ✓'; } catch (x) { e.target.textContent = GIFT.code; }
    });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
