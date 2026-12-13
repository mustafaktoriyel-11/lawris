// Lex Stack - Günlük kurtarma (Liberti): kişisel sıra, borç, tazminat. Günlük Dava'nın üstüne biner (aynı tohum, aynı 2 dakika).
// Kural (10 Ara gece): süre sınırı yok, her denemenin puanı borçtan düşer; yeterince oynayan bir kişiyi tek günde kurtarabilir.
// Borç kapandığı gün artan puan ve o gün oynanan sonraki her oyun tazminat olur (çok oynayan ödüllenir); ertesi gün sıradaki kişi gelir.
import { KISILER } from './liberti-veri.js';

const KEY = 'lexstack.liberti';
// Borç = gün × ORTALAMA. 11 Ara v101: Deneme raporuna göre 100000 → 30000 (iyi 5 dk oyun ≈ 36 bin; borçlar 60–150 bin).
export const ORTALAMA = 30000;
export const SAYI = KISILER.length;
// Liberati'nin mekânı (şimdilik tek): Satürn Tapınağı = sahne.js SATURN. Kişilerin 'mekan' alanı ileride çok mekân için saklı.
export const MEKAN = 100;
export const kisi = (i) => KISILER[i];
export const borcOf = (i) => KISILER[i].gun * ORTALAMA;
// ?s=N: portre dizisinin sürümü (11 Ara v64'te sıra değişti, eski önbellekteki yüzler karışmasın). sw.js PORTRE_S ile aynı olmalı.
export const portreUrl = (i) => 'img/liberti/' + String(i + 1).padStart(2, '0') + '.webp?s=2';
export const yedekUrl = () => 'img/sahne/t10.webp';   // portre yüklenmezse mekânın küçük resmi
// Dil: tr ya da en (es/pt en'e düşer)
export const metin = (i, lang) => KISILER[i][lang] || KISILER[i].en;   // v206: tr, en, es, pt

function read() {
  let o = null;
  try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { o = null; }
  if (!o || typeof o !== 'object') o = {};
  o.i = Math.min(SAYI, Math.max(0, Math.floor(+o.i) || 0));    // sıradaki (kurtarılmamış ilk) kişi
  o.paid = Math.max(0, Math.floor(+o.paid) || 0);              // o kişinin borcundan ödenen
  o.gunler = Math.max(0, Math.floor(+o.gunler) || 0);          // o kişi için oynanan gün sayısı
  o.dayKey = Math.floor(+o.dayKey) || 0;                       // son sayılan gün
  o.dayBest = Math.max(0, Math.floor(+o.dayBest) || 0);        // o günün sayılmış en iyi skoru
  o.denemeler = Math.max(0, Math.floor(+o.denemeler) || 0);    // o kişi için toplam deneme
  o.freedKey = Math.floor(+o.freedKey) || 0;                   // en son kurtarılanın günü
  o.ekstra = Math.floor(+o.ekstra) || 0;                       // denarius'la 'bugün bir dava daha' alınan gün
  if (!Array.isArray(o.freed)) o.freed = [];                   // [{ key, comp, gunler, denemeler }] kişi sırasıyla
  o.freed.length = Math.min(o.freed.length, o.i);
  return o;
}
function write(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) { /* yoksay */ } }

// Günün kişisi: { idx, freedToday, borc, kalan, comp, gunler } ya da hepsi kurtarıldıysa null
export function bugun(key) {
  const o = read();
  if (o.freedKey === key && o.i > 0 && o.ekstra !== key) {
    const f = o.freed[o.i - 1] || {};
    return { idx: o.i - 1, freedToday: true, borc: borcOf(o.i - 1), kalan: 0, comp: f.comp || 0, gunler: f.gunler || 1, dayBest: o.dayKey === key ? o.dayBest : 0 };
  }
  if (o.i >= SAYI) return null;
  const sameDay = o.dayKey === key;
  return { idx: o.i, freedToday: false, borc: borcOf(o.i), kalan: Math.max(0, borcOf(o.i) - o.paid), comp: 0, gunler: o.gunler + (sameDay ? 0 : 1), dayBest: sameDay ? o.dayBest : 0 };
}

// Oyun sırasında canlı durum: bugünkü kayıtla birlikte bu denemenin skoru sayılsaydı
export function canli(b, score) {
  const gain = Math.max(0, score);
  if (b.freedToday) return { kalan: 0, comp: b.comp + gain, freed: true };
  const kalan = b.kalan - gain;
  return kalan > 0 ? { kalan, comp: 0, freed: false } : { kalan: 0, comp: -kalan, freed: true };
}

// Bir deneme bittiğinde. Dönüş: { idx, gain, kalan, comp, justFreed, freedToday, gunler, denemeler }
// opt.devam: azat anından sonra aynı oyunun kalan puanı (deneme sayılmaz)
export function uygula(score, key, opt = {}) {
  score = Math.max(0, Math.floor(score) || 0);
  const o = read();
  const yeniGun = o.dayKey !== key;
  if (yeniGun) { o.dayKey = key; o.dayBest = 0; }
  const gain = score;
  o.dayBest = Math.max(o.dayBest, score);
  if (o.freedKey === key && o.i > 0 && o.ekstra !== key) {   // bugün zaten kurtarıldı: iyileştirme tazminata eklenir
    const f = o.freed[o.i - 1] || (o.freed[o.i - 1] = { key, comp: 0, gunler: 1, denemeler: 0 });
    f.comp = (f.comp || 0) + gain; if (!opt.devam) f.denemeler = (f.denemeler || 0) + 1;
    write(o);
    return { idx: o.i - 1, gain, kalan: 0, comp: f.comp, justFreed: false, freedToday: true, gunler: f.gunler, denemeler: f.denemeler };
  }
  if (o.i >= SAYI) { write(o); return null; }
  if (yeniGun) o.gunler += 1;
  o.denemeler += 1;
  o.paid += gain;
  const borc = borcOf(o.i), idx = o.i;
  if (o.paid >= borc) {
    const rec = { key, comp: o.paid - borc, gunler: o.gunler, denemeler: o.denemeler };
    o.freed[idx] = rec;
    o.i += 1; o.paid = 0; o.gunler = 0; o.denemeler = 0; o.freedKey = key; o.ekstra = 0;
    write(o);
    return { idx, gain, kalan: 0, comp: rec.comp, justFreed: true, freedToday: true, gunler: rec.gunler, denemeler: rec.denemeler };
  }
  write(o);
  return { idx, gain, kalan: borc - o.paid, comp: 0, justFreed: false, freedToday: false, gunler: o.gunler, denemeler: o.denemeler };
}

// Albüm: her kişi için { idx, durum: 'ozgur'|'zincir'|'kilit', key?, comp?, gunler?, denemeler?, kalan? }
export function album() {
  const o = read();
  return KISILER.map((_, i) => {
    if (i < o.i) return { idx: i, durum: 'ozgur', ...(o.freed[i] || {}) };
    if (i === o.i) return { idx: i, durum: 'zincir', kalan: Math.max(0, borcOf(i) - o.paid), gunler: o.gunler };
    return { idx: i, durum: 'kilit' };
  });
}
export const kurtarilan = () => read().i;

// Günde bir kişi kuralını denarius'la aş: bugün biri kurtarıldıysa sıradaki kişinin duruşması bugün açılır (sıra atlanmaz).
export function ekstraOlur(key) { const o = read(); return o.freedKey === key && o.i > 0 && o.i < SAYI && o.ekstra !== key; }
export function ekstraAc(key) {
  const o = read();
  if (!(o.freedKey === key && o.i > 0 && o.i < SAYI && o.ekstra !== key)) return false;
  o.ekstra = key; o.dayKey = key; o.dayBest = 0; o.gunler = 1; o.paid = 0; o.denemeler = 0;
  write(o);
  return true;
}

// Test/geliştirici: ilerlemeyi sıfırla ya da belirli bir kişiye atla
export function _sifirla() { try { localStorage.removeItem(KEY); } catch (_) { /* yoksay */ } }
export function _atla(n, key = 0) {
  const o = read();
  n = Math.min(SAYI, Math.max(0, n | 0));
  for (let i = o.i; i < n; i++) o.freed[i] = { key: key || o.dayKey || 0, comp: 0, gunler: KISILER[i].gun, denemeler: KISILER[i].gun };
  o.freed.length = n;
  o.i = n; o.paid = 0; o.gunler = 0; o.denemeler = 0; o.freedKey = 0;
  write(o);
}
