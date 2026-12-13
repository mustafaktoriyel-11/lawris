// Lex Stack - menüde aslanın sözü (v75): aslan tapınak çatısının tepesinde (akroter) oturur; yanında küçük bir parşömen
// tomarı açılır (iki bronz makara), birkaç saniye kalır, yeniden sarılır. Kalıcı değildir: menü her açıldığında bir kez konuşur.
import { t, getLang, EVENT } from './i18n.js';
import * as lib from './liberti.js';
import * as gunluk from './gunluk.js';
import { sfx } from './sfx.js';
import { haptic } from './haptic.js';

const menu = document.getElementById('menu');
const soz = document.createElement('div');
soz.className = 'mm-soz'; soz.setAttribute('role', 'status'); soz.setAttribute('aria-live', 'polite');
soz.innerHTML = '<span class="soz-k"><span class="soz-t"></span></span><i class="soz-m soz-m1" aria-hidden="true"></i><i class="soz-m soz-m2" aria-hidden="true"></i>';
menu.appendChild(soz);
const yazi = soz.querySelector('.soz-t');
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
let tm = 0, tm2 = 0, tm3 = 0, son = null, mesgulBitis = 0;
const ACILMA = azHareket ? 200 : 800, SARILMA = azHareket ? 0 : 650;

export function soyle(text, sure = 4800) {
  clearTimeout(tm); clearTimeout(tm2); clearTimeout(tm3);
  son = text; mesgulBitis = performance.now() + ACILMA;
  yazi.textContent = text;
  soz.classList.remove('acik'); void soz.offsetWidth;
  soz.classList.add('acik');
  tm = setTimeout(() => soz.classList.remove('acik'), sure + (azHareket ? 0 : 700));
}

// v97: aslana dokununca: tomar kapalıysa son söz yeniden açılır; açıksa sarılır ve sıradaki sözle açılır
// (sıra: Yılbaşı sözü (temadaysa) → Liberati haberi → özdeyişler, başa döner)
function hepsi() {
  const L = [];
  if (document.documentElement.classList.contains('yilbasi')) L.push(t('soz.yil'));
  try {
    const b = lib.bugun(gunluk.dayKey());
    if (b) L.push(t(b.freedToday ? 'soz.libOk' : 'soz.lib', { ad: lib.kisi(b.idx).ad }));
  } catch (_) { /* yoksay */ }
  return L.concat(t('soz.ozdeyis').split('|'));
}
function siradaki() { const L = hepsi(), i = L.indexOf(son); return L[(i + 1) % L.length]; }
const dok = document.createElement('button');
dok.type = 'button'; dok.className = 'mm-aslan-dok';
menu.appendChild(dok);
const lion = menu.querySelector('.mm-lion');
function dokun() {
  if (menu.hidden || performance.now() < mesgulBitis) return;   // açılma sürerken yeni dokunuş beklemez
  haptic.lock(); sfx.hold();
  if (lion && !azHareket) { lion.classList.remove('bas'); void lion.offsetWidth; lion.classList.add('bas'); }
  if (!soz.classList.contains('acik')) { soyle(son || secim()); return; }
  clearTimeout(tm); clearTimeout(tm2); clearTimeout(tm3);
  const yeni = siradaki();
  soz.classList.remove('acik'); mesgulBitis = performance.now() + SARILMA + ACILMA;
  tm3 = setTimeout(() => { if (!menu.hidden) soyle(yeni); }, SARILMA);
}
dok.addEventListener('click', dokun);
const etiket = () => dok.setAttribute('aria-label', t('soz.dokun'));
etiket(); addEventListener(EVENT, etiket);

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
  if (menu.hidden) { clearTimeout(tm2); clearTimeout(tm3); soz.classList.remove('acik'); return; }
  clearTimeout(tm2);
  tm2 = setTimeout(() => { if (menu.hidden) return; if (lion && !azHareket) { lion.classList.remove('bas'); void lion.offsetWidth; lion.classList.add('bas'); } soyle(secim()); }, 1400);   // v183: konuşmadan önce baş sallar (aslan kenarda, göz oraya gitsin)
}
new MutationObserver(menuAcildi).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
// Açılış animasyonu sürüyorsa aslan onun bitmesini bekler
if (document.documentElement.classList.contains('acilis')) addEventListener('lex-acilis', menuAcildi, { once: true }); else menuAcildi();
window.__menuSoz = { soyle, secim, lang: getLang };
