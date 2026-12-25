// Shop signs and shop interiors for the city's procedural buildings, drawn once into two canvas atlases.
// The building shader picks a tile per shop (by its hash), so every shop on every street gets a readable
// signboard (Nepali name, English line, phone number) and an open shop shows real goods on its shelves
// instead of coloured noise.

export const SIGN_COLS = 4, SIGN_ROWS = 12, GOODS_COLS = 8, GOODS_ROWS = 6;

// [Nepali, English, board colour, text colour, kind of goods inside]
export const SHOPS = [
  ['श्री गणेश स्टोर्स', 'SHREE GANESH STORES', '#b71c1c', '#fff8e1', 'grocery'],
  ['लक्ष्मी फेन्सी स्टोर', 'LAXMI FANCY STORE', '#f9a825', '#1a237e', 'fancy'],
  ['सगरमाथा इलेक्ट्रोनिक्स', 'SAGARMATHA ELECTRONICS', '#0d47a1', '#ffffff', 'electronics'],
  ['न्यू रोड मोबाइल सेन्टर', 'NEW ROAD MOBILE CENTRE', '#1b5e20', '#ffffff', 'phones'],
  ['अन्नपूर्ण टेलर्स', 'ANNAPURNA TAILORS', '#4a148c', '#fce4ec', 'cloth'],
  ['काठमाडौं स्विट्स', 'KATHMANDU SWEETS & BAKERY', '#e65100', '#fffde7', 'sweets'],
  ['मनकामना ज्वेलर्स', 'MANAKAMANA JEWELLERS', '#3e2723', '#ffd54f', 'jewellery'],
  ['हिमालयन फुटवेयर', 'HIMALAYAN FOOTWEAR', '#263238', '#ffeb3b', 'shoes'],
  ['बुद्ध पश्मिना हाउस', 'BUDDHA PASHMINA HOUSE', '#880e4f', '#ffffff', 'pashmina'],
  ['एभरेस्ट मम: सेन्टर', 'EVEREST MO:MO CENTRE', '#c62828', '#ffffff', 'food'],
  ['श्री राम भाँडा पसल', 'SHREE RAM BHANDA PASAL', '#004d40', '#e0f2f1', 'pots'],
  ['नेपाल फार्मेसी', 'NEPAL PHARMACY', '#2e7d32', '#ffffff', 'pharmacy'],
  ['पशुपति हार्डवेयर', 'PASHUPATI HARDWARE', '#ff8f00', '#212121', 'hardware'],
  ['साथी पुस्तक भण्डार', 'SATHI PUSTAK BHANDAR', '#1565c0', '#fffde7', 'books'],
  ['सुनौलो साडी घर', 'SUNAULO SAREE GHAR', '#ad1457', '#fff3e0', 'saree'],
  ['मिलन टि स्टल', 'MILAN TEA STALL', '#5d4037', '#ffe0b2', 'food'],
  ['ज्योति किराना पसल', 'JYOTI KIRANA PASAL', '#f57f17', '#3e2723', 'grocery'],
  ['ग्लोबल कम्प्युटर', 'GLOBAL COMPUTER CARE', '#01579b', '#e1f5fe', 'electronics'],
  ['रारा फेसन', 'RARA FASHION', '#212121', '#f48fb1', 'cloth'],
  ['तारा फोटो स्टुडियो', 'TARA PHOTO STUDIO', '#6a1b9a', '#ffffff', 'photo'],
  ['कृष्ण जनरल स्टोर', 'KRISHNA GENERAL STORE', '#d84315', '#ffffff', 'grocery'],
  ['बागमती स्पोर्ट्स', 'BAGMATI SPORTS', '#00695c', '#ffffff', 'sports'],
  ['ओम ट्रेकिङ गियर', 'OM TREKKING GEAR', '#33691e', '#f1f8e9', 'trekking'],
  ['सिंगिङ बोल हाउस', 'SINGING BOWL HOUSE', '#795548', '#ffecb3', 'bowls'],
  ['भक्तपुर जुजु धौ', 'BHAKTAPUR JUJU DHAU', '#fbc02d', '#b71c1c', 'sweets'],
  ['नमस्ते कस्मेटिक्स', 'NAMASTE COSMETICS', '#ec407a', '#ffffff', 'fancy'],
  ['शिव शक्ति ट्रेडर्स', 'SHIVA SHAKTI TRADERS', '#37474f', '#ffcc80', 'hardware'],
  ['जनकपुर सिल्क', 'JANAKPUR SILK', '#bf360c', '#fff8e1', 'saree'],
  ['चन्द्रागिरि मोबाइल', 'CHANDRAGIRI MOBILE', '#283593', '#fff176', 'phones'],
  ['अमृत औषधि पसल', 'AMRIT AUSHADHI PASAL', '#43a047', '#ffffff', 'pharmacy'],
  ['ठमेल ह्यान्डिक्राफ्ट', 'THAMEL HANDICRAFT', '#4e342e', '#ffd180', 'bowls'],
  ['काठमाडौं किचन', 'KATHMANDU KITCHEN', '#8d1c1c', '#ffffff', 'food'],
  ['गोरखा भाँडा भण्डार', 'GORKHA BHANDA BHANDAR', '#006064', '#ffffff', 'pots'],
  ['महालक्ष्मी गोल्ड', 'MAHALAXMI GOLD & SILVER', '#4a2c0a', '#ffe082', 'jewellery'],
  ['न्यू फेसन कलेक्सन', 'NEW FASHION COLLECTION', '#c2185b', '#ffffff', 'cloth'],
  ['विश्व बुक्स', 'BISHWA BOOKS & STATIONERY', '#0277bd', '#ffffff', 'books'],
  ['सुर्य शुज', 'SURYA SHOES', '#e53935', '#ffffff', 'shoes'],
  ['हरियाली फलफूल', 'HARIYALI FRUITS', '#558b2f', '#ffffff', 'fruit'],
  ['माउन्टेन कफी', 'MOUNTAIN COFFEE HOUSE', '#3e2723', '#d7ccc8', 'food'],
  ['प्रगति स्टेसनरी', 'PRAGATI STATIONERY', '#fdd835', '#0d47a1', 'books'],
  ['तिब्बती कार्पेट', 'TIBETAN CARPETS', '#7b1f1f', '#ffd54f', 'carpet'],
  ['डिजिटल वर्ल्ड', 'DIGITAL WORLD', '#000000', '#00e5ff', 'electronics'],
  ['सप्तकोशी किराना', 'SAPTAKOSHI KIRANA', '#1e88e5', '#ffffff', 'grocery'],
  ['ढाका टोपी पसल', 'DHAKA TOPI PASAL', '#6d4c41', '#fff8e1', 'cloth'],
  ['रत्न पार्क मेडिकल', 'RATNA PARK MEDICAL', '#00897b', '#ffffff', 'pharmacy'],
  ['नयाँ बजार स्टिल', 'NAYA BAZAR STEEL', '#546e7a', '#ffffff', 'pots'],
  ['सिद्धार्थ ट्राभल्स', 'SIDDHARTHA TOURS & TRAVELS', '#0d47a1', '#ffeb3b', 'travel'],
  ['मैत्री फोटोकपी', 'MAITRI PHOTOCOPY & PRINT', '#ff7043', '#ffffff', 'photo'],
];

const GOODS_KINDS = ['grocery', 'fancy', 'electronics', 'phones', 'cloth', 'sweets', 'jewellery', 'shoes', 'pashmina', 'food', 'pots', 'pharmacy', 'hardware', 'books', 'saree', 'photo', 'sports', 'trekking', 'bowls', 'fruit', 'carpet', 'travel'];

function rnd(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = c => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

function fitText(ctx, text, maxW, size, weight, family) {
  let s = size; ctx.font = `${weight} ${s}px ${family}`;
  while (ctx.measureText(text).width > maxW && s > 8) { s -= 2; ctx.font = `${weight} ${s}px ${family}`; }
  return s;
}

const DEVA = '"Kohinoor Devanagari","Noto Sans Devanagari","Nirmala UI","Mangal","Devanagari Sangam MN",sans-serif';
const LATIN = '"Helvetica Neue",Arial,"Noto Sans",sans-serif';

// A signboard: flex-printed look with a border, Nepali name, English line and a phone number.
function drawSign(ctx, x, y, w, h, shop, r) {
  const [np, en, bg, fg] = shop;
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, shade(bg, 1.12)); g.addColorStop(1, shade(bg, .82));
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = fg; ctx.globalAlpha = .55; ctx.lineWidth = h * .025; ctx.strokeRect(x + h * .06, y + h * .06, w - h * .12, h - h * .12); ctx.globalAlpha = 1;
  // a logo roundel on the left on some boards
  let left = x + h * .14;
  if (r() < .55) {
    const cx = x + h * .48, cy = y + h * .5, rr = h * .3;
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = bg; ctx.font = `bold ${Math.round(rr * 1.2)}px ${DEVA}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(np.trim()[0], cx, cy + rr * .08);
    left = x + h * .88;
  }
  const cx = (left + x + w - h * .14) / 2, maxW = x + w - h * .14 - left;
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.shadowColor = 'rgba(0,0,0,.35)'; ctx.shadowOffsetY = h * .02; ctx.shadowBlur = h * .02;
  fitText(ctx, np, maxW, Math.round(h * .42), 'bold', DEVA); ctx.fillText(np, cx, y + h * .5);
  ctx.shadowColor = 'transparent';
  fitText(ctx, en, maxW, Math.round(h * .2), '800', LATIN); ctx.fillText(en, cx, y + h * .73);
  const tel = `☎ 01-${4200000 + Math.floor(r() * 799999)}, 98${Math.floor(r() * 1e8).toString().padStart(8, '0')}`;
  ctx.globalAlpha = .85; fitText(ctx, tel, maxW, Math.round(h * .1), '600', LATIN); ctx.fillText(tel, cx, y + h * .88); ctx.globalAlpha = 1;
}

// The inside of an open shop, seen through the shutter opening: back wall, shelves, goods, a counter, a tube light.
function drawGoods(ctx, x, y, w, h, kind, r) {
  const P = (a) => a[Math.floor(r() * a.length)];
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const wall = ctx.createLinearGradient(0, y, 0, y + h); wall.addColorStop(0, '#d9d3c4'); wall.addColorStop(1, '#8c8577');
  ctx.fillStyle = wall; ctx.fillRect(x, y, w, h);
  // tube light glow at the top
  const glow = ctx.createRadialGradient(x + w / 2, y + h * .05, 2, x + w / 2, y + h * .05, w * .8); glow.addColorStop(0, 'rgba(255,255,245,.9)'); glow.addColorStop(1, 'rgba(255,255,245,0)');
  ctx.fillStyle = glow; ctx.fillRect(x, y, w, h * .5);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x + w * .25, y + h * .03, w * .5, h * .012);
  const shelfC = P(['#6d4c41', '#8d6e63', '#9e9e9e', '#5d4037']);
  const rowsY = [.16, .34, .52], rowH = h * .15;
  const boxes = { grocery: ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#fb8c00', '#ffffff', '#8e24aa'], fancy: ['#ec407a', '#ab47bc', '#26c6da', '#ffca28', '#ffffff'], electronics: ['#212121', '#424242', '#bdbdbd', '#1565c0', '#ffffff'], phones: ['#111', '#333', '#e0e0e0', '#1976d2', '#d32f2f'], pharmacy: ['#ffffff', '#e3f2fd', '#c8e6c9', '#ef5350', '#1e88e5'], hardware: ['#ff7043', '#616161', '#fdd835', '#4e342e', '#9e9e9e'], books: ['#c62828', '#1565c0', '#2e7d32', '#f9a825', '#6a1b9a', '#ffffff', '#00838f'], photo: ['#212121', '#ffffff', '#e53935', '#1e88e5'], sports: ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#212121'], travel: ['#1e88e5', '#ffffff', '#fdd835'], food: ['#bf9b6a', '#e0c08a', '#ffffff', '#795548'] };
  const hang = { cloth: ['#c62828', '#1565c0', '#2e7d32', '#f9a825', '#6a1b9a', '#212121', '#ffffff', '#ef6c00'], pashmina: ['#880e4f', '#4a148c', '#bf360c', '#006064', '#f57f17', '#1a237e', '#c2185b', '#ede7f6'], saree: ['#d81b60', '#ff6f00', '#c62828', '#7b1fa2', '#00897b', '#fdd835', '#e91e63'], trekking: ['#d32f2f', '#1976d2', '#f57c00', '#388e3c', '#212121', '#fbc02d'], carpet: ['#7b1f1f', '#1f3a7b', '#b8860b', '#4e342e', '#8d1c1c'] };
  if (hang[kind]) {
    // garments hanging from rails, two rows, plus a stack of folded cloth at the bottom
    for (const ry of [.08, .42]) {
      ctx.fillStyle = '#9e9e9e'; ctx.fillRect(x, y + h * ry, w, h * .01);
      const n = 6 + Math.floor(r() * 4);
      for (let i = 0; i < n; i++) {
        const gx = x + (i + .2 + r() * .3) * w / n, gw = w / n * (.85 + r() * .3), gh = h * (kind === 'carpet' ? .3 : .22 + r() * .08);
        ctx.fillStyle = P(hang[kind]);
        if (kind === 'trekking') { ctx.beginPath(); ctx.moveTo(gx, y + h * ry); ctx.lineTo(gx + gw, y + h * ry); ctx.lineTo(gx + gw * 1.1, y + h * ry + gh); ctx.lineTo(gx - gw * .1, y + h * ry + gh); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(gx + gw * .48, y + h * ry, gw * .04, gh); }
        else { ctx.fillRect(gx, y + h * ry, gw * .9, gh); ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let k = 0; k < 3; k++) ctx.fillRect(gx + gw * (.15 + k * .25), y + h * ry, gw * .05, gh); if (kind !== 'cloth') { ctx.fillStyle = 'rgba(255,215,0,.5)'; ctx.fillRect(gx, y + h * ry + gh * .85, gw * .9, gh * .06); } }
      }
    }
    for (let i = 0; i < 7; i++) { ctx.fillStyle = P(hang[kind]); ctx.fillRect(x + w * (.05 + (i % 4) * .23), y + h * (.76 + Math.floor(i / 4) * .05), w * .2, h * .045); }
  } else if (kind === 'shoes') {
    rowsY.concat([.7]).forEach(ry => { ctx.fillStyle = shelfC; ctx.fillRect(x, y + h * ry + rowH * .8, w, h * .02); const n = 6; for (let i = 0; i < n; i++) { const sx = x + (i + .15) * w / n; ctx.fillStyle = P(['#3e2723', '#212121', '#795548', '#ffffff', '#d32f2f', '#1565c0', '#a1887f']); ctx.beginPath(); ctx.ellipse(sx + w / n * .35, y + h * ry + rowH * .62, w / n * .38, rowH * .18, 0, Math.PI, 0); ctx.fill(); ctx.fillRect(sx, y + h * ry + rowH * .62, w / n * .7, rowH * .14); } });
  } else if (kind === 'pots' || kind === 'bowls') {
    rowsY.concat([.7]).forEach(ry => { ctx.fillStyle = shelfC; ctx.fillRect(x, y + h * ry + rowH * .85, w, h * .02); const n = kind === 'bowls' ? 9 : 8; for (let i = 0; i < n; i++) { const px = x + (i + .5) * w / n, pr = w / n * (.3 + r() * .12); const gr = ctx.createLinearGradient(px - pr, 0, px + pr, 0); const base = kind === 'bowls' ? P(['#b8860b', '#c9a13b', '#8b5a2b', '#b87333']) : P(['#c9ccd0', '#b0b4b8', '#d7dadc', '#b87333']); gr.addColorStop(0, shade('#555555', 1)); gr.addColorStop(.35, '#ffffff'); gr.addColorStop(.6, base); gr.addColorStop(1, '#444'); ctx.fillStyle = gr; ctx.beginPath(); if (kind === 'bowls') ctx.ellipse(px, y + h * ry + rowH * .55, pr, pr * .7, 0, 0, Math.PI); else { ctx.ellipse(px, y + h * ry + rowH * .45, pr, rowH * .38, 0, 0, Math.PI * 2); } ctx.fill(); } });
  } else if (kind === 'jewellery') {
    ctx.fillStyle = '#3e2723'; ctx.fillRect(x, y, w, h); ctx.fillStyle = glow; ctx.fillRect(x, y, w, h * .5);
    for (let k = 0; k < 3; k++) { const ry = y + h * (.12 + k * .2); ctx.fillStyle = '#5d1a1a'; ctx.fillRect(x + w * .06, ry, w * .88, h * .15); for (let i = 0; i < 14; i++) { ctx.strokeStyle = P(['#ffd54f', '#ffca28', '#fff8e1']); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + w * (.1 + i * .061), ry + h * .04, w * .022, 0, Math.PI); ctx.stroke(); } }
    ctx.fillStyle = 'rgba(200,230,255,.35)'; ctx.fillRect(x, y + h * .7, w, h * .3);
  } else if (kind === 'sweets' || kind === 'fruit') {
    rowsY.forEach(ry => { ctx.fillStyle = shelfC; ctx.fillRect(x, y + h * ry + rowH * .85, w, h * .02); for (let i = 0; i < 4; i++) { ctx.fillStyle = kind === 'fruit' ? P(['#e53935', '#fb8c00', '#fdd835', '#7cb342', '#8e24aa']) : P(['#fff3e0', '#ffcc80', '#f8bbd0', '#a1887f', '#ffe082']); for (let k = 0; k < 9; k++) { ctx.beginPath(); ctx.arc(x + w * (i * .25 + .04 + (k % 3) * .07), y + h * ry + rowH * (.75 - Math.floor(k / 3) * .22), w * .03, 0, Math.PI * 2); ctx.fill(); } } });
  } else {
    // shelves of boxes, packets and bottles
    const pal = boxes[kind] || boxes.grocery;
    rowsY.forEach(ry => {
      ctx.fillStyle = shelfC; ctx.fillRect(x, y + h * ry + rowH * .9, w, h * .022);
      let bx = x + w * .02;
      while (bx < x + w * .98) {
        const bw = w * (.05 + r() * (kind === 'books' ? .025 : .08)), bh = rowH * (.45 + r() * .45);
        ctx.fillStyle = P(pal); ctx.fillRect(bx, y + h * ry + rowH * .9 - bh, bw, bh);
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(bx + bw * .15, y + h * ry + rowH * .9 - bh * .7, bw * .7, bh * .18);
        bx += bw + w * .006;
      }
    });
    if (kind === 'phones' || kind === 'electronics') { ctx.fillStyle = 'rgba(180,220,255,.35)'; ctx.fillRect(x + w * .05, y + h * .68, w * .9, h * .12); for (let i = 0; i < 7; i++) { ctx.fillStyle = '#111'; ctx.fillRect(x + w * (.08 + i * .125), y + h * .7, w * .07, h * .08); ctx.fillStyle = P(['#4fc3f7', '#81c784', '#ffb74d']); ctx.fillRect(x + w * (.085 + i * .125), y + h * .705, w * .06, h * .065); } }
  }
  // the counter in front, and the shopkeeper's stool / a poster
  ctx.fillStyle = P(['#5d4037', '#455a64', '#6d4c41', '#8d6e63']); ctx.fillRect(x, y + h * .82, w, h * .18);
  ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(x, y + h * .82, w, h * .015);
  const vg = ctx.createLinearGradient(x, 0, x + w, 0); vg.addColorStop(0, 'rgba(0,0,0,.45)'); vg.addColorStop(.15, 'rgba(0,0,0,0)'); vg.addColorStop(.85, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.45)');
  ctx.fillStyle = vg; ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// Two textures: signs (SIGN_COLS x SIGN_ROWS tiles) and shop interiors (GOODS_COLS x GOODS_ROWS tiles).
export function makeShopAtlases(THREE, { size = 2048 } = {}) {
  const tex = (canvas) => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; };
  const sc = document.createElement('canvas'); sc.width = size; sc.height = size;
  const sx = sc.getContext('2d'), sw = size / SIGN_COLS, sh = size / SIGN_ROWS, r = rnd(41);
  for (let i = 0; i < SIGN_COLS * SIGN_ROWS; i++) drawSign(sx, (i % SIGN_COLS) * sw + 2, Math.floor(i / SIGN_COLS) * sh + 2, sw - 4, sh - 4, SHOPS[i % SHOPS.length], r);
  const gc = document.createElement('canvas'); gc.width = size; gc.height = size;
  const gx = gc.getContext('2d'), gw = size / GOODS_COLS, gh = size / GOODS_ROWS, r2 = rnd(77);
  // the first SIGN tiles' shops get their own goods; the rest cycle through every kind
  for (let i = 0; i < GOODS_COLS * GOODS_ROWS; i++) drawGoods(gx, (i % GOODS_COLS) * gw, Math.floor(i / GOODS_COLS) * gh, gw, gh, i < SHOPS.length ? SHOPS[i][4] : GOODS_KINDS[i % GOODS_KINDS.length], r2);
  return { signs: tex(sc), goods: tex(gc), signCanvas: sc, goodsCanvas: gc };
}
