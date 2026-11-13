// Nepali / English. The choice comes from ?lang=, then the visitor's earlier choice, then the browser language.
// In Nepali, data files (landmarks, discoveries, tours) are merged with data/ne.json as they load, and interface
// text is swapped as it appears on screen, so the rest of the app doesn't need to know about languages.
const KEY = 'explore-kathmandu-lang-v1';

export function chooseLang({ query = '', stored = null, browser = 'en' } = {}) {
  const q = new URLSearchParams(query).get('lang');
  if (q === 'ne' || q === 'en') return q;
  if (stored === 'ne' || stored === 'en') return stored;
  return /^ne\b/i.test(browser || '') ? 'ne' : 'en';
}

// Merge Nepali content into a data file's JSON, by id.
export function mergeData(file, data, ne) {
  if (!ne || !data) return data;
  if (file === 'landmarks.json') {
    const list = data.landmarks || data;
    for (const l of list) { const t = ne.landmarks?.[l.id]; if (!t) continue; l.name_en = l.name; Object.assign(l, { local_name: l.name, name: t.name, subtitle: t.subtitle ?? l.subtitle, summary: t.summary ?? l.summary, facts: t.facts?.length === l.facts?.length ? t.facts : l.facts }); }
  } else if (file === 'discoveries.json') {
    for (const d of data.points || []) { const t = ne.discoveries?.[d.id]; if (t) { d.name_en = d.name; d.name = t.name; d.text = t.text; } }
  } else if (file === 'visit.json') {
    for (const [id, v] of Object.entries(data.sites || {})) { const t = ne.visit?.[id]; if (!t) continue; Object.assign(v, { hours: t.hours, best: t.best, time: t.time, tips: t.tips?.length === v.tips?.length ? t.tips : v.tips }); }
  } else if (file === 'tours.json') {
    for (const tour of data.tours || []) {
      const t = ne.tours?.[tour.id]; if (!t) continue;
      Object.assign(tour, { name: t.name, description: t.description, intro: t.intro ?? tour.intro, outro: t.outro ?? tour.outro });
      if (t.say?.length === tour.stops.length) tour.stops.forEach((s, i) => { s.say = t.say[i]; });
    }
  }
  return data;
}

const toDevanagari = s => String(s).replace(/\d/g, d => '०१२३४५६७८९'[d]);
// Interface text that is built with numbers in it.
export function translateText(text, ui) {
  const t = text.trim();
  if (!t) return null;
  if (ui[t]) return text.replace(t, ui[t]);
  let m;
  if ((m = t.match(/^In (\d+) days?$/))) return text.replace(t, `${toDevanagari(m[1])} दिनमा`);
  if ((m = t.match(/^Go to (.+)$/))) return text.replace(t, `${ui[m[1]] || m[1]} जानुहोस्`);
  if ((m = t.match(/^(\d+) stops$/))) return text.replace(t, `${toDevanagari(m[1])} ठाउँ`);
  if ((m = t.match(/^· (.+) in Kathmandu$/))) return text.replace(t, `· काठमाडौंमा ${m[1]}`);
  return null;
}

const browserEnv = typeof window !== 'undefined' && typeof document !== 'undefined';
export const lang = !browserEnv ? 'en' : (() => { let stored = null; try { stored = localStorage.getItem(KEY); } catch {} return chooseLang({ query: location.search, stored, browser: navigator.language }); })();
export function setLang(next) { try { localStorage.setItem(KEY, next); } catch {} const u = new URL(location.href); u.searchParams.delete('lang'); location.href = u.toString(); }

let neData = null;
if (browserEnv && lang === 'ne') {
  document.documentElement.lang = 'ne';
  neData = fetch('data/ne.json').then(r => r.json()).catch(() => null);
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const url = typeof input === 'string' ? input : input?.url || '';
    const file = (url.split('?')[0].match(/data\/(landmarks|discoveries|tours|visit)\.json$/) || [])[0];
    const res = await realFetch(input, init);
    if (!file || !res.ok) return res;
    const [data, ne] = await Promise.all([res.clone().json(), neData]);
    return new Response(JSON.stringify(mergeData(file.slice(5), data, ne)), { status: 200, headers: { 'content-type': 'application/json' } });
  };
  neData.then(ne => {
    if (!ne) return;
    const ui = ne.ui || {};
    const attrs = ['title', 'aria-label', 'placeholder'];
    // the small line over a card's title keeps the English name, so both scripts show
    const fixNode = n => { if (n.parentElement?.matches?.('#card .local')) return; const v = translateText(n.nodeValue, ui); if (v != null && v !== n.nodeValue) n.nodeValue = v; };
    const fixEl = el => { for (const a of attrs) { const v = el.getAttribute?.(a); if (v && ui[v]) el.setAttribute(a, ui[v]); } };
    const walk = root => {
      if (root.nodeType === 3) return fixNode(root);
      if (root.nodeType !== 1 || root.closest?.('script,style')) return;
      fixEl(root); root.querySelectorAll?.('[title],[aria-label],[placeholder]').forEach(fixEl);
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) fixNode(n);
    };
    walk(document.body);
    new MutationObserver(list => { for (const m of list) { if (m.type === 'characterData') fixNode(m.target); else if (m.type === 'attributes') fixEl(m.target); else m.addedNodes.forEach(walk); } })
      .observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: attrs });
  });
}

// The switch: in the top bar, and on the welcome screen.
function addSwitch() {
  const label = lang === 'ne' ? 'English' : 'नेपाली';
  const make = cls => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.lang = lang === 'ne' ? 'en' : 'ne'; b.textContent = label; b.title = lang === 'ne' ? 'Switch to English' : 'नेपालीमा हेर्नुहोस्'; b.onclick = () => setLang(lang === 'ne' ? 'en' : 'ne'); return b; };
  document.querySelector('.top-tools')?.prepend(make('icon-btn lang-btn'));
  document.querySelector('#intro')?.append(make('intro-lang'));
}
if (browserEnv) document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', addSwitch) : addSwitch();
