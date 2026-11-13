// Tour narration: the browser's own speech voice, with captions on screen for anyone with the voice off
// (or no speech support). Nothing is downloaded and nothing leaves the device.
const KEY = 'explore-kathmandu-voice-v1';
const synth = typeof speechSynthesis !== 'undefined' ? speechSynthesis : null;
let voiceOn = true;
try { voiceOn = localStorage.getItem(KEY) !== 'off'; } catch {}

// A clear English voice: a few well-known natural voices first, then any English one.
function pickVoice() {
  const voices = synth?.getVoices() || [];
  // In Nepali: a Nepali voice, else Hindi (it reads Devanagari); with neither, the captions carry the tour.
  if (document.documentElement.lang === 'ne') return voices.find(v => /^ne/i.test(v.lang)) || voices.find(v => /^hi/i.test(v.lang)) || null;
  const prefer = [/Samantha/i, /Daniel/i, /Google UK English Female/i, /Google US English/i, /Karen/i, /Serena/i, /Natural/i];
  for (const p of prefer) { const v = voices.find(v => p.test(v.name) && /^en/i.test(v.lang)); if (v) return v; }
  return voices.find(v => /^en[-_](GB|IN|US)/i.test(v.lang)) || voices.find(v => /^en/i.test(v.lang)) || null;
}
// About 2.6 words a second, the pace the captions are held for when there is no voice.
export const readingSeconds = text => Math.max(2.5, String(text).split(/\s+/).length / (/[\u0900-\u097F]/.test(text) ? 2.1 : 2.6) + .8);

export function installNarrator() {
  const bar = document.createElement('div');
  bar.className = 'narration'; bar.hidden = true; bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite');
  bar.innerHTML = '<p class="narration-text"></p><button type="button" class="narration-voice" aria-pressed="true"></button>';
  document.body.append(bar);
  const text = bar.querySelector('.narration-text'), toggle = bar.querySelector('.narration-voice');
  const show = () => { toggle.textContent = document.documentElement.lang === 'ne' ? (voiceOn ? '🔊 आवाज खुला' : '🔇 आवाज बन्द') : (voiceOn ? '🔊 Voice on' : '🔇 Voice off'); toggle.setAttribute('aria-pressed', String(voiceOn)); };
  show();
  let token = 0, paused = false;
  toggle.addEventListener('click', () => { voiceOn = !voiceOn; try { localStorage.setItem(KEY, voiceOn ? 'on' : 'off'); } catch {} if (!voiceOn) synth?.cancel(); show(); });

  // Speaks one line and resolves when it has been heard (or read), honouring pause.
  function say(line, { isCancelled = () => false } = {}) {
    const my = ++token;
    text.textContent = line; bar.hidden = false;
    return new Promise(resolve => {
      let done = false, start = performance.now(), held = 0, pausedAt = 0;
      const finish = () => { if (!done) { done = true; resolve(); } };
      const minimum = readingSeconds(line) * 1000;
      if (voiceOn && synth) {
        synth.cancel();
        const u = new SpeechSynthesisUtterance(line);
        const v = pickVoice(); if (v) u.voice = v;
        if (document.documentElement.lang === 'ne') u.lang = v?.lang || 'ne-NP';
        u.rate = .95; u.pitch = 1; u.lang = v?.lang || 'en-GB';
        u.onend = u.onerror = () => { minimumReached() ? finish() : (heardAt = performance.now()); };
        synth.speak(u);
      }
      let heardAt = 0;
      const minimumReached = () => performance.now() - start - held >= (voiceOn && synth ? 1200 : minimum);
      const tick = () => {
        if (done) return;
        if (my !== token || isCancelled()) { synth?.cancel(); return finish(); }
        if (paused) { if (!pausedAt) pausedAt = performance.now(); }
        else if (pausedAt) { held += performance.now() - pausedAt; pausedAt = 0; }
        const spoken = voiceOn && synth ? (heardAt || (!synth.speaking && !synth.pending && performance.now() - start > 1500)) : true;
        if (!paused && spoken && performance.now() - start - held >= (voiceOn && synth ? 600 : minimum)) return finish();
        // Some browsers drop long utterances or never fire onend: never wait more than twice the reading time.
        if (performance.now() - start - held > minimum * 2 + 4000) { synth?.cancel(); return finish(); }
        setTimeout(tick, 120);
      };
      setTimeout(tick, 120);
    });
  }
  return {
    say,
    pause(p) { paused = p; if (!synth) return; p ? synth.pause() : synth.resume(); },
    stop() { token++; synth?.cancel(); bar.hidden = true; },
    clear() { bar.hidden = true; },
    get voiceOn() { return voiceOn; },
  };
}
