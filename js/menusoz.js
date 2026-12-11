// Lex Stack - menüde aslanın sözü (v75): aslan tapınak çatısının tepesinde (akroter) oturur; yanında küçük bir parşömen
// tomarı açılır (iki bronz makara), birkaç saniye kalır, yeniden sarılır. Kalıcı değildir: menü her açıldığında bir kez konuşur.
import { t, getLang } from './i18n.js';
import * as lib from './liberti.js';
import * as gunluk from './gunluk.js';

const menu = document.getElementById('menu');
const soz = document.createElement('div');
soz.className = 'mm-soz'; soz.setAttribute('role', 'status'); soz.setAttribute('aria-live', 'polite');
soz.innerHTML = '<span class="soz-k"><span class="soz-t"></span></span><i class="soz-m soz-m1" aria-hidden="true"></i><i class="soz-m soz-m2" aria-hidden="true"></i>';
menu.appendChild(soz);
const yazi = soz.querySelector('.soz-t');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
let tm = 0, tm2 = 0;

export function soyle(text, sure = 4800) {
  clearTimeout(tm); clearTimeout(tm2);
  yazi.textContent = text;
  soz.classList.remove('acik'); void soz.offsetWidth;
  soz.classList.add('acik');
  tm = setTimeout(() => soz.classList.remove('acik'), sure + (azHareket ? 0 : 700));
}

// Menüde ne söylesin: önce oyunu ilerleten haber, yoksa bir özdeyiş
let yilDendi = false;
function secim() {
  if (document.documentElement.classList.contains('yilbasi') && !yilDendi) { yilDendi = true; return t('soz.yil'); }   // Yılbaşı teması: ilk söz
  try {
    const key = gunluk.dayKey(), b = lib.bugun(key);
    if (b && !b.freedToday) return t('soz.lib', { ad: lib.kisi(b.idx).ad });
    if (b && b.freedToday) return t('soz.libOk', { ad: lib.kisi(b.idx).ad });
  } catch (_) { /* yoksay */ }
  const L = t('soz.ozdeyis').split('|');
  return L[(Math.random() * L.length) | 0];
}
function menuAcildi() {
  if (document.documentElement.classList.contains('k-soz')) return;   // v83 performans testi (?kapat=soz)
  if (menu.hidden) { clearTimeout(tm2); soz.classList.remove('acik'); return; }
  clearTimeout(tm2);
  tm2 = setTimeout(() => { if (!menu.hidden) soyle(secim()); }, 1400);
}
new MutationObserver(menuAcildi).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
// Açılış animasyonu sürüyorsa aslan onun bitmesini bekler
if (document.documentElement.classList.contains('acilis')) addEventListener('lex-acilis', menuAcildi, { once: true }); else menuAcildi();
window.__menuSoz = { soyle, secim, lang: getLang };
