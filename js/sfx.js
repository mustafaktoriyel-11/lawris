// Lex Stack - efekt kitaplığı (prosedürel, dosyasız). Ortak ses çekirdeği music.js'den gelir:
// hepsi tek efekt veriyolundan geçer (tanh yumuşak sınırlama + kısa oda yankısı + sınırlayıcı).
import { music } from './music.js';

const MAX_LIVE = 8;          // aynı anda canlı efekt sınırı (hafif CPU)
let live = 0;
const lastAt = {};

// Bir efekti çalıştır: kapı denetimi, hız sınırı, eşzamanlılık sınırı; fn(A, o, t) ses grafiğini kurar
function play(name, life, fn, { gap = 0, vol = 1, prio = false, wet = 0.12, pan = 0 } = {}) {
  if (!music.sfxReady()) return;
  const A = music.core(); if (!A) return;
  if (!smpLoading && !smpCtx) loadSamples(A.ctx);
  const now = performance.now();
  if (gap && now - (lastAt[name] || 0) < gap) return;
  if (live >= (prio ? MAX_LIVE + 4 : MAX_LIVE)) return;
  lastAt[name] = now;
  try {
    const o = A.ctx.createGain(); o.gain.value = vol;
    const ex = []; o._ex = ex;   // v281: sp() aynı efekt içindeki sesler için ortak süzgeç düğümlerini buraya ekler (efekt bitince birlikte bağlantıdan koparılır)
    let dst = A.out;
    if (pan && A.ctx.createStereoPanner) { const pn = A.ctx.createStereoPanner(); pn.pan.value = Math.max(-0.4, Math.min(0.4, pan)); pn.connect(A.out); dst = pn; ex.push(pn); }
    o.connect(dst);
    if (wet > 0 && A.wet) { const ws = A.ctx.createGain(); ws.gain.value = wet; o.connect(ws); ws.connect(A.wet); ex.push(ws); }   // ortak taş salon yankısı
    live++;
    fn(A, o, A.ctx.currentTime + 0.006);
    setTimeout(() => { live = Math.max(0, live - 1); try { o.disconnect(); ex.forEach((x) => x.disconnect()); } catch (_) { /* yoksay */ } }, life * 1000 + 150);
  } catch (_) { /* yoksay */ }
}
const jit = (a) => 1 + (Math.random() * 2 - 1) * a;
// Müzikle aynı ton kaydırması (music.js KEY): seviye başına yarım ses; 7'de sınır (sonsuz mod sınırlı)
const KEYS = [0, 0, 2, 3, 4, 5, 5, 6];
const keyOf = (l) => KEYS[Math.max(0, Math.min(KEYS.length - 1, l | 0))];
const lvK = (l) => Math.max(0, Math.min(7, l | 0)) / 7;           // 0..1 ilerleme (7'de doyar)
// Parçanın yatay konumu (tahta sütun merkezi, 9 sütunda 0..9 hücre) -> hafif stereo konum (en çok ±0.35)
const COLS = 9;
const panOf = (x) => (typeof x === 'number' && isFinite(x)) ? Math.max(-0.35, Math.min(0.35, ((x - COLS / 2) / (COLS / 2)) * 0.35)) : 0;

// ---- Gerçek örnekler (VCSL, CC0): tembel yüklenir; yüklenene dek eski sentez sesler çalar ----
const SM = {};                 // ad -> { b: AudioBuffer, off: ilk ses saniyesi }
(window.__lsSesKay = window.__lsSesKay || []).push(SM);   // v110: ölçüm (olcum.js)
const SNAMES = ['wood1', 'wood2', 'wood3', 'tick', 'clav1', 'clav2', 'cajon1', 'cajon2', 'cajon3', 'timp', 'timpL', 'bd', 'seal',
  'slap1', 'slap2', 'rustle', 'tb_D4', 'tb_A4', 'tb_D5', 'gl_G5', 'gl_C6', 'fcym', 'hbell', 'tri', 'chimes', 'gong',
  // v100: 1–3 satır silme için arp (müzikteki VCSL arp örnekleri; dosya adı sfx_ ön eki olmadan)
  'harp_C3', 'harp_D3', 'harp_E3', 'harp_Fs3', 'harp_Gs3', 'harp_As3', 'harp_C4', 'harp_D4', 'harp_E4', 'harp_Fs4', 'harp_Gs4', 'harp_As4', 'harp_C5', 'harp_D5', 'harp_E5'];
let smpLoading = false, smpCtx = null, svoices = 0;
const SMAX = 16;               // aynı anda en çok örnek sesi (CPU + bellek)
const have = (...ns) => ns.every((n) => SM[n]);
const decodeBuf = (c, ab) => new Promise((res, rej) => {
  try { const p = c.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); }
});
// MP3 kodlayıcı gecikmesine karşı gerçek ilk sesi bul (music.js ile aynı yaklaşım)
function onsetOf(buf) {
  const d = buf.getChannelData(0), n = Math.min(d.length, Math.floor(buf.sampleRate * 0.12));
  let mx = 0; for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > mx) mx = v; }
  const thr = Math.max(0.004, mx * 0.04);
  let k = 0; while (k < n && Math.abs(d[k]) < thr) k++;
  return k >= n ? 0 : Math.max(0, k / buf.sampleRate - 0.0015);
}
// v110: music.js ile ortak örnekler (harp_*) iki kez çözülmesin: kayıttaki diğer tablolarda aynı bağlamın tamponu varsa onu kullan
function ortakTampon(n, c) {
  for (const T of window.__lsSesKay || []) { if (T === SM || T instanceof Map) continue; const e = T[n]; if (e && e.b && e.b.sampleRate === c.sampleRate) return e; }
  return null;
}
let smpP = null;
export const sfxYuklendi = () => smpP || Promise.resolve();
function loadSamples(c) {
  if (smpLoading || !c || typeof fetch !== 'function') return;
  smpLoading = true; smpCtx = c;
  const queue = SNAMES.filter((n) => !SM[n]);
  const worker = async () => {
    while (queue.length) {
      const n = queue.shift();
      const hazir = ortakTampon(n, c); if (hazir) { SM[n] = hazir; continue; }   // v110: müzik aynı arp örneğini zaten çözdüyse paylaş
      try {
        const r = await fetch(new URL('../audio/' + (n.startsWith('harp_') ? '' : 'sfx_') + n + '.mp3', import.meta.url).href);
        if (!r.ok) throw new Error('http ' + r.status);
        const buf = await decodeBuf(c, await r.arrayBuffer());
        SM[n] = { b: buf, off: onsetOf(buf) };
      } catch (_) { /* bu örnek yok: o ses sentez yedeğine düşer */ }
    }
  };
  smpP = Promise.all([worker(), worker(), worker()]).then(() => { smpLoading = false; }, () => { smpLoading = false; });
}
// Örnek çal: v seviye, rate perde oranı, lp/hp süzgeç Hz, pan -1..1. Yüklü değilse false döner.
// v209: zorla = kısa arayüz/hareket sesleri ses sınırına takılmaz (eskiden sınır doluyken tiz sentez yedeğine düşüyorlardı)
const byName = {};             // v281: örnek adı -> canlı sesler (en eskiden en yeniye); aynı örnekten çok sayıda üst üste binince en eskiler çabuk kısılır
const NAME_MAX = 6, CROWD = 14;
function sp(A, o, name, t, { v = 1, rate = 1, pan = 0, lp = 0, hp = 0, cut = 0, w = 0, zorla = false } = {}) {
  const S = SM[name]; if (!S || (svoices >= SMAX && !zorla) || v < 0.004) return false;
  if (!zorla && svoices >= CROWD && v < 0.12) return true;   // v281: kalabalıkta (arka arkaya silmeler) en kısık sesler atlanır (çalmış sayılır: sentez yedeğine düşmesin)
  try {
    const c = A.ctx, src = c.createBufferSource(); src.buffer = S.b; src.playbackRate.value = rate;
    const g = c.createGain(); g.gain.value = v;
    // v281: süzgeçler (alçak/yüksek geçiren) ses başına değil, efekt başına (aynı hp/lp değeri için) bir kez kurulur: süzgeç doğrusal olduğundan sıra/toplam sonuç aynı
    // (src -> kazanç -> [pan] -> ortak süzgeç -> o). Ses başına yalnız kaynak, kazanç ve (varsa) pan düğümü.
    let dst = o;
    if ((hp || lp) && o._ex) {
      const sh = o._sh || (o._sh = {}), key = hp + '/' + lp;
      if (!sh[key]) {
        let tail = o; const mk = [];
        if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.connect(tail); tail = f; mk.push(f); }
        if (hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; f.connect(tail); tail = f; mk.push(f); }
        sh[key] = tail; o._ex.push(...mk);
      }
      dst = sh[key];
    }
    const nodes = [src, g]; let cur = src;
    if (dst === o) {   // ortak süzgeç yok (efekt dışı çağrı): eski zincir
      if (hp) { const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; cur.connect(f); cur = f; nodes.push(f); }
      if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; cur.connect(f); cur = f; nodes.push(f); }
    }
    cur.connect(g); cur = g;
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); cur.connect(p); cur = p; nodes.push(p); }
    cur.connect(dst);
    if (w > 0 && A.wet) { const wg = c.createGain(); wg.gain.value = w; cur.connect(wg); wg.connect(A.wet); nodes.push(wg); }   // örneğe özel ek yankı (çan/gong)
    if (cut > 0) { g.gain.setValueAtTime(v, t + Math.max(0.01, cut - 0.03)); g.gain.linearRampToValueAtTime(0.0001, t + cut); }   // kısa kes (tık / kuyruk kısaltma)
    svoices++;
    const L = byName[name] || (byName[name] = []), me = { src, g };
    L.push(me);
    if (!zorla && L.length > NAME_MAX) { const eski = L.shift(); try { const now = c.currentTime; eski.g.gain.cancelScheduledValues(now); eski.g.gain.setTargetAtTime(0, now, 0.012); eski.src.stop(now + 0.08); } catch (_) { /* yoksay */ } }
    src.onended = () => { svoices = Math.max(0, svoices - 1); const i = L.indexOf(me); if (i >= 0) L.splice(i, 1); nodes.forEach((x) => { try { x.disconnect(); } catch (_) { /* yoksay */ } }); };
    src.start(t, S.off);
    if (cut > 0) src.stop(t + cut + 0.02);
    return true;
  } catch (_) { return false; }
}
const rrN = {};
const rrPick = (k, arr) => arr[(rrN[k] = ((rrN[k] ?? -1) + 1) % arr.length)];
// v209: yüklü olanlar arasından dönüşümlü (sıradaki örnek yüklenmemişse/çözülemediyse sentez yedeğine düşmesin)
const rrVar = (k, arr) => { const y = arr.filter((n) => SM[n]); return y.length ? rrPick(k, y) : null; };
// Perdeli çan notası: MIDI notasına en yakın örneği (tubular çan / glokenspiel) uygun hızla çal
const BELLS = [[62, 'tb_D4'], [69, 'tb_A4'], [74, 'tb_D5'], [79, 'gl_G5'], [84, 'gl_C6']];
function bellNote(A, o, t, midi, v, pan = 0, w = 0.1) {
  let best = null, bd = 99;
  for (const [m, n] of BELLS) { if (!SM[n]) continue; if (midi <= 77 && n.startsWith('gl')) continue; const d = Math.abs(midi - m); if (d < bd) { bd = d; best = [m, n]; } }
  if (!best) return false;
  return sp(A, o, best[1], t, { v, rate: Math.pow(2, (midi - best[0]) / 12) * jit(0.002), pan, w });
}

// v100: arp notası (C3..E5 arası tam ton aralıklı örnekler, en yakınından perde kaydırılır)
const HARPS = [[48, 'C3'], [50, 'D3'], [52, 'E3'], [54, 'Fs3'], [56, 'Gs3'], [58, 'As3'], [60, 'C4'], [62, 'D4'], [64, 'E4'], [66, 'Fs4'], [68, 'Gs4'], [70, 'As4'], [72, 'C5'], [74, 'D5'], [76, 'E5']];
function harpNote(A, o, t, midi, v, pan = 0, w = 0.08) {
  let best = null, bd = 99;
  for (const [m, n] of HARPS) { if (!SM['harp_' + n]) continue; const d = Math.abs(midi - m); if (d < bd) { bd = d; best = [m, 'harp_' + n]; } }
  if (!best) return false;
  return sp(A, o, best[1], t, { v, rate: Math.pow(2, (midi - best[0]) / 12) * jit(0.002), pan, w, lp: 3800 });
}

// Testere yığını (pirinç havası): detune'lu testereler -> alçak geçiren (süpürmeli) -> zarf
function brass(A, o, t, midi, dur, v, bright = 1) {
  const c = A.ctx, f = A.hz(midi), g = c.createGain(), lp = c.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 0.8;
  lp.frequency.setValueAtTime(f * 1.5, t); lp.frequency.exponentialRampToValueAtTime(Math.min(5200, f * 5 * bright), t + 0.09);
  lp.frequency.exponentialRampToValueAtTime(f * 2.2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.03);
  g.gain.setValueAtTime(v * 0.8, t + Math.max(0.05, dur - 0.12)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
  [-9, 0, 9].forEach((d) => {
    const s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.detune.value = d;
    const sg = c.createGain(); sg.gain.value = 0.33;
    s.connect(sg); sg.connect(lp); s.start(t); s.stop(t + dur + 0.12);
  });
  lp.connect(g); g.connect(o);
}
// Davul gümbürtüsü (timpani havası): alçak sinüs + yumuşak vuruş
function timp(A, o, t, f, v, dur = 0.7) {
  A.tone(o, t, 'sine', f * 1.5, f, 0.004, dur, v);
  A.tone(o, t, 'triangle', f * 2.1, f * 1.4, 0.004, dur * 0.4, v * 0.25);
  A.noiseTo(o, t, 'lowpass', 500, 150, 0.7, 0.002, 0.12, v * 0.7);
}
// Koro benzeri pad: testere + iki formant süzgeci, yavaş atak, hafif vibrato
function choir(A, o, t, midis, dur, v) {
  const c = A.ctx, g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.28);
  g.gain.setValueAtTime(v, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const f1 = c.createBiquadFilter(), f2 = c.createBiquadFilter();
  f1.type = f2.type = 'bandpass'; f1.frequency.value = 720; f2.frequency.value = 1150; f1.Q.value = f2.Q.value = 3;
  const m1 = c.createGain(), m2 = c.createGain(); m1.gain.value = 1; m2.gain.value = 0.6;
  const src = c.createGain(); src.gain.value = 0.5;
  src.connect(f1); src.connect(f2); f1.connect(m1); f2.connect(m2); m1.connect(g); m2.connect(g);
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 7; lfo.connect(lg);
  lfo.start(t); lfo.stop(t + dur + 0.1);
  for (const m of midis) [-8, 8].forEach((d) => {
    const s = c.createOscillator(); s.type = 'sawtooth'; s.frequency.value = A.hz(m); s.detune.value = d;
    lg.connect(s.detune);
    const sg = c.createGain(); sg.gain.value = 0.25;
    s.connect(sg); sg.connect(src); s.start(t); s.stop(t + dur + 0.1);
  });
  g.connect(o);
}
// Akor darbesi: kısa, parlak, yumuşak (üçgen + testere, süzgeçli)
function stab(A, o, t, midis, v, dec = 0.4, bright = 1) {
  const c = A.ctx;
  for (const m of midis) {
    const f = A.hz(m), g = c.createGain(), lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(6000, f * 7 * bright), t); lp.frequency.exponentialRampToValueAtTime(f * 1.6, t + dec);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dec);
    const a = c.createOscillator(); a.type = 'sawtooth'; a.frequency.value = f; a.detune.value = 5;
    const ag = c.createGain(); ag.gain.value = 0.4;
    const b = c.createOscillator(); b.type = 'triangle'; b.frequency.value = f;
    a.connect(ag); ag.connect(lp); b.connect(lp); lp.connect(g); g.connect(o);
    a.start(t); b.start(t); a.stop(t + dec + 0.05); b.stop(t + dec + 0.05);
  }
}
// Tokmak darbesi (satır silme ve final)
function gavel(A, o, t, v = 1) {
  A.tone(o, t, 'sine', 160, 62, 0.003, 0.2, 0.9 * v);
  A.noiseTo(o, t, 'bandpass', 950, 600, 1.1, 0.002, 0.07, 0.9 * v);
  A.noiseTo(o, t, 'bandpass', 3200, 2400, 0.8, 0.001, 0.015, 0.5 * v);
  A.tone(o, t + 0.01, 'triangle', 330, 290, 0.003, 0.16, 0.14 * v);
}
// Yükselen ışıltı: sıralı üst notalar + hava
function shimmer(A, o, t, midis, step, v) {
  midis.forEach((m, i) => {
    const f = A.hz(m);
    A.tone(o, t + i * step, 'triangle', f, f, 0.004, 0.32, v);
    A.tone(o, t + i * step, 'sine', f * 2, f * 2, 0.004, 0.2, v * 0.3);
  });
  A.noiseTo(o, t, 'highpass', 2500, 9000, 0.7, 0.08, midis.length * step + 0.22, v * 0.5);
}

// Çan/lir tınısı: sinüs temel + üçgen + 2. ve çalgı-dışı (inharmonik) üst ses, hızlı atak, pan'lı
function bell(A, o, t, midi, v, dec = 0.45, pan = 0) {
  const c = A.ctx, f = A.hz(midi);
  let out = o;
  if (pan && c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = Math.max(-1, Math.min(1, pan)); out.connect(o); setTimeout(() => { try { out.disconnect(); } catch (_) { /* yoksay */ } }, (dec + 0.4) * 1000 + (t - c.currentTime) * 1000); }
  A.tone(out, t, 'sine', f, f, 0.003, dec, v);
  A.tone(out, t, 'triangle', f * 2, f * 2, 0.002, dec * 0.5, v * 0.3);
  A.tone(out, t, 'sine', f * 2.76, f * 2.76, 0.002, dec * 0.25, v * 0.12);
  A.tone(out, t, 'sine', f * 4.1, f * 4.1, 0.002, dec * 0.12, v * 0.05);
}
// Parmak zili/krotal: yüksek, kısa, inharmonik sinüsler
function crotale(A, o, t, midi, v, pan = 0) {
  const c = A.ctx, f = A.hz(midi);
  let out = o;
  if (pan && c.createStereoPanner) { out = c.createStereoPanner(); out.pan.value = pan; out.connect(o); setTimeout(() => { try { out.disconnect(); } catch (_) { /* yoksay */ } }, 900 + (t - c.currentTime) * 1000); }
  A.tone(out, t, 'sine', f, f, 0.001, 0.4, v);
  A.tone(out, t, 'sine', f * 2.4, f * 2.4, 0.001, 0.22, v * 0.5);
  A.tone(out, t, 'sine', f * 3.9, f * 3.9, 0.001, 0.12, v * 0.25);
}
// Işıltı süpürmesi: yüksek geçiren gürültü (hf Hz üstü)
function sparkle(A, o, t, dur, hf, v) { A.noiseTo(o, t, 'highpass', hf, hf * 2.4, 0.7, Math.min(0.05, dur * 0.3), dur, v); }
// Altta küçük tok vuruş (>=120 Hz, baskın değil)
function thump(A, o, t, v) { A.tone(o, t, 'sine', 190, 135, 0.003, 0.11, v); }

// Parçaya göre yerleşme: [gövde Hz üst, alt, gövde türü, gövde süresi, tak bandı Hz, tak Q, tık Hz, tık seviyesi, genel seviye]
// Telefon hoparlörü için asıl enerji 800 Hz-3 kHz tak/tık geçicisinde; gövde 200-400 Hz + 2.5x harmonik.
const LOCK = {
  default:  [310, 200, 'triangle', 0.075, 1300, 1.3, 2800, 0.6, 1.0],
  kanun:    [240, 150, 'sine',     0.11,  1000, 0.9, 2300, 0.5, 1.25],   // kalın taş tablet: ağır
  sutun:    [380, 260, 'sine',     0.08,  1700, 2.0, 3200, 0.75, 1.05],  // mermer: sert taş tak
  kalem:    [520, 360, 'triangle', 0.05,  2200, 1.4, 4000, 0.7, 0.85],   // hafif
  kilic:    [330, 220, 'triangle', 0.08,  1500, 1.2, 3400, 0.7, 1.0],    // + metalik kenar
  tokmak:   [330, 270, 'triangle', 0.09,  950,  5.0, 2600, 0.5, 1.05],   // ahşap tıkırtı
  terazi:   [310, 230, 'triangle', 0.075, 1200, 1.6, 3000, 0.55, 1.0],
  paragraf: [450, 300, 'triangle', 0.06,  1900, 1.3, 3600, 0.6, 0.9],
};
function thud(A, o, t, type, heavy) {
  const [f0, f1, bt, dur, mf, mq, cf, cv, lv0] = LOCK[type] || LOCK.default;
  const k = jit(0.04), lv = lv0 * (heavy ? 1.35 : 1), dm = heavy ? 1.5 : 1;
  A.tone(o, t, bt, f0 * k, f1 * k, 0.002, dur * dm, 0.62 * lv);                         // pitchli gövde
  A.tone(o, t, 'sine', f0 * 2.5 * k, f1 * 2.3 * k, 0.001, dur * 0.7, 0.3 * lv);        // 2.5x harmonik (küçük hoparlörde duyulur)
  A.noiseTo(o, t, 'bandpass', mf * 1.2, mf * 0.8, mq, 0.001, 0.055 * dm, 0.95 * lv);     // tak geçicisi (800 Hz-3 kHz)
  A.noiseTo(o, t, 'bandpass', cf, cf * 0.85, 0.9, 0.0006, 0.014, cv * (heavy ? 1.2 : 1)); // parlak tık
  A.tone(o, t, 'sine', heavy ? 125 : 150, heavy ? 85 : 110, 0.003, heavy ? 0.16 : 0.09, heavy ? 0.45 : 0.22);   // alt ağırlık (varsa)
  if (heavy) A.noiseTo(o, t, 'bandpass', 700, 450, 0.8, 0.002, 0.12, 0.45);
  // v209: kılıç/sütun/terazi için 1–3 kHz saf tonlar kaldırıldı (örnekler yüklenmeden çalan bu yedek, kullanıcıya tiz ve mekanik geliyordu)
  if (type === 'tokmak') A.tone(o, t, 'triangle', 340, 300, 0.003, 0.14, 0.22);
  if (type === 'kanun') A.noiseTo(o, t, 'lowpass', 500, 220, 0.7, 0.003, 0.14, 0.4);
}
// Parlak "shing" geçicisi (3-6 kHz, kısa) + metalik tıngırtı
function shing(A, o, t, v) {
  A.noiseTo(o, t, 'bandpass', 3200, 5800, 1.3, 0.002, 0.11, v);
  A.noiseTo(o, t, 'highpass', 3500, 5500, 0.7, 0.002, 0.07, v * 0.45);
  A.tone(o, t, 'sine', 4300, 4300, 0.001, 0.12, v * 0.22);
  A.tone(o, t, 'sine', 5600, 5600, 0.001, 0.07, v * 0.14);
}
// Sarsıntı (3+ satır, tokmakta 2+): taş salonun titremesi. Alçak gümbürtü + görüntüdeki salınımla aynı ritimde
// iki geri tepme + taş kırıntısı tıkırtıları. Telefon hoparlöründe duyulsun diye enerji 150 Hz-1,2 kHz ağırlıklı.
function quake(A, o, t, n, type) {
  const tk = type === 'tokmak', k = Math.min(1, (tk ? 0.8 : 0.6) + 0.13 * (n - 2));
  sp(A, o, 'timpL', t, { v: 1.0 * k, rate: 0.6, lp: 1000 });
  sp(A, o, 'bd', t + 0.01, { v: 0.9 * k, rate: 0.72, lp: 800 });
  if (tk) sp(A, o, 'cajon3', t, { v: 0.7 * k, rate: 0.55, lp: 1500 });
  A.tone(o, t, 'sine', 150, 55, 0.004, 0.5, 0.5 * k);                                  // alt gümbürtü
  A.tone(o, t, 'triangle', 230, 120, 0.004, 0.35, 0.22 * k);                           // telefonda duyulan gövde
  A.noiseTo(o, t, 'lowpass', 1100, 200, 0.9, 0.015, 0.8 + 0.1 * n, 0.4 * k);           // taş homurtusu (uzun kuyruk)
  const D = (160 + 40 * n) / 3000;                                                     // render.clearShake süresiyle aynı
  for (let i = 1; i <= 2; i++) A.tone(o, t + D * i, 'sine', 180, 95, 0.003, 0.16, 0.3 * k * (1 - i * 0.3));
  const m = 4 + n * 2;                                                                 // kırıntılar (sentez: ses sınırına takılmaz)
  for (let i = 0; i < m; i++) {
    const tt = t + 0.1 + Math.random() * (0.45 + 0.06 * n), f = 1600 + Math.random() * 2400;
    A.noiseTo(o, tt, 'bandpass', f, f * 0.85, 5, 0.001, 0.04, (0.09 + Math.random() * 0.1) * k);
  }
}
// Kısa yankı kuyruğu: aynı notanın sönen 2 tekrarı
function tail(A, o, t, midi, v, pan = 0) {
  bell(A, o, t + 0.11, midi, v * 0.32, 0.5, pan * 0.6); bell(A, o, t + 0.22, midi, v * 0.16, 0.45, -pan * 0.6);
}

// Satır silme, gerçek örneklerle. v100: pesten tize hiyerarşi; çan yalnız 4+ satırda (sık duyulan tiz çan yorucuydu).
//  1 satır: arpta alçak beşli (Re3 + La3), kısa ve sıcak
//  2 satır: üç notalı yükselen arp (Re3 La3 Re4) + yumuşak timpani
//  3 satır: beş notalı arp (La4'e kadar) + akor çiçeği + daha güçlü timpani
//  4+ satır: eski tam ödül: çan/glokenspiel arpeji, akor çiçeği, gong (ve mekâna göre parlak üst katmanlar)
// + her zaman tamamlayan parçanın imza vurgusu. Örnekler yüklü değilse false (sentez yedeği).
function clearSamples(A, o, t, n, r, type, sh = 0) {
  const nn = Math.max(1, Math.min(4, n | 0));
  const pg = lvK(sh);
  if (nn < 4) {
    if (!have('harp_D3', 'harp_D4', 'timp')) return false;
    signature(A, o, t, type, nn);
    const S = 0.07, b = r - 12;                    // Re3 (müzikle aynı ton kaydırması)
    const notes = nn === 1 ? [[0, 0.7, -0.1], [7, 0.55, 0.12]]
      : nn === 2 ? [[0, 0.7, -0.2], [7, 0.58, 0], [12, 0.52, 0.2]]
      : [[0, 0.72, -0.3], [7, 0.6, -0.12], [12, 0.56, 0.05], [16, 0.5, 0.2], [19, 0.46, 0.32]];
    notes.forEach(([x, v, pn], i) => harpNote(A, o, t + 0.015 + i * S, b + x, v * (1 + pg * 0.08), pn));
    if (sh >= 3) harpNote(A, o, t + 0.015 + notes.length * S, b + 24, 0.16 + 0.08 * pg, 0.25);   // ilerleme: üstte tek yumuşak oktav
    if (nn >= 2) sp(A, o, 'timp', t, { v: nn === 2 ? 0.32 : 0.5, rate: Math.pow(2, (r - 62) / 12) * jit(0.02), lp: 1200 });
    if (nn === 3) {                                // akor çiçeği: arpta birlikte, alçak
      const tb = t + 0.015 + notes.length * S + 0.05;
      [0, 7, 12, 16].forEach((x, i) => harpNote(A, o, tb + i * 0.012, b + x, 0.3, (i - 1.5) * 0.25));
    }
    return true;
  }
  if (!have('tb_D5', 'gl_G5', 'timp')) return false;
  const S = 0.058;
  signature(A, o, t, type, nn);
  const notes = [[12, 0.62, -0.1], [19, 0.46, 0.15], [16, 0.4, -0.2], [24, 0.4, 0.25], [7, 0.4, -0.3], [28, 0.34, 0.3], [31, 0.3, 0.1], [0, 0.5, 0], [26, 0.34, -0.3], [36, 0.26, 0.3]];
  const W = 0.14 + pg * 0.04;
  notes.forEach(([x, v, pn], i) => bellNote(A, o, t + 0.02 + i * S, r + x, v * (1 + pg * 0.12), pn, W));
  if (sh >= 2) { bellNote(A, o, t + 0.03, r + 24, 0.1 + 0.07 * pg, 0.2, 0.2); bellNote(A, o, t + 0.03 + S, r + 31, 0.08 + 0.06 * pg, -0.2, 0.2); }
  if (sh >= 4) sp(A, o, 'fcym', t + 0.05, { v: 0.08 + 0.1 * pg, rate: 1.1, pan: 0.25, hp: 2500, cut: 0.7, w: 0.2 });
  if (sh >= 6) sp(A, o, 'chimes', t + 0.08, { v: 0.1 + 0.05 * pg, rate: 1.2, pan: -0.25, hp: 2500, cut: 0.9, w: 0.2 });
  sparkle(A, o, t + 0.04, 0.3, 4200 + sh * 250, 0.03 + 0.1 * pg);
  const tb = t + 0.02 + notes.length * S * 0.7;
  [0, 7, 12, 16, 19].forEach((x, i) => bellNote(A, o, tb, r + x, 0.22, (i - 2) * 0.25));
  sp(A, o, 'timp', t, { v: 0.75, rate: Math.pow(2, (r - 62) / 12) * jit(0.02), lp: 1500 });
  sp(A, o, 'gong', t + 0.04, { v: 0.62, rate: 1 * Math.pow(2, (r - 62) / 12), w: 0.3 });
  sp(A, o, 'fcym', t + 0.3, { v: 0.2, rate: 1, pan: -0.3 });
  sparkle(A, o, t + 0.1, 0.5, 4200, 0.1);
  return true;
}
// Parçaya göre gerçek örnek yerleşmesi: [sert katman havuzu, sert hız, sert seviye, gövde havuzu, gövde hız, gövde seviye, alçak geçiren Hz]
const LOCKS = {
  default:  [['wood1', 'wood2', 'wood3'], 1.0, 0.55, ['cajon1', 'cajon2'], 1.0, 0.5, 5200],
  sutun:    [['clav1', 'clav2'], 0.85, 0.6, ['cajon1', 'cajon2'], 0.85, 0.55, 4200],     // mermer: sert, kuru
  tokmak:   [['wood1', 'wood2'], 0.85, 0.65, ['cajon1', 'cajon2'], 0.95, 0.45, 4800],    // ahşap
  kanun:    [['wood3', 'clav1'], 0.7, 0.45, ['cajon3'], 0.75, 0.7, 3400],                // kalın taş tablet: ağır
  terazi:   [['clav1', 'clav2'], 1.12, 0.5, ['cajon1', 'cajon2'], 1.15, 0.38, 5600],
  paragraf: [['wood3', 'wood2'], 1.05, 0.38, ['seal'], 1.0, 0.62, 4200],                 // mühür: boğuk
  kilic:    [['clav2', 'clav1'], 1.3, 0.55, ['cajon1', 'cajon2'], 1.2, 0.34, 6500],
  kalem:    [['wood3', 'wood1'], 1.3, 0.42, ['cajon2', 'cajon1'], 1.35, 0.26, 6000],     // hafif
};
// Malzemeye özgü ek katmanlar (taş ağır / ahşap sert / metal tık / hafif metal / kâğıt yumuşak / boğuk mühür).
// pr: parlaklık çarpanı (seviye ile çok hafif artar), L: ek seviye çarpanı
function lockExtra(A, o, t, type, heavy, pr, L) {
  const j = jit(0.03);
  switch (type) {
    case 'kanun':    // kalın taş tablet: derin, uzun bir gümbürtü
      sp(A, o, 'bd', t, { v: 0.34 * L, rate: 1.15 * j, lp: 900, cut: 0.34 });
      sp(A, o, 'cajon3', t, { v: 0.2 * L, rate: 0.6, lp: 1500, cut: 0.2 });
      break;
    case 'sutun':    // mermer: kuru, sert çıtırtı + tok alt
      sp(A, o, 'clav1', t, { v: 0.3 * L, rate: 0.75 * j * pr, hp: 900, cut: 0.1 });
      sp(A, o, 'bd', t, { v: 0.2 * L, rate: 1.4, lp: 1100, cut: 0.2 });
      break;
    case 'tokmak':   // sert ahşap: net "tok" + hafif tokmak çıtlaması
      sp(A, o, 'slap2', t, { v: 0.2 * L, rate: 1.2 * j, hp: 1200, lp: 6000, cut: 0.12 });
      sp(A, o, 'wood2', t + 0.003, { v: 0.3 * L, rate: 0.7 * j, lp: 4500, cut: 0.12 });
      break;
    case 'kilic':    // metal tık: kısa üçgen/ses tıngısı
      sp(A, o, 'tri', t, { v: 0.2 * L, rate: 2.0 * j * pr, hp: 2400, cut: 0.2 });
      sp(A, o, 'tick', t, { v: 0.22 * L, rate: 2.2 * pr, hp: 2000 });
      break;
    case 'terazi':   // hafif metal: ince kefe tıngırtısı
      sp(A, o, 'fcym', t + 0.004, { v: 0.2 * L, rate: 1.35 * j * pr, hp: 2800, cut: 0.2, w: 0.15 });
      break;
    case 'kalem':    // kâğıt/yumuşak: hışırtı, sert vuruş yok
      sp(A, o, 'rustle', t, { v: 0.4 * L, rate: 1.25 * j, cut: 0.13 });
      break;
    case 'paragraf': // boğuk mühür damgası
      sp(A, o, 'cajon2', t, { v: 0.25 * L, rate: 0.62, lp: 1300, cut: 0.2 });
      break;
    default:
  }
}
// Örneklerle yerleşme; yüklü değilse false (sentez yedeği çalışır). heavy: sert düşürme için ağır katman. lvl: çok hafif parlaklık/enerji
function lockSamples(A, o, t, type, heavy, lvl = 0) {
  const L = LOCKS[type] || LOCKS.default;
  const pr = 1 + lvK(lvl) * 0.06, en = 1 + lvK(lvl) * 0.1;
  const k = jit(0.04), hv = (heavy ? 1.25 : 1) * en;
  const hard = rrVar('lk' + type, L[0]) || rrVar('lkd', LOCKS.default[0]), body = rrVar('lb' + type, L[3]) || rrVar('lbd', LOCKS.default[3]);
  if (!hard || !body) return false;
  sp(A, o, hard, t, { v: L[2] * hv, rate: L[1] * k * pr, lp: L[6] * pr, cut: heavy ? 0 : 0.28, zorla: true });
  sp(A, o, body, t + 0.002, { v: L[5] * hv, rate: L[4] * jit(0.04), lp: L[6] * 0.7, cut: heavy ? 0 : 0.3, zorla: true });
  lockExtra(A, o, t, type, heavy, pr, en);
  return true;
}
// Her olay için hafif "mühür" imzaları: tamamlayan parçanın türüne göre kısa vurgu (satır silmede üstte)
function signature(A, o, t, type, n) {
  const gain = 1 + Math.min(3, n - 1) * 0.07;
  switch (type) {
    case 'tokmak':   // ahşap tokmak vuruşu: "Hüküm!"
      sp(A, o, rrPick('sg', ['slap1', 'slap2']), t, { v: 0.95 * gain, rate: jit(0.03) });
      sp(A, o, 'wood1', t, { v: 0.35, rate: 0.8 * jit(0.03), lp: 4500 });
      sp(A, o, 'cajon1', t, { v: 0.4, rate: 0.9, lp: 2500 });
      return true;
    case 'terazi':   // ince metal kefe çınlaması
      sp(A, o, 'fcym', t, { v: 0.55 * gain, rate: jit(0.02), pan: 0.2 });
      sp(A, o, 'hbell', t + 0.015, { v: 0.32 * gain, rate: 1.3 * jit(0.02), pan: -0.2 });
      return true;
    case 'kilic':    // parlak metalik "şing"
      sp(A, o, 'tri', t, { v: 0.5 * gain, rate: 1.25 * jit(0.02) });
      sp(A, o, 'chimes', t, { v: 0.3 * gain, rate: 1.0 });
      shing(A, o, t, 0.22 * gain);
      return true;
    case 'kalem':    // yumuşak kâğıt hışırtısı
      sp(A, o, 'rustle', t, { v: 0.8, rate: jit(0.05) });
      sp(A, o, 'rustle', t + 0.07, { v: 0.5, rate: 1.15 * jit(0.05), pan: 0.2 });
      sp(A, o, 'tick', t + 0.1, { v: 0.2, rate: 1.4 });
      return true;
    case 'sutun':    // ağır taş gümbürtüsü
      sp(A, o, 'timpL', t, { v: 0.85 * gain, rate: 1.0 * jit(0.03), lp: 1500 });
      sp(A, o, 'bd', t, { v: 0.4, rate: 1.0, lp: 1200 });
      return true;
    case 'kanun':    // LEX tableti: daha da ağır
      sp(A, o, 'timpL', t, { v: 0.9 * gain, rate: 0.9 * jit(0.03), lp: 1300 });
      sp(A, o, 'bd', t, { v: 0.7, rate: 0.9, lp: 1000 });
      sp(A, o, 'cajon3', t, { v: 0.3, rate: 0.7, lp: 1800 });
      return true;
    case 'paragraf': // balmumu mühür damgası: boğuk tok vuruş
      sp(A, o, 'seal', t, { v: 0.95 * gain, rate: 0.95 * jit(0.03) });
      sp(A, o, 'cajon2', t, { v: 0.45, rate: 0.8, lp: 1800 });
      sp(A, o, 'tick', t + 0.004, { v: 0.2, rate: 0.9 });
      return true;
    default: return false;
  }
}

// v209: örnekler ilk efektte değil, ses bağlamı açılır açılmaz (ilk dokunuş / menü) yüklenmeye başlar
export function sfxHazirla() { try { const A = music.core(); if (A && !smpLoading && !smpCtx) loadSamples(A.ctx); } catch (_) { /* yoksay */ } }
export const sfx = {
  // v210: altın parça uyarısı (eskiden music.chime: 1,3–4 kHz saf osilatör tonları, taslaktan kalma tiz/mekanik ses).
  // Gerçek çan örnekleriyle yumuşak iki nota (Re5 → La5, müziğin tonunda); örnek yoksa alçak, yumuşak sinüs yedeği
  altin(lvl = 0) {
    play('altin', 1.4, (A, o, t) => {
      const r = 74 + keyOf(Math.max(0, Math.min(7, lvl | 0)));
      if (have('tb_D5') || have('gl_G5')) {
        bellNote(A, o, t, r, 0.3, -0.1, 0.2);
        bellNote(A, o, t + 0.09, r + 7, 0.22, 0.1, 0.2);
        return;
      }
      A.tone(o, t, 'sine', A.hz(r), A.hz(r), 0.006, 0.6, 0.16);
      A.tone(o, t + 0.09, 'sine', A.hz(r + 7), A.hz(r + 7), 0.006, 0.55, 0.11);
    }, { gap: 300, wet: 0.25 });
  },
  // Denarius ödemesi: gümüş sikkeler birbirine çarpıp keseye düşer (inharmonik kısa metal tınılar + kese tokluğu)
  sikke(n = 5) {
    play('sikke', 1.4, (A, o, t) => {
      let at = t;
      for (let i = 0; i < n; i++) {
        const k = jit(0.06), v = 0.34 * (1 - i * 0.09);
        const f = 3150 * k * (1 + (i % 2) * 0.13);
        A.tone(o, at, 'sine', f, f * 0.995, 0.0008, 0.16 + Math.random() * 0.08, v);
        A.tone(o, at, 'sine', f * 1.51, f * 1.5, 0.0008, 0.09, v * 0.55);
        A.tone(o, at, 'sine', f * 2.27, f * 2.26, 0.0006, 0.05, v * 0.3);
        A.noiseTo(o, at, 'highpass', 5200, 9000, 0.7, 0.0005, 0.018, v * 0.35);
        at += 0.045 + Math.random() * 0.05 + i * 0.01;
      }
      A.tone(o, at + 0.02, 'sine', 210, 140, 0.004, 0.12, 0.22);   // keseye oturma
      A.noiseTo(o, at + 0.02, 'lowpass', 900, 500, 0.8, 0.004, 0.09, 0.18);
    }, { gap: 200, wet: 0.16, prio: true });
  },
  // Arayüz tıkı: yumuşak ahşap/kâğıt, biraz gövdeli
  ui() {
    play('ui', 0.2, (A, o, t) => {
      const k = jit(0.05);
      if (have('wood3')) { sp(A, o, 'wood3', t, { v: 0.45, rate: 1.15 * k, lp: 5000, zorla: true }); return; }   // v209: örnek yüklüyse sentez yedeğine düşme
      A.tone(o, t, 'sine', 980 * k, 520 * k, 0.002, 0.04, 0.34);
      A.tone(o, t, 'sine', 240 * k, 150, 0.003, 0.07, 0.3);
      A.noiseTo(o, t, 'bandpass', 2200 * k, 1500, 2, 0.001, 0.02, 0.32);
    }, { gap: 25, wet: 0.04 });
  },
  move() {
    play('move', 0.12, (A, o, t) => {
      const k = jit(0.05);
      if (have('tick')) { sp(A, o, 'tick', t, { v: 0.2, rate: 1.5 * k, lp: 3800, zorla: true }); return; }
      A.noiseTo(o, t, 'bandpass', 2000 * k, 1700, 3, 0.001, 0.016, 0.16);
      A.tone(o, t, 'sine', 900 * k, 700, 0.001, 0.018, 0.07);
    }, { gap: 35, wet: 0.01 });
  },
  // Alçalma adımı: çok hafif tık (main.js bağlamak isterse)
  softDrop() {
    play('soft', 0.04, (A, o, t) => {
      A.noiseTo(o, t, 'bandpass', 1500, 1200, 3, 0.001, 0.012, 0.08);
      A.tone(o, t, 'sine', 600, 500, 0.001, 0.014, 0.04);
    }, { gap: 45, wet: 0.01 });
  },
  // Dönüş: kısa hışırtı (1.2-3 kHz süpürme) + ~1.5 kHz perdeli tık
  rotate() {
    play('rotate', 0.2, (A, o, t) => {
      const k = jit(0.07);
      if (have('tick')) { sp(A, o, 'tick', t, { v: 0.3, rate: 1.1 * k, lp: 4500, zorla: true });   // minik ahşap tık + çok hafif hışırtı
        A.noiseTo(o, t, 'bandpass', 1400 * k, 2600 * k, 1.2, 0.004, 0.035, 0.12);
        return;
      }
      A.noiseTo(o, t, 'bandpass', 1200 * k, 2600 * k, 1.4, 0.004, 0.04, 0.5);     // hışırtı
      A.tone(o, t + 0.02, 'triangle', 640 * k, 520 * k, 0.002, 0.035, 0.3);       // sıcak ahşap tık (bip değil)
      A.noiseTo(o, t + 0.02, 'bandpass', 2400, 2000, 1.2, 0.0006, 0.01, 0.3);
    }, { gap: 45, wet: 0.01 });
  },
  hold() {
    play('hold', 0.4, (A, o, t) => {
      if (have('rustle')) { sp(A, o, 'rustle', t, { v: 0.5, rate: 1.1 * jit(0.04), pan: 0.15, zorla: true }); return; }
      A.noiseTo(o, t, 'bandpass', 3600, 1200, 0.8, 0.04, 0.24, 0.42);               // kâğıt kayması
      A.noiseTo(o, t + 0.02, 'highpass', 5200, 2600, 0.6, 0.05, 0.2, 0.12);
      A.tone(o, t + 0.17, 'sine', 600, 420, 0.003, 0.05, 0.1);
    }, { gap: 60, wet: 0.06 });
  },
  // Her parça yerleşmesi: kısa, malzemeye göre ayrışan; x: parçanın tahta üzerindeki merkez konumu (hücre), lvl: seviye
  lock(type, x, lvl = 0) {
    play('lock', 0.5, (A, o, t) => { if (!lockSamples(A, o, t, type, false, lvl)) thud(A, o, t, type, false); }, { gap: 20, prio: true, wet: 0.12, pan: panOf(x) });
  },
  // Hızlı düşürme: whoosh + AĞIR darbe (timpani + bas davul) + alçak, uzun kuyruk; lock'tan belirgin biçimde daha alçak/uzun (mesafe n hücre)
  hardDrop(type, n = 8, x, lvl = 0) {
    const d = Math.max(0.1, Math.min(0.17, 0.07 + n * 0.006)), en = 1 + lvK(lvl) * 0.1;
    play('hard', 1.5, (A, o, t) => {
      const smp = have('timp', 'bd', 'cajon1', 'wood1');
      A.noiseTo(o, t, 'bandpass', 2800, 300, 1.2, 0.01, d, smp ? 0.28 : 0.8);            // aşağı süpürmeli whoosh (örnekte hafif)
      if (!smp) A.tone(o, t, 'sine', 1400, 250, 0.008, d, 0.14);
      const tt = t + d * 0.92, heavy = type === 'kanun' || type === 'sutun';
      // alçak kuyruk (örnek olsun olmasın): inen sinüs + 2. harmonik (küçük hoparlörde duyulur) + yumuşak alçak gürültü
      A.tone(o, tt, 'sine', 96, 46, 0.004, 0.55, 0.55 * en);
      A.tone(o, tt, 'sine', 192, 92, 0.004, 0.3, 0.2 * en);
      A.noiseTo(o, tt, 'lowpass', 420, 140, 0.7, 0.003, 0.42, 0.4 * en);
      if (!smp) { thud(A, o, tt, type, true); return; }
      lockSamples(A, o, tt, type, true, lvl);
      sp(A, o, heavy && SM.timpL ? 'timpL' : 'timp', tt, { v: (heavy ? 0.9 : 0.8) * en, rate: 0.8 * jit(0.04), lp: 1400 });   // timpani (lock'tan bir üçlü aşağı)
      sp(A, o, 'bd', tt, { v: (heavy ? 0.8 : 0.62) * en, rate: 0.85 * jit(0.04), lp: 1200 });
      if (have('cajon3')) sp(A, o, 'cajon3', tt + 0.01, { v: 0.4, rate: 0.7, lp: 1600 });
    }, { prio: true, wet: 0.18, pan: panOf(x) });
  },
  // Satır silme: sayıya göre kademeli (1: ışıltılı çınlama, 2: daha yüksek+ikinci ses, 3: arp+akor çiçeği, 4+: fanfar); seviye ile hafifçe yükselir
  quake(n, type = '', x) {
    play('quake', 1.4, (A, o, t) => quake(A, o, t, n, type), { prio: true, wet: 0.22, pan: panOf(x) });
  },
  lineClear(n, lvl = 0, type = '', x) {
    const sh = Math.max(0, Math.min(7, lvl | 0)), r = 62 + keyOf(sh);     // Re + müzikle aynı ton kaydırması (music.js KEY)
    const br = 1 + Math.min(3, sh) * 0.12;
    play('clear', 3.4, (A, o, t) => {
      if (clearSamples(A, o, t, n, r, type, sh)) return;
      if (n < 4) {      // v100: örnekler yüklenmeden: çansız, alçak gövde (sayıyla güçlenir)
        thump(A, o, t, 0.24 + 0.04 * n);
        timp(A, o, t, A.hz(r - 12), 0.16 + 0.07 * n, 0.5 + 0.1 * n);
      } else {
        thump(A, o, t, 0.32);
        shing(A, o, t, 0.7);
        // cornu tarzı kısa pirinç: iki kısa vuruş + uzun akor (hızlı kabarma)
        brass(A, o, t, r, 0.16, 0.17, br); brass(A, o, t, r + 7, 0.16, 0.13, br);
        brass(A, o, t + 0.17, r + 4, 0.16, 0.17, br); brass(A, o, t + 0.17, r + 12, 0.16, 0.13, br);
        [0, 7, 12, 16].forEach((x) => brass(A, o, t + 0.34, r + x, 0.75, 0.16, br));
        // parlak yükselen arp üstte
        [0, 4, 7, 12, 16, 19].forEach((x, i) => bell(A, o, t + 0.02 + i * 0.055, r + 12 + x, 0.36, 0.6, (i - 2.5) * 0.3));
        const tb = t + 0.36;
        [12, 19, 24, 28, 31].forEach((x, i) => bell(A, o, tb, r + x, 0.2, 1.1, (i - 2) * 0.4));
        shing(A, o, tb, 0.5); tail(A, o, tb, r + 31, 0.45, 0.4);
        crotale(A, o, t + 0.34, r + 36, 0.09, -0.4); crotale(A, o, t + 0.42, r + 40, 0.09, 0.4); crotale(A, o, t + 0.5, r + 43, 0.08, 0);
        sparkle(A, o, t, 0.4, 3200, 0.28);
        sparkle(A, o, tb, 0.8, 5000, 0.24);                        // zil ışıltısı
        thump(A, o, tb, 0.2);
      }
    }, { prio: true, wet: 0.16, pan: panOf(x), vol: 1 * (1 + lvK(lvl) * 0.12) });
    if (n >= 3) music.duck(0.5, 0.3); else if (n === 2) music.duck(0.6, 0.15);
  },
  // Yeni mahkeme: dürüst kısa fanfar (4 nota) + davul
  // Aşama atlama: iki notalı, yumuşak ve kısa (mekân değişimindeki fanfardan çok daha hafif)
  stageUp() {
    play('stage', 0.7, (A, o, t) => {
      A.tone(o, t, 'sine', A.hz(76), A.hz(76), 0.006, 0.28, 0.07);
      A.tone(o, t + 0.09, 'triangle', A.hz(83), A.hz(83), 0.006, 0.4, 0.06);
      A.tone(o, t + 0.09, 'sine', A.hz(95), A.hz(95), 0.006, 0.3, 0.025);
    }, { gap: 200, wet: 0.14 });
  },
  levelUp(lvl = 1, delay = 0.3) {
    // v144: yapay boru fanfarı (Do majör arpej + akor) kaldırıldı: tek sentez çalgıydı, müziğin tonunda değildi (Re), Constantinopolis'te Hicaz'la çatışıyordu
    // ve müziği kısıyordu. Kutlamayı müziğin kendi glissandosu taşır; burada yalnız ezgisiz vurgu: timpani + bas davul + zil (her tema ve tonla uyumlu).
    play('level', 1.6, (A, o, t0) => {
      const t = t0 + delay;
      if (have('timpL', 'fcym')) {
        sp(A, o, 'timpL', t, { v: 0.55, rate: 0.7, lp: 1200 });
        sp(A, o, 'timpL', t + 0.12, { v: 0.7, rate: 0.66, lp: 1100 });
        if (have('bd')) sp(A, o, 'bd', t + 0.12, { v: 0.35, rate: 0.9, lp: 900 });
        sp(A, o, 'fcym', t + 0.14, { v: 0.22, rate: 1, pan: -0.25, w: 0.2 });
        sp(A, o, 'fcym', t + 0.16, { v: 0.16, rate: 1.12, pan: 0.25, w: 0.2 });
      } else {
        const f = A.hz(38 + keyOf(lvl));   // yedek: müziğin tonik notasında (Re) iki timpani vuruşu
        timp(A, o, t, f, 0.6, 0.6); timp(A, o, t + 0.12, f, 0.8, 0.9);
      }
    }, { prio: true, wet: 0.15 });
  },
  // Dava düştü: "tokmak hükmü": iki hızlı vuruş + ağır son darbe, ardından inen çan figürü (Fa-Re-La-Re, Re minör) ve gong kuyruğu (~2.5 sn)
  gameOver(lvl = 0) {
    const r = 62 + keyOf(lvl);
    play('over', 4.8, (A, o, t) => {
      if (!have('slap1', 'timpL', 'bd', 'tb_D5')) { gameOverSynth(A, o, t, r); return; }
      const knock = (tt, v, rate) => {      // tokmak vuruşu: sopa + ahşap + hafif gövde
        sp(A, o, 'slap1', tt, { v: 0.8 * v, rate: rate * jit(0.03), cut: 0.3 });
        sp(A, o, 'wood1', tt, { v: 0.5 * v, rate: 0.75 * rate * jit(0.03), lp: 4800, cut: 0.2 });
        sp(A, o, 'cajon1', tt, { v: 0.3 * v, rate: 0.8, lp: 2600, cut: 0.25 });
      };
      knock(t, 0.8, 1.0); knock(t + 0.2, 0.9, 1.05);
      const ts = t + 0.52;                  // son darbe: ağır tokmak + timpani + bas davul + alçak boom
      sp(A, o, 'slap1', ts, { v: 1.0, rate: 0.82, cut: 0.5 });
      sp(A, o, 'wood3', ts, { v: 0.7, rate: 0.6, lp: 4200, cut: 0.4, w: 0.1 });
      sp(A, o, 'timpL', ts, { v: 1.0, rate: 0.72, lp: 1500, w: 0.1 });
      sp(A, o, 'bd', ts, { v: 0.9, rate: 0.8, lp: 1300 });
      A.tone(o, ts, 'sine', 92, 44, 0.004, 0.7, 0.5); A.tone(o, ts, 'sine', 184, 88, 0.004, 0.3, 0.18);
      // inen çan figürü (Re minör): Fa5 - Re5 - La4, sonra alçak Re4 + gong
      [[15, 1.0, 0.5, -0.15], [12, 1.27, 0.45, 0.1], [7, 1.54, 0.42, -0.05]].forEach(([x, d, v, pn]) => bellNote(A, o, t + d, r + x, v, pn, 0.28));
      const tf = t + 1.86;
      bellNote(A, o, tf, r, 0.55, 0, 0.3);
      sp(A, o, 'timp', tf, { v: 0.45, rate: 0.7 * Math.pow(2, (r - 62) / 12), lp: 900 });
      sp(A, o, 'gong', tf, { v: 0.5, rate: 0.85 * Math.pow(2, (r - 62) / 12), lp: 3500, cut: 2.6, w: 0.35 });
    }, { prio: true, wet: 0.2, vol: 0.8 });
    music.duck(0.55, 1.2);
  },
};
// Dava düştü, örnek yoksa sentez yedeği: iki tokmak + inen minör cümle + son yumuşak tokmak
function gameOverSynth(A, o, t, r) {
  gavel(A, o, t, 0.7); gavel(A, o, t + 0.2, 0.75); gavel(A, o, t + 0.52, 1.1);
  A.tone(o, t + 0.52, 'sine', 92, 44, 0.004, 0.7, 0.5);
  [[15, 1.0], [12, 1.27], [7, 1.54], [0, 1.86]].forEach(([x, d], i) => {
    const f = A.hz(r + x), last = i === 3;
    A.tone(o, t + d, 'triangle', f, f * 0.985, 0.012, last ? 1.4 : 0.35, last ? 0.34 : 0.28);
    A.tone(o, t + d, 'sine', f * 0.5, f * 0.5, 0.012, last ? 1.6 : 0.4, 0.2);
  });
}
