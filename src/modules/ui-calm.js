// Fades the interface out while the visitor just looks at the city: after `idleMs` without a free pointer move
// (orbit drags don't count), key press or open panel, body gets .ui-idle; any of those bring it straight back.
export function installCalmChrome({ idleMs = 4500, doc = document, win = window, busy = () => false } = {}) {
  const body = doc.body; let timer = 0, dragging = false;
  const open = () => !!doc.querySelector('#panel:not([hidden]),#card:not([hidden]),.search:not([hidden]),dialog[open],#tourbar:not([hidden])') ||
    !!doc.activeElement?.closest?.('#topbar,#bottombar,#panel,#card') || busy();
  const arm = () => { clearTimeout(timer); timer = setTimeout(() => { if (open()) return arm(); body.classList.add('ui-idle'); }, idleMs); };
  const wake = () => { body.classList.remove('ui-idle'); arm(); };
  win.addEventListener('pointerdown', e => { dragging = e.target?.tagName === 'CANVAS'; if (!dragging) wake(); }, { passive: true });
  win.addEventListener('pointerup', () => { dragging = false; arm(); }, { passive: true });
  win.addEventListener('pointermove', e => { if (!dragging && e.buttons === 0 && e.pointerType === 'mouse') wake(); }, { passive: true });
  win.addEventListener('keydown', e => { if (!/^(Key[WASDQE]|Arrow|Shift)/.test(e.code)) wake(); });
  win.addEventListener('focusin', wake);
  arm();
  return { wake, get idle() { return body.classList.contains('ui-idle'); } };
}
