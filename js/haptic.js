// Lex Stack - dokunsal titreşim (Android / destekleyen tarayıcılar). Ayar localStorage'da, varsayılan açık.
const KEY = 'lexstack.vib';
let on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch (_) { on = true; }
export const vibSupported = () => typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
// v95: tarayıcı ilk dokunuşun pointerdown anında titreşimi engeller (kullanıcı etkileşimi parmak kalkınca sayılır);
// buzz gerçekten titreşip titremediğini döndürür, çağıran gerekirse click'te yeniden dener.
function buzz(p) {
  if (!on || !vibSupported()) return false;
  try {
    const ua = navigator.userActivation;
    if (ua && !ua.hasBeenActive) return false;
    return navigator.vibrate(p) !== false;
  } catch (_) { return false; }
}
export const haptic = {
  isOn() { return on; },
  setOn(v) {
    on = !!v;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (_) { /* yoksay */ }
    if (on) buzz(12);
  },
  lock() { return buzz(12); },
  // v98: Oyna düğmesi: parmak geniş düğmeye bastırırken 12 ms hissedilmiyordu, biraz daha uzun
  dugme() { return buzz(28); },
  // Denarius ödemesi: sikke şıkırtısıyla aynı ritimde kısa tıkırtılar
  sikke() { buzz([8, 45, 8, 50, 8, 60, 14]); },
  drop() { buzz(18); },
  lines(n) { buzz(Math.min(45, 20 + 7 * Math.max(1, n))); },
  // Sarsıntıyla senkron: ekrandaki 3 salınımın ritminde sönümlenen üç darbe (render.clearShake süresiyle aynı).
  // Tokmakta ilk darbe daha uzun ("Hüküm!" vuruşu).
  quake(n, tk) {
    const D = (160 + 40 * n) / 3, a = tk ? 1.25 : 1;
    buzz([Math.round(D * 0.7 * a), Math.round(D * 0.35), Math.round(D * 0.45), Math.round(D * 0.55), Math.round(D * 0.25)]);
  },
};
