// Live Nepal time: the sky follows the clock in Kathmandu (UTC+5:45), and a festival that is on in Nepal today
// is shown as it is happening. Dragging the time slider or picking a time switches it off.
const KEY = 'explore-kathmandu-live-v1';
const NPT = 5 * 60 + 45;   // Nepal Standard Time, minutes ahead of UTC (no daylight saving)

export function nepalMinutes(date = new Date()) { return ((date.getUTCHours() * 60 + date.getUTCMinutes() + date.getUTCSeconds() / 60 + NPT) % 1440 + 1440) % 1440; }
export const nepalDayFraction = (date = new Date()) => nepalMinutes(date) / 1440;
export function nepalDate(date = new Date()) { return new Date(date.getTime() + NPT * 60000).toISOString().slice(0, 10); }
export const festivalsOn = (festivals, day) => (festivals || []).filter(f => f.start <= day && day <= f.end);
export const isNight = t => t > .8 || t < .22;

export function installLiveTime(app, store, { festivalsUrl = 'data/festivals.json' } = {}) {
  let on = true;
  try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
  if (new URLSearchParams(location.search).has('t') || new URLSearchParams(location.search).has('film')) on = false;
  const chip = document.createElement('button');
  chip.type = 'button'; chip.className = 'live-chip'; chip.title = 'Follow the time in Kathmandu right now';
  document.querySelector('#timebar .tb-now')?.after(chip);
  let lastNight = null, festivals = null, announced = false, timer = 0;
  const label = () => {
    const m = Math.floor(nepalMinutes()), h = Math.floor(m / 60), mm = String(m % 60).padStart(2, '0');
    chip.innerHTML = `<span class="dot"></span><span>Live</span>${on ? `<span class="live-t"> · ${(h + 11) % 12 + 1}:${mm} ${h < 12 ? 'AM' : 'PM'} in Kathmandu</span>` : ''}`;
    chip.setAttribute('aria-pressed', String(on)); chip.classList.toggle('on', on);
  };
  const apply = (jump = false) => {
    if (!on) return label();
    const t = nepalDayFraction(), night = isNight(t);
    // Day and night looks carry a preset time of their own, so switch the look first and set the clock after it.
    if (night !== lastNight) { lastNight = night; activateOnce(night ? 'night' : 'day'); jump = true; }
    store.set('timeTarget', t); if (jump) store.set('time', t);
    label();
  };
  const activateOnce = id => { const ex = app.experiences, e = ex?.get?.(id); if (!e || ex.active?.[e.layer] === id) return false; return ex.activate(id); };
  const announce = () => {
    if (announced || !on || !festivals || store.get('phase') !== 'explore') return;
    announced = true;
    const today = festivalsOn(festivals, nepalDate());
    if (!today.length) return;
    const f = today[0];
    if (f.exp) { activateOnce(f.exp); const t = nepalDayFraction(); store.set('timeTarget', t); store.set('time', t); }
    store.emit('toast', `Today in Kathmandu: <b>${f.name}</b>${f.where ? ` · ${f.where}` : ''}`);
  };
  const set = (value, jump = true) => {
    on = value; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {}
    if (on) { lastNight = null; apply(jump); announce(); } else label();
  };
  chip.addEventListener('click', () => set(!on));
  // Choosing a time by hand ends live time.
  document.querySelector('#time-slider')?.addEventListener('input', () => on && set(false));
  document.querySelectorAll('[data-time]').forEach(b => b.addEventListener('click', () => on && set(false), true));
  fetch(festivalsUrl).then(r => r.json()).then(d => { festivals = d.festivals; announce(); }).catch(() => {});
  store.on('phase', p => { if (p === 'explore') { apply(true); announce(); } });
  const tick = (first = false) => { if (on && store.get('phase') === 'explore') apply(first); timer = setTimeout(tick, 30000); };
  tick(true); label();
  return { get on() { return on; }, set, stop() { clearTimeout(timer); } };
}
