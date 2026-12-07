// Lex Stack - dokunsal titreşim (Android / destekleyen tarayıcılar). Ayar localStorage'da, varsayılan açık.
const KEY = 'lexstack.vib';
let on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch (_) { on = true; }
export const vibSupported = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
function buzz(p) {
  if (!on || !vibSupported()) return;
  try { navigator.vibrate(p); } catch (_) { /* yoksay */ }
}
export const haptic = {
  isOn() { return on; },
  setOn(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (_) { /* yoksay */ }
    if (on) buzz(12);
  },
  lock() { buzz(12); },
  drop() { buzz(18); },
  lines(n) { buzz(Math.min(45, 20 + 7 * Math.max(1, n))); },
};
