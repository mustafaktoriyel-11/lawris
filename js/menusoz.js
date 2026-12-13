// Lex Stack - menüde aslanın sözü (v75): aslan tapınak çatısının tepesinde (akroter) oturur; yanında küçük bir parşömen
// tomarı açılır (iki bronz makara), birkaç saniye kalır, yeniden sarılır. Kalıcı değildir: menü her açıldığında bir kez konuşur.
import { t, getLang, EVENT } from './i18n.js';
import * as lib from './liberti.js';
import * as gunluk from './gunluk.js';
import * as skor from './skor.js';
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

// v202: söz havuzu: özdeyişler (Latince ilke + kısa açıklama), Roma hukuku bilgileri, ipuçları ve duruma göre sözler
// (günün saati, en iyi skor, Liberati ilerlemesi, seçili tema). Son 15 söz tekrar edilmez (kalıcı), Liberati haberi oturumda bir kez.
const SON_KEY = 'lexstack.sozSon', SON_N = 15;
const parca = (k) => t(k).split('|').filter(Boolean);
function havuz() {
  const L = [...parca('soz.ozdeyis'), ...parca('soz.bilgi'), ...parca('soz.ipucu')];
  const c = document.documentElement.classList;
  for (const k of ['sabah', 'gun', 'aksam', 'gece']) if (c.contains('saat-' + k)) L.push(t('soz.' + k));
  try { const n = skor.enIyi(); if (n > 0) L.push(t('soz.rekor', { n: n.toLocaleString(getLang()) })); } catch (_) { /* yoksay */ }
  try { const n = lib.kurtarilan(); if (n > 0 && n < lib.SAYI) L.push(t('soz.libSay', { n })); } catch (_) { /* yoksay */ }
  const v = window.__lsVip; if (v && t('soz.tema.' + v) !== 'soz.tema.' + v) { const ts = t('soz.tema.' + v); L.push(ts, ts); }   // tema sözü iki kat sık
  return L;
}
function sonlar() { try { return JSON.parse(localStorage.getItem(SON_KEY) || '[]'); } catch (_) { return []; } }
function rastgele() {
  const L = havuz(), S = sonlar(), aday = L.filter((x) => !S.includes(x) && x !== son);
  const H = aday.length ? aday : L.filter((x) => x !== son), sec = H[(Math.random() * H.length) | 0] || L[0];
  try { localStorage.setItem(SON_KEY, JSON.stringify([...S.filter((x) => x !== sec), sec].slice(-SON_N))); } catch (_) { /* yoksay */ }
  return sec;
}
// aslana dokununca: tomar kapalıysa son söz yeniden açılır; açıksa sarılır ve yeni bir sözle açılır
function siradaki() { return rastgele(); }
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

// Menüde ne söylesin: Yılbaşı (temadaysa, bir kez), bugünün Liberati haberi (oturumda bir kez), sonra havuzdan
let yilDendi = false, libDendi = false;
function secim() {
  if (document.documentElement.classList.contains('yilbasi') && !yilDendi) { yilDendi = true; return t('soz.yil'); }   // Yılbaşı teması: ilk söz
  if (!libDendi) {
    libDendi = true;
    try {
      const b = lib.bugun(gunluk.dayKey());
      if (b) return t(b.freedToday ? 'soz.libOk' : 'soz.lib', { ad: lib.kisi(b.idx).ad });
    } catch (_) { /* yoksay */ }
  }
  return rastgele();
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
