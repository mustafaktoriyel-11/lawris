// Lex Stack - açılış animasyonu (v76). Görünüm ve zamanlama style.css "#acilis"te (sayfa ilk boyandığı anda başlar, JS beklemez).
// Burada: A yuvaya çarpınca tok ses + taş sarsıntısı; menü görseli ve yazı tipi hazır olunca (en az animasyon sonu, en çok ~4 sn)
// logo menüdeki yerine kayar, bordo zemin söner. Ekrana dokunmak atlar (atlama düğmesi yok, kullanıcı kararı).
// Bitince <html class="acilis"> kalkar ve 'lex-acilis' olayı yayınlanır (menusoz.js bunu bekler).
import { sfx } from './sfx.js';
import { haptic } from './haptic.js';

const root = document.documentElement;
const ov = document.getElementById('acilis');
const az = matchMedia('(prefers-reduced-motion: reduce)').matches;
const CARPMA = 665, A_SON = 1100, BEKLE = 220, EN_COK = 4000;   // ms, A animasyonunun kendi saatine göre (gecikme dahil)

function kapat() {
  root.classList.remove('acilis');
  if (ov) ov.classList.add('bitti');
  dispatchEvent(new Event('lex-acilis'));
}

if (!ov || ov.classList.contains('bitti')) kapat();
else {
  const logo = ov.querySelector('.ac-logo'), a = ov.querySelector('.ac-a');
  const anim = (a.getAnimations && a.getAnimations()[0]) || null;
  const simdi = () => (anim && anim.currentTime != null ? anim.currentTime : A_SON);
  let gitti = false, sesTm = 0;

  // Çarpma: ses + sarsıntı (animasyon çoktan geçtiyse sessiz)
  const carp = () => {
    logo.classList.add('sars');
    try { sfx.hardDrop('kanun', 6); } catch (_) { /* ses hazır değil */ }
    try { haptic.lock(); } catch (_) { /* yoksay */ }
  };
  if (!az && simdi() < CARPMA) sesTm = setTimeout(carp, CARPMA - simdi());

  // Hazır mı: menü görseli (o anki tema/saat), logolar, yazı tipleri
  const yukle = (src) => new Promise((res) => { const i = new Image(); i.onload = i.onerror = () => res(); i.src = src; });
  const gorsel = () => {
    const el = document.querySelector('#menu .mm-img');
    const m = el && /url\(["']?([^"')]+)/.exec(getComputedStyle(el).backgroundImage);
    return m ? yukle(m[1]) : Promise.resolve();
  };
  const hazir = Promise.race([
    Promise.all([gorsel(), yukle('img/logo-lexstack.svg?v=76'), document.fonts ? document.fonts.ready : null]),
    new Promise((r) => setTimeout(r, EN_COK - 600)),
  ]);

  // Logo menüdeki yerine kayar, zemin söner
  const git = (hizli) => {
    if (gitti) return; gitti = true;
    if (anim && anim.playState !== 'finished') try { anim.finish(); } catch (_) { /* yoksay */ }
    if (hizli) clearTimeout(sesTm);
    const hedef = document.querySelector('#menu .mm-title');
    const s = logo.getBoundingClientRect(), h = hedef ? hedef.getBoundingClientRect() : null;
    const sure = az ? 250 : hizli ? 380 : 720;
    ov.classList.add('gidiyor');
    ov.style.setProperty('--ac-sure', sure + 'ms');
    if (h && h.width && !az && logo.animate) {
      const k = h.width / s.width;
      const an = logo.animate([{ transform: 'none' }, { transform: `translate(${h.left - s.left}px, ${h.top - s.top}px) scale(${k})` }],
        { duration: sure, easing: 'cubic-bezier(.6,0,.25,1)', fill: 'forwards' });
      an.onfinish = kapat;
    } else setTimeout(kapat, sure);
  };
  hazir.then(() => {
    const kalan = Math.max(0, A_SON + BEKLE - simdi());
    setTimeout(() => git(false), az ? 150 : kalan);
  });
  setTimeout(() => git(true), EN_COK);   // her ihtimale karşı
  ov.addEventListener('pointerdown', () => git(true), { once: true });
}
