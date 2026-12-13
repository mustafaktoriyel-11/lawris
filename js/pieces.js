import { THEME } from './theme.js';
// Lex Stack - parça tanımları ve sprite çizimi
export const TYPES = ['sutun', 'tokmak', 'kanun', 'terazi', 'paragraf', 'kilic', 'kalem'];
// Üretim ağırlıkları (Kılıç yarı olasılıkla gelir)
export const WEIGHTS = { sutun: 1, tokmak: 1, kanun: 1, terazi: 1, paragraf: 1, kilic: 0.5, kalem: 1 };

const BASE = {
  sutun: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]],
  tokmak: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]],
  kanun: [[0, 0], [1, 0], [0, 1], [1, 1]],
  terazi: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]],
  paragraf: [[1, 0], [2, 0], [0, 1], [1, 1]],   // 4'lü S (§ biçimine uygun)
  // son iki hücre bıçaktır (dönmede sıra korunur)
  kilic: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2], [1, 3]],
  kalem: [[0, 0], [0, 1], [0, 2]],
};

// 90 derece saat yönü: (x,y) -> (h-1-y, x)
function rotateCells(cells) {
  const h = Math.max(...cells.map((c) => c[1])) + 1;
  return cells.map(([x, y]) => [h - 1 - y, x]);
}
const SHAPES = {};
const SETS = {};
for (const t of TYPES) {
  SHAPES[t] = [BASE[t]];
  for (let i = 1; i < 4; i++) SHAPES[t][i] = rotateCells(SHAPES[t][i - 1]);
  SETS[t] = SHAPES[t].map((cs) => new Set(cs.map((c) => c[0] + ',' + c[1])));
}
export const cellsOf = (type, rot) => SHAPES[type][rot & 3];
export const hasCell = (type, rot, x, y) => SETS[type][rot & 3].has(x + ',' + y);
export function sizeOf(type, rot) {
  const cs = cellsOf(type, rot);
  return { w: Math.max(...cs.map((c) => c[0])) + 1, h: Math.max(...cs.map((c) => c[1])) + 1 };
}

// ---------- Renk paleti ----------
const C = {
  gold: '#C9A227', goldD: '#8C6F12', wood: '#7A4E2D', woodD: '#4E2F18',
  marble: '#E8E4DA', marbleD: '#A9A397', bordo: '#7A1F2B', bordoD: '#4A1119',
  green: '#2F5D50', greenD: '#1B3A31',
  ink: '#F3EBD3', steel: '#888780', steelD: '#5F5E5A',
};
// v170 SABİT PALET (kullanıcı kararı 13 Ara 11:31): bütün temalarda (Klasik dahil) parça renkleri aynı. Temel Constantinopolis'in İznik paleti
// (en kolay ayırt edilen), tokmak klasikteki ceviz (biraz daha sıcak/açık: lacivert zeminde kararmasın), kalem Tyros moru (iki kahve parça olmasın).
// VIP temalar parça rengini DEĞİŞTİRMEZ; yalnız kilitli taş, çerçeve, arayüz, zemin, menü, müzik temaya özgü. (Eski Roma tonları v54: git geçmişinde.)
const PAL = {
  tokmak: { main: '#6E4128', dark: '#2A1409', acc: '#E6BC48' },
  terazi: { main: '#2EA6A8', dark: '#0B4446', acc: '#123A66', pivot: C.gold },
  sutun: { main: '#F2F4F0', dark: '#8C9AAC', acc: '#2A4B9B' },
  kanun: { main: '#AFC6B0', dark: '#2F4A3B', acc: '#2A4B9B', accD: '#14265A' },
  paragraf: { main: '#1E6E3C', dark: '#082A15', acc: C.gold },
  kilic: { main: '#1F3FA6', dark: '#0A1844', acc: '#F1F3F5', hilt: C.gold },
  kalem: { main: '#7A2E58', dark: '#331024', acc: '#F4ECD6', ring: '#D9A93A' },
};
// Deneme: ?islem=pirinc ile normal parçaların işlemeleri antik pirinç olur (parlak altın yalnızca altın parçalarda)
const ISLEM = (() => { try { return new URLSearchParams(location.search).get('islem'); } catch (_) { return null; } })();
if (ISLEM === 'pirinc') {
  const B = '#C2A26A', BD = '#6E5A33';
  PAL.tokmak.acc = '#D2B47E'; PAL.kanun.acc = B; PAL.kanun.accD = BD; PAL.paragraf.acc = B;
  PAL.terazi.acc = BD; PAL.terazi.pivot = B; PAL.kilic.hilt = B; PAL.kalem.ring = B;
}
const GOLDEN = { main: C.gold, dark: C.goldD, acc: C.ink, accD: '#A89C74', grip: C.goldD, gripD: '#5E4A0C', gem: C.bordo };

// ---------- VIP temalar (taslak, 12 Ara): parça renkleri + kilitli taş malzemesi ----------
// Kurallar: semboller değişmez; her parça ayırt edilebilir renkte kalır; altın parçalar (GOLDEN) her temada altın.
// ramp: kilitli taşın koyu→orta→açık tonu (oyulan sembol koyu uca düşer); edge: taş dış hattı; ring: düşen parçanın [dış, iç] kenarı.
const VIP_TEMA = {
  // Constantinopolis: İznik çinisi (v132, belirgin): mercan kırmızısı, firuze, sırlı beyaz, seladon, İznik yeşili, kobalt, manganez kahvesi.
  // Kilitli taşlar sırlı beyaz çini, semboller kobalt mavisi; düşen parça altın kenarlı. Sarı/safran kullanılmaz (altın parçayla karışır).
  constantinopolis: {
    ramp: [[0x1B, 0x33, 0x7C], [0x93, 0xAC, 0xD6], [0xF2, 0xF4, 0xEF]],
    edge: [0x1A, 0x2B, 0x60], hi: [0xFF, 0xFF, 0xFF], veins: false, tint: {},
    ring: ['rgba(8,18,52,0.9)', '#E8C25A'],
    plain: ['#F3F5F1', '#D9E1EA'],
    // oyun çerçevesi (render.js _paintFrame): sırlı beyaz çini, kobalt desen, firuze nokta; m (8+ kademe) zemini kobalta, deseni altına çeker
    // desen: render.js'teki çerçeve deseni ('karo' = çini karolar; yoksa klasik oluklu mermer biçimi, yalnız renkler temadan)
    frame: { desen: 'karo', base: '#E6ECF1', L0: '#FFFFFF', D0: '#14234C', mBase: '#22408C', mL0: '#B9CBEF', mD0: '#0A1230',
      motif: '#2447A0', mMotif: '#D9B04A', dot: '#33A8A5', shade: '12,22,58' },
    // kilitli taş oyma ayarları (çiniye özgü): kalemin tüyü kenar çizgisiyle (v146), LEX'te hafif oyma/kabartma (v147)
    // v163: altın oyma tonu kobalt çinide gri leke gibiydi (tokmağın başı, kılıcın kabzası, §): kapalı, semboller tek tonda kobalt; düz taş gölgesi mavimsi
    oyma: { kalemCizgi: true, lexHafif: true, altin: false, golge: 'rgba(30,52,120,0.26)' },
  },
  // Ephesus (v158 taslak): Ege renkleri. Parçalar: terakota, Ege turkuazı, krem mermer, açık Ege mavisi (LEX laciverti), zeytin, Ege laciverti, menekşe.
  // Kilitli taşlar pembe damarlı mermer (Efes'in renkli mermerleri), semboller koyu gül-kahve oyma. Pembe/gül tonlu parça yok (taşla karışır), sarı yok (altınla karışır).
  ephesus: {
    ramp: [[0x6E, 0x38, 0x3A], [0xC8, 0x9A, 0x96], [0xF4, 0xE6, 0xE1]],
    edge: [0x6A, 0x3C, 0x3E], hi: [0xFF, 0xFF, 0xFF], tint: {},
    damar: { koyu: '150,70,80', acik: '255,246,242', k: 1.5 },   // pembe mermer damarları (veins)
    ring: ['rgba(48,18,16,0.9)', '#E8C25A'],
    plain: ['#F3E4DF', '#DDBFB9'],
    // çerçeve: sıcak krem mermer, İon başlık, meander friz (turkuaz); 8+ kademede zemin Ege turkuazı, desen altın
    frame: { desen: 'meander', base: '#E9DCC6', L0: '#FFFBF2', D0: '#4A2E22', mBase: '#1E6F73', mL0: '#B6E2DE', mD0: '#082A2E',
      motif: '#2A8A8E', mMotif: '#D9B04A', dot: '#B65A2E', shade: '60,34,26' },
    // v162: kilitli taşta sembol tonu (kullanıcı: "blokların sabitlendiğindeki tonu"): klasiğin altın oyma tonu pembe mermerde
    // turuncu-kahve leke gibi duruyordu (kalemin tüyü, kılıcın kabzası, § yaldızı) → altın yok, tüm semboller koyu gül-kahve (ramp);
    // kenar parlaklığı ve düz taşın gölgesi de soğuk gri yerine pembe-sıcak
    oyma: { altin: false, kenarIsik: [0xFF, 0xF3, 0xEF], golge: 'rgba(118,62,64,0.30)' },
  },
  // Atlantis (v169 taslak): deniz renkleri. Parçalar: mercan, deniz camı turkuazı, sedef (inci beyazı), ıslak kum (LEX koyu), yosun yeşili, derin okyanus laciverti, deniz anemonu (macenta).
  // Kilitli taşlar yosunlu mermer (gri-yeşil, yeşil damar, alt kenarlarda yosun lekesi), semboller koyu deniz yeşili oyma. Sarı yok (altınla karışır), açık yeşil yok (taşla karışır).
  atlantis: {
    ramp: [[0x3A, 0x52, 0x46], [0x9E, 0xB0, 0xA2], [0xE2, 0xE9, 0xE0]],
    edge: [0x30, 0x48, 0x3C], hi: [0xFF, 0xFF, 0xFF], tint: {},
    damar: { koyu: '50,92,66', acik: '240,250,240', k: 1.6 },   // yeşil damar
    yosun: { renk: '64,112,52', acik: '130,170,80', k: 1 },     // v169: alt kenarlarda yosun lekeleri (buildMarble / getPlainMarble)
    ring: ['rgba(6,24,36,0.9)', '#E8C25A'],
    plain: ['#E2E9DF', '#B9C9BA'],
    // çerçeve: yosunlu açık mermer; sütunlara sarılan mercan dalları, başlıkta istiridye (tarak) kabuğu, frizde dalga (Vitruvius) şeridi;
    // 8+ kademede zemin derin deniz turkuazı, desen altın
    frame: { desen: 'mercan', base: '#D5DED3', L0: '#F6FAF3', D0: '#22362D', mBase: '#1E5A5E', mL0: '#B8E6E0', mD0: '#072426',
      motif: '#2A8682', mMotif: '#D9B04A', dot: '#D9674F', kabuk: '#F2E6E0', shade: '30,56,46' },
    oyma: { altin: false, kenarIsik: [0xF2, 0xF8, 0xEE], golge: 'rgba(48,82,62,0.32)' },
  },  // Petra (v180 taslak): katmanlı kumtaşı. Kilitli taşlar açık kum-gül, üstünde dalgalı kızıl/mor/aşı/açık tabakalar (damar yerine `bant`),
  // semboller koyu kızıl-kahve oyma. Sabit paletle karışmasın diye açık tutuldu (tokmak cevizi koyu kahve, kalem Tyros moru).
  petra: {
    ramp: [[0x5C, 0x2A, 0x22], [0xC4, 0x8C, 0x76], [0xF4, 0xE0, 0xD0]],
    edge: [0x6A, 0x32, 0x26], hi: [0xFF, 0xFF, 0xFF], tint: {},
    bant: { renkler: ['176,70,54', '128,72,118', '212,150,76', '255,238,222'], k: 1 },   // v180 kumtaşı tabakaları (veins yerine)
    ring: ['rgba(44,14,8,0.9)', '#E8C25A'],
    plain: ['#F2DCCB', '#DCB29A'],
    // çerçeve: kayaya oyulmuş kumtaşı; oluksuz, tabakalı sütun gövdesi, Nebati boynuzlu başlık, arşitravda ve kaidede basamaklı mazgal frizi;
    // 8+ kademede zemin koyu kök boya kızılı, desen altın
    // v186: çerçeve taşlardan belirgin koyu (gölgedeki kızıl kaya); kullanıcı: bloklar, sütun, çerçeve, düğmeler hepsi aynı renk
    frame: { desen: 'nebati', base: '#9A5440', L0: '#E9B497', D0: '#2A0D07', mBase: '#5E2418', mL0: '#D99A78', mD0: '#1A0604',
      motif: '#7C3A46', mMotif: '#D9B04A', dot: '#C88A44', shade: '74,32,22' },
    oyma: { altin: false, kenarIsik: [0xFF, 0xEE, 0xE0], golge: 'rgba(124,58,42,0.30)' },
  },
  // Segovia: Guadarrama graniti (su kemerinin taşı). Kilitli taşlar açık gri, üstünde koyu biyotit, beyaz feldispat ve parlak mika benekleri
  // (damar yerine `benek`), semboller koyu arduvaz grisi oyma. Sabit paletin sırlı beyaz sütunu ve seladon kanunuyla karışmasın diye orta-açık gri.
  segovia: {
    ramp: [[0x2C, 0x30, 0x36], [0x8C, 0x8E, 0x90], [0xCF, 0xCF, 0xCB]],
    edge: [0x3A, 0x3E, 0x44], hi: [0xFF, 0xFF, 0xFF], tint: {},
    benek: { koyu: '40,40,46', acik: '250,248,240', mika: '255,252,236', k: 1 },
    ring: ['rgba(14,18,24,0.9)', '#E8C25A'],
    plain: ['#CDCDC8', '#A7A8A6'],
    // çerçeve: Mudéjar tuğla (sıcak terakota, açık harç), sırlı yeşil yıldız geçme + beyaz sır; başlıkta testere dişi tuğla;
    // 8+ kademede zemin koyu yanık tuğla, desen altın
    frame: { desen: 'mudejar', base: '#B9765A', L0: '#F2C8AE', D0: '#3A1A10', mBase: '#5A3226', mL0: '#D8A486', mD0: '#1C0C07',
      motif: '#2E7A62', mMotif: '#D9B04A', dot: '#EFE8D8', harc: 'rgba(236,222,200,0.55)', shade: '58,28,18' },
    oyma: { altin: false, kenarIsik: [0xF2, 0xF2, 0xEE], golge: 'rgba(50,56,64,0.30)' },
  },
};
export const VIP = (() => { try { return VIP_TEMA[window.__lsVip] || null; } catch (_) { return null; } })();
// v170: VIP.pal kaldırıldı (sabit palet)
// kilitli taş dış hattı (render.js cutEdge de kullanır)
export const TAS_KENAR = VIP ? '#' + VIP.edge.map((v) => v.toString(16).padStart(2, '0')).join('') : '#7A7263';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function fillStroke(c, fill, stroke, lw) {
  c.fillStyle = fill; c.fill();
  c.strokeStyle = stroke; c.lineWidth = lw; c.stroke();
}

// ---------- Parça çizimleri (rot 0) ----------
function dTokmak(c, s, P) {
  // Levha: T biçimli ceviz plaka + üstüne altınla işlenmiş tokmak
  const cells = BASE.tokmak, A = P.acc, D = P.dark;
  unionPlate(c, s, cells, P);
  c.save(); c.globalAlpha = 0.35; c.strokeStyle = A; c.lineWidth = Math.max(1, s * 0.03);
  for (const [x, y] of cells) {
    const has = (dx, dy) => cells.some((q) => q[0] === x + dx && q[1] === y + dy), i = 0.16 * s;
    c.beginPath();
    if (!has(0, -1)) { c.moveTo(x * s + (has(-1, 0) ? 0 : i), y * s + i); c.lineTo((x + 1) * s - (has(1, 0) ? 0 : i), y * s + i); }
    if (!has(0, 1)) { c.moveTo(x * s + (has(-1, 0) ? 0 : i), (y + 1) * s - i); c.lineTo((x + 1) * s - (has(1, 0) ? 0 : i), (y + 1) * s - i); }
    if (!has(-1, 0)) { c.moveTo(x * s + i, y * s + (has(0, -1) ? 0 : i)); c.lineTo(x * s + i, (y + 1) * s - (has(0, 1) ? 0 : i)); }
    if (!has(1, 0)) { c.moveTo((x + 1) * s - i, y * s + (has(0, -1) ? 0 : i)); c.lineTo((x + 1) * s - i, (y + 1) * s - (has(0, 1) ? 0 : i)); }
    c.stroke();
  }
  c.restore();
  // Tokmak: parlak metal altın (gradyan + ince kontur + parlama), plakaya hafif gölge düşürür
  const tone = (hex, t) => { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = (v) => Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t));
    return `rgb(${f(r)},${f(g)},${f(b)})`; };
  const sekil = (p) => {
    p.beginPath();
    rrp(p, 0.66 * s, 0.26 * s, 1.68 * s, 0.48 * s, 0.16 * s);
    rrp(p, 0.5 * s, 0.2 * s, 0.26 * s, 0.6 * s, 0.1 * s);
    rrp(p, 2.24 * s, 0.2 * s, 0.26 * s, 0.6 * s, 0.1 * s);
    rrp(p, 1.34 * s, 0.7 * s, 0.32 * s, 0.12 * s, 0.04 * s);
    p.moveTo(1.39 * s, 0.8 * s); p.lineTo(1.61 * s, 0.8 * s); p.lineTo(1.58 * s, 2.42 * s); p.lineTo(1.42 * s, 2.42 * s); p.closePath();
    p.moveTo(1.67 * s, 2.55 * s); p.ellipse(1.5 * s, 2.55 * s, 0.17 * s, 0.15 * s, 0, 0, Math.PI * 2);
  };
  // gölge
  c.save(); c.translate(0.04 * s, 0.06 * s); sekil(c); c.fillStyle = 'rgba(0,0,0,.38)'; c.fill(); c.restore();
  // gövde: dikey metal gradyan
  const g = c.createLinearGradient(0, 0.2 * s, 0, 0.8 * s);
  g.addColorStop(0, tone(A, 0.55)); g.addColorStop(0.45, tone(A, 0.12)); g.addColorStop(1, tone(A, -0.35));
  sekil(c); c.fillStyle = g; c.fill();
  const gh = c.createLinearGradient(1.36 * s, 0, 1.64 * s, 0);
  gh.addColorStop(0, tone(A, -0.3)); gh.addColorStop(0.4, tone(A, 0.5)); gh.addColorStop(1, tone(A, -0.35));
  c.save(); c.beginPath(); c.rect(1.3 * s, 0.82 * s, 0.4 * s, 1.9 * s); c.clip(); sekil(c); c.fillStyle = gh; c.fill(); c.restore();
  c.lineWidth = Math.max(1, s * 0.035); c.strokeStyle = tone(A, -0.62); sekil(c); c.stroke();
  // bilezikler ve parlama
  c.fillStyle = tone(A, -0.55); c.fillRect(0.86 * s, 0.27 * s, 0.05 * s, 0.46 * s); c.fillRect(2.09 * s, 0.27 * s, 0.05 * s, 0.46 * s); c.fillRect(1.41 * s, 2.08 * s, 0.18 * s, 0.05 * s);
  c.fillStyle = 'rgba(255,255,240,.75)'; rr(c, 0.95 * s, 0.32 * s, 1.1 * s, 0.06 * s, 0.03 * s); c.fill();
  c.fillStyle = 'rgba(255,255,240,.55)'; c.beginPath(); c.ellipse(1.45 * s, 2.5 * s, 0.06 * s, 0.04 * s, 0, 0, Math.PI * 2); c.fill();
}
// rr'nin yol ekleyen hâli (beginPath yapmaz; birden çok şekil tek yolda birleşir)
function rrp(c, x, y, w, h, r) {
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function dSutun(c, s, P) {
  const lw = Math.max(1, s * 0.04);
  c.fillStyle = P.main; c.strokeStyle = P.dark; c.lineWidth = lw;
  // gövde
  c.fillRect(0.1 * s, 0.3 * s, 0.8 * s, 4.4 * s);
  c.strokeRect(0.1 * s, 0.3 * s, 0.8 * s, 4.4 * s);
  for (const fx of [0.3, 0.5, 0.7]) { c.beginPath(); c.moveTo(fx * s, 0.4 * s); c.lineTo(fx * s, 4.6 * s); c.stroke(); }
  // başlık
  c.fillRect(0.03 * s, 0.03 * s, 0.94 * s, 0.14 * s); c.strokeRect(0.03 * s, 0.03 * s, 0.94 * s, 0.14 * s);
  rr(c, 0.06 * s, 0.16 * s, 0.88 * s, 0.16 * s, 0.05 * s); fillStroke(c, P.main, P.dark, lw);
  // kaide
  c.fillRect(0.06 * s, 4.68 * s, 0.88 * s, 0.14 * s); c.strokeRect(0.06 * s, 4.68 * s, 0.88 * s, 0.14 * s);
  c.fillRect(0.03 * s, 4.82 * s, 0.94 * s, 0.15 * s); c.strokeRect(0.03 * s, 4.82 * s, 0.94 * s, 0.15 * s);
}
// Kanun: 2x2 Roma yasa levhasi (On Iki Levha), her zaman dik cizilir
function dKanun(c, s, P) {
  const cells = BASE.kanun, gold = P === GOLDEN;
  const A = gold ? '#FFF1B8' : P.acc, AD = gold ? P.dark : P.accD, D = P.dark;
  unionPlate(c, s, cells, P);
  const lw = Math.max(1, s * 0.035);
  // kemerli ic levha
  const x0 = 0.2 * s, x1 = 1.8 * s, y0 = 0.2 * s, y1 = 1.8 * s, r = 0.5 * s;
  c.beginPath();
  c.moveTo(x0, y1); c.lineTo(x0, y0 + r); c.quadraticCurveTo(x0, y0, x0 + r, y0);
  c.lineTo(x1 - r, y0); c.quadraticCurveTo(x1, y0, x1, y0 + r); c.lineTo(x1, y1); c.closePath();
  c.fillStyle = 'rgba(255,248,225,0.30)'; c.fill();
  c.strokeStyle = D; c.lineWidth = lw; c.stroke();
  c.save(); c.clip(); c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(x0, y0, 1.6 * s, 0.05 * s); c.restore();
  // oyma LEX: acik alt kenar + koyu ic. v148: düstur (DVRA LEX / SED LEX) kalktı: telefonda 5–6 px'e düşüp okunmuyor, bulanık doku gibi duruyordu.
  // Yerine büyük LEX + altında iki ince oyma çizgi ("yazılı levha" izlenimi).
  const cx = s; let fs = Math.round(s * 0.66);
  c.font = 'bold ' + fs + 'px Georgia, "Times New Roman", serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const lw0 = c.measureText('LEX').width; if (lw0 > s * 1.34) { fs = Math.floor(fs * s * 1.34 / lw0); c.font = 'bold ' + fs + 'px Georgia, "Times New Roman", serif'; }
  const ly = 1.0 * s;
  c.fillStyle = 'rgba(255,250,232,0.85)'; c.fillText('LEX', cx, ly + Math.max(1, s * 0.04));
  c.fillStyle = D; c.fillText('LEX', cx, ly);
  c.lineCap = 'round';
  for (const [yy, a, b] of [[1.43, 0.55, 1.45], [1.6, 0.7, 1.3]]) {
    c.strokeStyle = 'rgba(255,250,232,0.7)'; c.lineWidth = Math.max(1, s * 0.05);
    c.beginPath(); c.moveTo(a * s, yy * s + s * 0.03); c.lineTo(b * s, yy * s + s * 0.03); c.stroke();
    c.strokeStyle = D; c.lineWidth = Math.max(1, s * 0.045);
    c.beginPath(); c.moveTo(a * s, yy * s); c.lineTo(b * s, yy * s); c.stroke();
  }
  c.lineCap = 'butt';
  // bronz perçinler
  for (const [px, py] of [[0.2, 0.2], [1.8, 0.2], [0.2, 1.8], [1.8, 1.8]]) {
    c.beginPath(); c.arc(px * s, py * s, s * 0.085, 0, Math.PI * 2); c.fillStyle = A; c.fill();
    c.strokeStyle = AD; c.lineWidth = Math.max(1, s * 0.03); c.stroke();
    c.beginPath(); c.arc(px * s - s * 0.025, py * s - s * 0.025, s * 0.025, 0, Math.PI * 2); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fill();
  }
}
function canlandir(hex) {
  let r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, sa = 0; const l = (mx + mn) / 2;
  if (mx !== mn) { const d = mx - mn; sa = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
  const s2 = Math.min(1, sa * 1.15 + 0.03), l2 = Math.min(0.92, l * 1.04);
  const f = (n) => { const k = (n + h * 12) % 12, a = s2 * Math.min(l2, 1 - l2); return Math.round(255 * (l2 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); };
  return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
function unionPlate(c, s, cells, P) {
  const has = (x, y) => cells.some((q) => q[0] === x && q[1] === y);
  const lw = Math.max(1.5, s * 0.07), i = 0.04 * s;
  c.fillStyle = canlandir(P.main);
  for (const [x, y] of cells) {
    const x0 = x * s + (has(x - 1, y) ? 0 : i), x1 = (x + 1) * s - (has(x + 1, y) ? 0 : i);
    const y0 = y * s + (has(x, y - 1) ? 0 : i), y1 = (y + 1) * s - (has(x, y + 1) ? 0 : i);
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  {   // üstten ışık, alttan gölge: cilalı levha hissi
    const e = lw * 1.6;
    for (const [x, y] of cells) {
      const L = x * s + i, R = (x + 1) * s - i, T = y * s + i, B = (y + 1) * s - i;
      if (!has(x, y - 1)) { c.fillStyle = 'rgba(255,255,255,0.22)'; c.fillRect(L, T, R - L, e); }
      if (!has(x - 1, y)) { c.fillStyle = 'rgba(255,255,255,0.10)'; c.fillRect(L, T, e, B - T); }
      if (!has(x, y + 1)) { c.fillStyle = 'rgba(0,0,0,0.26)'; c.fillRect(L, B - e, R - L, e); }
      if (!has(x + 1, y)) { c.fillStyle = 'rgba(0,0,0,0.16)'; c.fillRect(R - e, T, e, B - T); }
    }
  }
  c.strokeStyle = P.dark; c.lineWidth = lw; c.lineCap = 'square';
  for (const [x, y] of cells) {
    const L = x * s + i, R = (x + 1) * s - i, T = y * s + i, B = (y + 1) * s - i;
    c.beginPath();
    if (!has(x, y - 1)) { c.moveTo(L, T); c.lineTo(R, T); }
    if (!has(x, y + 1)) { c.moveTo(L, B); c.lineTo(R, B); }
    if (!has(x - 1, y)) { c.moveTo(L, T); c.lineTo(L, B); }
    if (!has(x + 1, y)) { c.moveTo(R, T); c.lineTo(R, B); }
    c.stroke();
  }
  c.lineCap = 'butt';
}
function nb(cells, x, y) { return cells.filter((q) => Math.abs(q[0] - x) + Math.abs(q[1] - y) === 1); }
// Döndürülmüş hücrelerden dik (yerçekimine göre) çizim
function dParagraf(c, s, P, cells) {
  unionPlate(c, s, cells, P);
  // § işareti şeklin ağırlık merkezindeki iki hücreye (dikey ya da yatay ikili) sığdırılır; asla taşmaz
  const cx = cells.reduce((t, q) => t + q[0] + 0.5, 0) / cells.length, cy = cells.reduce((t, q) => t + q[1] + 0.5, 0) / cells.length;
  // § uzun bir işaret: ağırlık merkezine en yakın DİKEY ikiliye yerleşir (yoksa merkezdeki ikiliye)
  const dikey = cells.filter(([x, y]) => cells.some((q) => q[0] === x && q[1] === y + 1)).map(([x, y]) => [[x, y], [x, y + 1]]);
  dikey.sort((a, b) => Math.hypot(a[0][0] + 0.5 - cx, a[0][1] + 1 - cy) - Math.hypot(b[0][0] + 0.5 - cx, b[0][1] + 1 - cy));
  const kut = dikey.length ? dikey[0] : cells.filter(([x, y]) => cx >= x - 1e-6 && cx <= x + 1 + 1e-6 && cy >= y - 1e-6 && cy <= y + 1 + 1e-6);
  const x0 = Math.min(...kut.map((q) => q[0])), y0 = Math.min(...kut.map((q) => q[1]));
  const bw = (Math.max(...kut.map((q) => q[0])) + 1 - x0) * s, bh = (Math.max(...kut.map((q) => q[1])) + 1 - y0) * s;
  const pay = 0.2 * s;   // plaka kenarı + nefes payı
  let fs = s * 1.6;
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.font = 'bold ' + fs + 'px Georgia, serif';
  let m = c.measureText('§'), gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const k = Math.min(1, (bw - 2 * pay) / gw, (bh - 2 * pay) / gh);
  fs *= k; c.font = 'bold ' + fs + 'px Georgia, serif';
  m = c.measureText('§'); gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
  const tx = x0 * s + bw / 2 - gw / 2 + m.actualBoundingBoxLeft, ty = y0 * s + bh / 2 - gh / 2 + m.actualBoundingBoxAscent;
  c.fillStyle = P.acc; c.fillText('§', tx, ty);
}
function dTerazi(c, s, P, cells) {
  // Iustitia terazisi: sade gumus levha, ince kiris, altin mafsal ve kefe kenarlari
  unionPlate(c, s, cells, P);
  const gold = P === GOLDEN;
  const ctr = (q) => [(q[0] + 0.5) * s, (q[1] + 0.5) * s];
  const arms = cells.filter(([x, y]) => nb(cells, x, y).length === 1);
  const bar = cells.filter((q) => !arms.includes(q));
  const mid = bar.find(([x, y]) => !arms.some((a) => Math.abs(a[0] - x) + Math.abs(a[1] - y) === 1));
  const ends = bar.filter((q) => q !== mid);
  const endOf = (a) => ends.find((q) => Math.abs(q[0] - a[0]) + Math.abs(q[1] - a[1]) === 1);
  const E = gold ? '#FFF1B8' : '#39414F';          // kiris, zincir, kefe govdesi
  const G = gold ? '#7A5E10' : '#D9A93A';          // altin: mafsal ve kefe kenari
  const GD = gold ? '#4A3A08' : '#7A5810';
  const [mx, my] = ctr(mid);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const [e0x, e0y] = ctr(ends[0]), [e1x, e1y] = ctr(ends[1]);
  // kiris: ortada kalin, uclara incelen
  c.fillStyle = E;
  { const dx = e1x - e0x, dy = e1y - e0y, L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, w0 = s * 0.085, w1 = s * 0.035;
    c.beginPath();
    c.moveTo(e0x + nx * w1, e0y + ny * w1); c.lineTo(mx + nx * w0, my + ny * w0); c.lineTo(e1x + nx * w1, e1y + ny * w1);
    c.lineTo(e1x - nx * w1, e1y - ny * w1); c.lineTo(mx - nx * w0, my - ny * w0); c.lineTo(e0x - nx * w1, e0y - ny * w1); c.closePath(); c.fill(); }
  for (const [ex, ey] of [[e0x, e0y], [e1x, e1y]]) { c.beginPath(); c.arc(ex, ey, s * 0.07, 0, Math.PI * 2); c.fill(); }
  // zincirler ve kefeler (her zaman asagi sarkar)
  for (const a of arms) {
    const [bx, by] = ctr(endOf(a));
    const hx = (a[0] + 0.5) * s, hy = (a[1] + 0.1) * s, ry = (a[1] + 0.6) * s, w = 0.36 * s;
    c.strokeStyle = E; c.lineWidth = Math.max(1, s * 0.05);
    if (Math.abs(bx - hx) > 1 || Math.abs(by - hy) > 0.2 * s) { c.beginPath(); c.moveTo(bx, by); c.lineTo(hx, hy); c.stroke(); }
    c.lineWidth = Math.max(1, s * 0.03);
    c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - w, ry); c.moveTo(hx, hy); c.lineTo(hx + w, ry); c.stroke();
    // sig kase
    c.beginPath(); c.moveTo(hx - w - 0.04 * s, ry); c.quadraticCurveTo(hx, ry + 0.5 * s, hx + w + 0.04 * s, ry); c.closePath();
    c.fillStyle = E; c.fill();
    c.strokeStyle = G; c.lineWidth = Math.max(1.2, s * 0.06);
    c.beginPath(); c.moveTo(hx - w - 0.04 * s, ry); c.lineTo(hx + w + 0.04 * s, ry); c.stroke();
  }
  // mafsal: altin yuvarlak, ustunde kucuk topuz
  c.beginPath(); c.moveTo(mx - s * 0.07, my - s * 0.16); c.lineTo(mx, my - s * 0.34); c.lineTo(mx + s * 0.07, my - s * 0.16); c.closePath();
  c.fillStyle = G; c.fill();
  c.beginPath(); c.arc(mx, my, s * 0.17, 0, Math.PI * 2); c.fillStyle = G; c.fill();
  c.strokeStyle = GD; c.lineWidth = Math.max(1, s * 0.04); c.stroke();
  c.beginPath(); c.arc(mx, my, s * 0.06, 0, Math.PI * 2); c.fillStyle = GD; c.fill();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
function dKilic(c, s, P) {
  // Levha: hücreleri tam dolduran plaka + üstüne işlenmiş kılıç (ucu aşağıda)
  const cells = BASE.kilic;
  unionPlate(c, s, cells, P);
  const E = P.acc, G = P.hilt || P.dark, D = P.dark;
  const cx = 1.5 * s;
  c.lineJoin = 'round'; c.lineCap = 'round';
  // iç çerçeve
  c.save(); c.globalAlpha = 0.35; c.strokeStyle = E; c.lineWidth = Math.max(1, s * 0.03);
  for (const [x, y] of cells) {
    const has = (dx, dy) => cells.some((q) => q[0] === x + dx && q[1] === y + dy), i = 0.16 * s;
    c.beginPath();
    if (!has(0, -1)) { c.moveTo(x * s + (has(-1, 0) ? 0 : i), y * s + i); c.lineTo((x + 1) * s - (has(1, 0) ? 0 : i), y * s + i); }
    if (!has(0, 1)) { c.moveTo(x * s + (has(-1, 0) ? 0 : i), (y + 1) * s - i); c.lineTo((x + 1) * s - (has(1, 0) ? 0 : i), (y + 1) * s - i); }
    if (!has(-1, 0)) { c.moveTo(x * s + i, y * s + (has(0, -1) ? 0 : i)); c.lineTo(x * s + i, (y + 1) * s - (has(0, 1) ? 0 : i)); }
    if (!has(1, 0)) { c.moveTo((x + 1) * s - i, y * s + (has(0, -1) ? 0 : i)); c.lineTo((x + 1) * s - i, (y + 1) * s - (has(0, 1) ? 0 : i)); }
    c.stroke();
  }
  c.restore();
  // namlu: balçaktan uca kadar, ortasında oluk
  c.beginPath();
  c.moveTo(cx - 0.2 * s, 1.62 * s); c.lineTo(cx + 0.2 * s, 1.62 * s);
  c.lineTo(cx + 0.2 * s, 3.3 * s); c.lineTo(cx, 3.8 * s); c.lineTo(cx - 0.2 * s, 3.3 * s); c.closePath();
  c.fillStyle = E; c.fill();
  c.strokeStyle = D; c.lineWidth = Math.max(1, s * 0.04); c.stroke();
  c.beginPath(); c.moveTo(cx, 1.7 * s); c.lineTo(cx, 3.4 * s); c.stroke();
  // balçak: üç hücre boyunca
  rr(c, 0.62 * s, 1.37 * s, 1.76 * s, 0.26 * s, 0.13 * s); c.fillStyle = G; c.fill();
  for (const ex of [0.66, 2.34]) { c.beginPath(); c.arc(ex * s, 1.5 * s, 0.17 * s, 0, Math.PI * 2); c.fill(); }
  c.beginPath(); c.arc(cx, 1.5 * s, 0.12 * s, 0, Math.PI * 2); c.fillStyle = C.bordo; c.fill();
  // kabza ve topuz
  rr(c, cx - 0.12 * s, 0.42 * s, 0.24 * s, 0.94 * s, 0.06 * s); c.fillStyle = D; c.fill();
  c.strokeStyle = G; c.lineWidth = Math.max(1, s * 0.04);
  for (const yy of [0.62, 0.84, 1.06]) { c.beginPath(); c.moveTo(cx - 0.12 * s, yy * s); c.lineTo(cx + 0.12 * s, yy * s + 0.06 * s); c.stroke(); }
  c.beginPath(); c.arc(cx, 0.32 * s, 0.15 * s, 0, Math.PI * 2); c.fillStyle = G; c.fill();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
function dKalem(c, s, P) {
  // Levha: 1x3 porfir plaka + ustune islenmis tuy kalem (krem tuy, koyu kalem govdesi, altin uc; ucu asagida)
  const cells = BASE.kalem, gold = P === GOLDEN;
  const V = gold ? '#FFF1B8' : P.acc, VD = gold ? '#8C6F12' : '#B9A98A', K = gold ? '#5E4A0C' : '#2A1630', R = P.ring || P.acc;
  unionPlate(c, s, cells, P);
  const cx = 0.5 * s, lw = Math.max(1, s * 0.03);
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.save(); c.globalAlpha = 0.3; c.strokeStyle = V; c.lineWidth = lw;
  c.strokeRect(0.14 * s, 0.14 * s, 0.72 * s, 2.72 * s); c.restore();
  // tuy: sivri uclu yaprak biçimli, hafif egri
  const top = 0.2 * s, bot = 2.12 * s, hw = 0.3 * s;
  c.beginPath();
  c.moveTo(cx + 0.05 * s, top);
  c.bezierCurveTo(cx + hw * 1.5, top + 0.35 * s, cx + hw * 1.1, bot - 0.5 * s, cx, bot);
  c.bezierCurveTo(cx - hw * 1.0, bot - 0.5 * s, cx - hw * 1.4, top + 0.45 * s, cx + 0.05 * s, top);
  c.closePath(); c.fillStyle = V; c.fill(); c.strokeStyle = VD; c.lineWidth = lw; c.stroke();
  // yelpaze bicimli tuy kilcallari
  c.save(); c.clip();
  c.strokeStyle = VD; c.lineWidth = Math.max(1, s * 0.022); c.globalAlpha = 0.9;
  for (let t = 0.12; t < 0.98; t += 0.1) {
    const yy = top + t * (bot - top), len = hw * 1.7 * Math.sin(Math.PI * Math.min(1, t * 1.05)) + 0.1 * s;
    c.beginPath(); c.moveTo(cx, yy + 0.08 * s); c.lineTo(cx - len, yy - 0.16 * s);
    c.moveTo(cx, yy + 0.08 * s); c.lineTo(cx + len, yy - 0.16 * s); c.stroke();
  }
  c.restore();
  // govde ustundeki yarik (tuyun iki yarisi arasinda kopuk)
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(cx - 0.12 * s, 0.75 * s, 0.035 * s, 0.35 * s, 0.1, 0, Math.PI * 2); c.fill();
  // govde (rakis): tuyun icinden uca dogru
  c.strokeStyle = K; c.lineWidth = Math.max(1.4, s * 0.06);
  c.beginPath(); c.moveTo(cx + 0.05 * s, top - 0.02 * s); c.quadraticCurveTo(cx + 0.02 * s, 1.2 * s, cx, 2.34 * s); c.stroke();
  // koyu kalem govdesi
  c.lineWidth = Math.max(2, s * 0.11);
  c.beginPath(); c.moveTo(cx, bot - 0.06 * s); c.lineTo(cx, 2.34 * s); c.stroke();
  // altin uc
  c.beginPath();
  c.moveTo(cx - 0.11 * s, 2.3 * s); c.lineTo(cx + 0.11 * s, 2.3 * s);
  c.bezierCurveTo(cx + 0.15 * s, 2.5 * s, cx + 0.06 * s, 2.7 * s, cx, 2.88 * s);
  c.bezierCurveTo(cx - 0.06 * s, 2.7 * s, cx - 0.15 * s, 2.5 * s, cx - 0.11 * s, 2.3 * s); c.closePath();
  c.fillStyle = R; c.fill(); c.strokeStyle = K; c.lineWidth = lw; c.stroke();
  c.beginPath(); c.moveTo(cx, 2.5 * s); c.lineTo(cx, 2.84 * s); c.stroke();
  c.beginPath(); c.arc(cx, 2.46 * s, 0.03 * s, 0, Math.PI * 2); c.fillStyle = K; c.fill();
  c.lineCap = 'butt'; c.lineJoin = 'miter';
}
const UPRIGHT = new Set(['paragraf', 'kanun']);
const DRAW = { tokmak: dTokmak, terazi: dTerazi, sutun: dSutun, kanun: dKanun, paragraf: dParagraf, kilic: dKilic, kalem: dKalem };

function mk(w, h) {
  const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w)); cv.height = Math.max(1, Math.round(h));
  return cv;
}
function rotateCanvas(src) {
  const cv = mk(src.height, src.width), c = cv.getContext('2d');
  c.translate(src.height, 0); c.rotate(Math.PI / 2); c.drawImage(src, 0, 0);
  return cv;
}
// Kenar bandı: sprite alfa'sının iç kenarında t px kalınlıkta koyu (ve isteğe bağlı açık) çizgi; her zeminde silüet seçilir
function rimBand(src, t, col) {
  const w = src.width, h = src.height, pad = Math.ceil(t) + 1, W = w + 2 * pad, H = h + 2 * pad;
  const inv = mk(W, H), ic = inv.getContext('2d');     // ters alfa (sprite dışı = dolu)
  ic.fillStyle = '#000'; ic.fillRect(0, 0, W, H); ic.globalCompositeOperation = 'destination-out'; ic.drawImage(src, pad, pad);
  const band = mk(w, h), bc = band.getContext('2d');   // ters alfayı t kadar genişlet, sprite ile kes -> iç kenar bandı
  const N = 12; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; bc.drawImage(inv, Math.cos(a) * t - pad, Math.sin(a) * t - pad); }
  bc.globalCompositeOperation = 'destination-in'; bc.drawImage(src, 0, 0);
  bc.globalCompositeOperation = 'source-in'; bc.fillStyle = col; bc.fillRect(0, 0, w, h);
  return band;
}
function finish(cv, s, light) {
  const c = cv.getContext('2d'), t = Math.max(1, s * 0.05);
  if (light) { c.drawImage(rimBand(cv, t * 2, 'rgba(255,240,200,0.55)'), 0, 0); }
  c.drawImage(rimBand(cv, t, 'rgba(6,8,22,0.8)'), 0, 0);
  return cv;
}
const LIGHTRIM = new Set(['tokmak', 'kalem', 'paragraf', 'kilic']);   // koyu/orta tonlu parçalara ince açık iç kenar
const cache = new Map();
// type/rot/golden için s piksel hücre boyutunda tüm parça görüntüsü
export function getSprite(type, rot, golden, s) {
  const key = type + '|' + (rot & 3) + '|' + (golden ? 1 : 0) + '|' + s;
  let cv = cache.get(key);
  if (cv) return cv;
  if (UPRIGHT.has(type)) {
    const sz = sizeOf(type, rot);
    cv = mk(sz.w * s, sz.h * s);
    DRAW[type](cv.getContext('2d'), s, golden ? GOLDEN : PAL[type], cellsOf(type, rot)); finish(cv, s, golden || LIGHTRIM.has(type));
  } else if ((rot & 3) === 0) {
    const sz = sizeOf(type, 0);
    cv = mk(sz.w * s, sz.h * s);
    DRAW[type](cv.getContext('2d'), s, golden ? GOLDEN : PAL[type], cellsOf(type, 0)); finish(cv, s, golden || LIGHTRIM.has(type));
  } else {
    cv = rotateCanvas(getSprite(type, (rot & 3) - 1, golden, s));
  }
  cache.set(key, cv);
  return cv;
}
export function clearSpriteCache() { cache.clear(); mcache.clear(); acache.clear(); }

// ---------- Mermer kabartma (kilitli parçalar) ----------
export const MERMER = typeof location === 'undefined' || !/[?&]mermer=0/.test(location.search);
const MRAMP = VIP ? VIP.ramp : [[0x84, 0x86, 0x84], [0xC4, 0xC8, 0xC6], [0xE6, 0xE9, 0xE8]];   // serin, hafif soguk mermer: aktif (sicak bronz) parcadan ayrisir
function mramp(t, o, i) {
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const k = t < 0.5 ? 0 : 1, f = t < 0.5 ? t * 2 : (t - 0.5) * 2, A = MRAMP[k], B = MRAMP[k + 1];
  return A[i] + (B[i] - A[i]) * f;
}
function seeded(n) { let a = (n | 0) + 0x9E3779B9; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hashStr(s) { let h = 7; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
// damar rengi temadan (VIP.damar): koyu/açık 'r,g,b' + saydamlık çarpanı
const DK = VIP && VIP.damar ? VIP.damar.koyu : '120,112,98', DA = VIP && VIP.damar ? VIP.damar.acik : '255,255,250', DM = VIP && VIP.damar ? VIP.damar.k : 1;
// v180 Petra: kumtaşı tabakaları. Taşın boyunca hafif eğik, dalgalı bantlar (Petra kayasındaki gibi); sırayla tema renkleri, düşük saydamlık
const BANT = VIP && VIP.bant;
function bantlar(cv, seed, s) {
  const c = cv.getContext('2d'), R = seeded(seed * 5 + 11), w = cv.width, h = cv.height, RK = BANT.renkler;
  const egim = (R() - 0.5) * 0.5, f1 = (1.2 + R() * 1.4) / s, f2 = (2.8 + R() * 2) / s, p1 = R() * 6.3, p2 = R() * 6.3;
  const kenar = (x, y0) => y0 + egim * x + Math.sin(x * f1 + p1 + y0 * 0.7 / s) * s * 0.09 + Math.sin(x * f2 + p2) * s * 0.035;
  let y = -s * (0.2 + R() * 0.4), i = (R() * RK.length) | 0;
  const st = Math.max(2, s * 0.08);
  while (y < h + s * 0.6) {
    const th = s * (0.1 + R() * 0.26), col = RK[i % RK.length], al = (col === RK[RK.length - 1] ? 0.22 : 0.10 + R() * 0.12) * BANT.k;
    c.beginPath(); c.moveTo(-2, kenar(-2, y));
    for (let x = 0; x <= w + st; x += st) c.lineTo(x, kenar(x, y));
    for (let x = w + st; x >= -2; x -= st) c.lineTo(x, kenar(x, y + th));
    c.closePath(); c.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')'; c.fill();
    y += th + s * (0.03 + R() * 0.12); i += 1 + ((R() * 2) | 0);
  }
}
// Segovia: granit benekleri. Koyu biyotit öbekleri, beyaz feldispat lekeleri, seyrek parlak mika noktaları (sabit tohum)
const BENEK = VIP && VIP.benek;
function benekler(cv, seed, s) {
  const c = cv.getContext('2d'), R = seeded(seed * 3 + 7), w = cv.width, h = cv.height, B = BENEK, n = Math.round((w * h) / (s * s) * 90 * B.k);
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, v = R(), r = Math.max(0.5, s * (0.005 + R() * 0.011));
    if (v < 0.5) { c.fillStyle = 'rgba(' + B.koyu + ',' + (0.18 + R() * 0.22).toFixed(3) + ')'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
    else if (v < 0.88) { c.fillStyle = 'rgba(' + B.acik + ',' + (0.14 + R() * 0.2).toFixed(3) + ')'; c.beginPath(); c.ellipse(x, y, r * 1.5, r, R() * 3.1, 0, Math.PI * 2); c.fill(); }
    else { c.fillStyle = 'rgba(' + B.mika + ',0.7)'; c.fillRect(x, y, 1, 1); }
  }
}
function veins(cv, seed, s) {
  if (BENEK) return benekler(cv, seed, s);
  if (BANT) return bantlar(cv, seed, s);
  const c = cv.getContext('2d'), R = seeded(seed), w = cv.width, h = cv.height;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const n = 2 + Math.round((w * h) / (s * s * 5));
  for (let i = 0; i < n; i++) {
    let x = R() * w, y = R() * h, a = R() * Math.PI * 2;
    const len = s * (0.8 + R() * 1.6), step = s * 0.18;
    c.beginPath(); c.moveTo(x, y);
    for (let d = 0; d < len; d += step) { a += (R() - 0.5) * 1.1; x += Math.cos(a) * step; y += Math.sin(a) * step; c.lineTo(x, y); }
    c.strokeStyle = 'rgba(' + DK + ',' + ((0.10 + R() * 0.10) * DM).toFixed(3) + ')'; c.lineWidth = Math.max(0.6, s * (0.015 + R() * 0.02)); c.stroke();
    if (R() < 0.5) { c.strokeStyle = 'rgba(' + DA + ',0.22)'; c.lineWidth = Math.max(0.6, s * 0.02); c.translate(s * 0.02, s * 0.02); c.stroke(); c.setTransform(1, 0, 0, 1, 0, 0); }
  }
}
// v169 Atlantis: yosun lekeleri, taşın alt kenarına yakın yerlerde (altı boşluk olan pikseller) küçük yeşil öbekler; dolu(px,py) taş içi mi
const YOSUN = VIP && VIP.yosun;
function yosun(cv, seed, s, dolu) {
  const c = cv.getContext('2d'), R = seeded(seed * 7 + 3), w = cv.width, h = cv.height, YR = YOSUN.renk, YA = YOSUN.acik;
  const dene = Math.round((w * h) / (s * s) * 14);
  for (let i = 0; i < dene; i++) {
    const x = R() * w, y = R() * h, px = x | 0, py = y | 0;
    if (!dolu(px, py) || dolu(px, (py + s * 0.22) | 0)) continue;   // yalnız alt kenar şeridi
    const n = 3 + ((R() * 5) | 0);
    for (let j = 0; j < n; j++) {
      const r = s * (0.025 + R() * 0.045), ox = (R() - 0.5) * s * 0.22, oy = (R() - 0.3) * s * 0.1;
      c.fillStyle = 'rgba(' + YR + ',' + ((0.28 + R() * 0.3) * YOSUN.k).toFixed(3) + ')'; c.beginPath(); c.arc(x + ox, y + oy, r, 0, Math.PI * 2); c.fill();
      if (R() < 0.4) { c.fillStyle = 'rgba(' + YA + ',0.35)'; c.beginPath(); c.arc(x + ox - r * 0.3, y + oy - r * 0.3, r * 0.4, 0, Math.PI * 2); c.fill(); }
    }
  }
}
// Renkli sprite'tan bir kez türetilen mermer kabartma: sembol oyulmuş, dış kenar net gri çizgi + iç pah
function buildMarble(src, seed, s, type) {
  // v198: pikseller işlemci tarafındaki tuvalde okunur/yazılır (willReadFrequently: ekran kartından geri okuma yok; J8'de 'ısıtma' 667 ms),
  // sonuç normal tuvale kopyalanır (çizimi hızlı kalsın)
  const w = src.width, h = src.height, out = mk(w, h), x = out.getContext('2d');
  const cpu = mk(w, h), xc = cpu.getContext('2d', { willReadFrequently: true });
  xc.drawImage(src, 0, 0);
  const img = xc.getImageData(0, 0, w, h), a = img.data, N = w * h;
  const t = Math.max(1, s * 0.055), R = Math.ceil(t * 2) + 2;
  const op = (px, py) => px >= 0 && py >= 0 && px < w && py < h && a[(py * w + px) * 4 + 3] > 127;
  const dist = new Float32Array(N), lum = new Float32Array(N);
  const hist = new Uint32Array(256); let cnt = 0;
  // v198: saydam piksel sayısının toplam alan tablosu: penceresinde saydam piksel olmayan (kenardan uzak) pikselde tarama atlanır, sonuç aynı (d = R + 1)
  // komşular uzaklığa göre sıralı (dx, dy, uzaklık); eşit uzaklıkta hangisi önce gelirse gelsin d aynı
  const OFS = []; { const L0 = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const q = Math.sqrt(dx * dx + dy * dy); if (q < R + 1) L0.push([dx, dy, q]); } L0.sort((p, q) => p[2] - q[2]); for (const e of L0) OFS.push(e[0], e[1], e[2]); }
  const W1 = w + 1, sat = new Int32Array(W1 * (h + 1));
  for (let py = 0; py < h; py++) { let row = 0; for (let px = 0; px < w; px++) { row += a[(py * w + px) * 4 + 3] > 127 ? 0 : 1; sat[(py + 1) * W1 + px + 1] = sat[py * W1 + px + 1] + row; } }
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const i = py * w + px; if (a[i * 4 + 3] < 8) continue;
    let d = R + 1;
    const ic = px - R >= 0 && py - R >= 0 && px + R < w && py + R < h;
    if (ic && sat[(py + R + 1) * W1 + px + R + 1] - sat[(py - R) * W1 + px + R + 1] - sat[(py + R + 1) * W1 + px - R] + sat[(py - R) * W1 + px - R] === 0) d = R + 1;
    else for (let k = 0; k < OFS.length; k += 3) { if (!op(px + OFS[k], py + OFS[k + 1])) { d = OFS[k + 2]; break; } }   // yakından uzağa: ilk saydam = en kısa
    dist[i] = d;
    const L = 0.3 * a[i * 4] + 0.59 * a[i * 4 + 1] + 0.11 * a[i * 4 + 2]; lum[i] = L;
    if (d > t * 2 + 1) { hist[L | 0]++; cnt++; }
  }
  let base = 128, acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= cnt / 2) { base = v; break; } }
  // oyma derinliği (0..1): taban tondan sapma (koyu ya da açık), hafif yumuşatılır
  const raw = new Float32Array(N), carve = new Float32Array(N);
  // v145: kalemde tüy parçanın neredeyse tamamını kaplıyor: oyma sığ tutulur (eskiden gövde diğer taşlardan koyu, tüy gri leke gibiydi)
  const derin = type === 'kalem' ? 0.62 : 1;
  // v146: VIP çinide (kobalt semboller ince çizgi) kalemin tüyü dolu gri-mavi leke gibi kalıyordu: tüy kenar çizgisi olarak oyulur (§ / kılıç gibi), içi çok hafif
  const cizgi = !!(VIP && VIP.oyma && VIP.oyma.kalemCizgi) && type === 'kalem';
  // v147: çinide LEX yazısı kalın ve dağınık çıkıyordu (koyu kobalt uç + kabartma gölgesi harfleri şişiriyordu): yazıda oyma ve kabartma hafif
  const lexH = !!(VIP && VIP.oyma && VIP.oyma.lexHafif) && type === 'kanun', KO = lexH ? 0.5 : 0.66, KE = lexH ? 0.25 : 0.75;
  const OY = (VIP && VIP.oyma) || {}, ALTIN = OY.altin !== false, KI = OY.kenarIsik || [0xF6, 0xF8, 0xF6];   // tema oyma ayarları
  const L = (x, y) => lum[Math.max(0, Math.min(h - 1, y)) * w + Math.max(0, Math.min(w - 1, x))];
  for (let i = 0; i < N; i++) {
    if (a[i * 4 + 3] < 8) continue;
    if (dist[i] <= t * 1.6) { raw[i] = 0; continue; }
    if (cizgi) { const x = i % w, y = (i / w) | 0, kn = Math.abs(L(x + 1, y) - L(x - 1, y)) + Math.abs(L(x, y + 1) - L(x, y - 1)); raw[i] = Math.min(1, kn / 70 + Math.abs(lum[i] - base) / 90 * 0.18); }
    else raw[i] = Math.min(1, Math.abs(lum[i] - base) / 90) * derin;
  }
  // v145: kanunda (LEX) küçük yazı yumuşatmayla bulanıyordu: yumuşatma yok
  if (type === 'kanun') carve.set(raw);
  else for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    let sum = 0, wt = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const X = px + dx, Y = py + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue;
      const k = (dx || dy) ? 1 : 2; sum += raw[Y * w + X] * k; wt += k;
    }
    carve[py * w + px] = sum / wt;
  }
  const rnd = seeded(seed), ph1 = rnd() * 6, ph2 = rnd() * 6, f1 = 0.9 / s, f2 = 2.3 / s;
  const cg = (px, py) => carve[Math.max(0, Math.min(h - 1, py)) * w + Math.max(0, Math.min(w - 1, px))];
  for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
    const i = py * w + px, o = i * 4; if (a[o + 3] < 8) continue;
    const c0 = carve[i], e = cg(px - 1, py - 1) - cg(px + 1, py + 1);
    let T = 0.9 + 0.035 * Math.sin(px * f1 * 3 + py * f1 * 2 + ph1) + 0.025 * Math.sin(px * f2 - py * f2 * 1.3 + ph2);
    T -= KO * Math.min(1, c0 * 2.1) + KE * e;
    let r = mramp(T, 0, 0), g = mramp(T, 0, 1), b = mramp(T, 0, 2);
    const sr = a[o], sg = a[o + 1], sb = a[o + 2];
    // oluklarda çok ince altın; v145: kalemin tüyü de diğer sembollerdeki gibi sıcak (altın) oyma tonu alır
    if (ALTIN && ((c0 > 0.45 && sr > 150 && sr > sb * 1.5 && sg > sb * 1.2) || (type === 'kalem' && !cizgi && c0 > 0.28))) { const k = Math.min(0.35, Math.max(0, c0 - (type === 'kalem' ? 0.28 : 0.45)) * 0.9); r += (150 - r) * k; g += (118 - g) * k; b += (42 - b) * k; }
    const d = dist[i];
    if (d <= t) { if (VIP) { r = VIP.edge[0]; g = VIP.edge[1]; b = VIP.edge[2]; } else { r = 0x70; g = 0x74; b = 0x72; } }
    else if (d <= t + 1.2) { r = r * 0.55 + KI[0] * 0.45; g = g * 0.55 + KI[1] * 0.45; b = b * 0.55 + KI[2] * 0.45; }
    else if (d <= t + 2.4) { r *= 0.96; g *= 0.96; b *= 0.96; }
    a[o] = r; a[o + 1] = g; a[o + 2] = b;
  }
  xc.putImageData(img, 0, 0); x.drawImage(cpu, 0, 0);
  if (VIP && VIP.veins === false) return out;
  const vn = mk(w, h); veins(vn, seed, s);
  if (YOSUN) yosun(vn, seed, s, (px, py) => op(px, py));
  x.globalCompositeOperation = 'source-atop'; x.drawImage(vn, 0, 0); x.globalCompositeOperation = 'source-over';
  return out;
}
const mcache = new Map();
export function getMarbleSprite(type, rot, s) {
  const key = type + '|' + (rot & 3) + '|' + s;
  let cv = mcache.get(key);
  if (!cv) { cv = buildMarble(getSprite(type, rot, false, s), hashStr(type) + 17 * (rot & 3), s, type); mcache.set(key, cv); }
  return cv;
}
// Sembolsüz düz mermer hücre (altın sütun etkisiyle oluşan dolgu)
export function getPlainMarble(s, k) {
  const key = 'plain|' + s + '|' + (k & 3);
  let cv = mcache.get(key);
  if (cv) return cv;
  cv = mk(s, s); const c = cv.getContext('2d'), t = Math.max(1, s * 0.055);
  const g = c.createLinearGradient(0, 0, s, s); g.addColorStop(0, VIP ? VIP.plain[0] : '#E9ECEA'); g.addColorStop(1, VIP ? VIP.plain[1] : '#D0D4D1');
  c.fillStyle = g; c.fillRect(0, 0, s, s);
  if (!(VIP && VIP.veins === false)) veins(cv, 91 + (k & 3) * 13, s);
  if (YOSUN) yosun(cv, 91 + (k & 3) * 13, s, (px, py) => px >= t && py >= t && px < s - t && py < s - t);
  c.fillStyle = 'rgba(255,252,244,0.55)'; c.fillRect(t, t, s - 2 * t, t * 0.9); c.fillRect(t, t, t * 0.9, s - 2 * t);
  c.fillStyle = (VIP && VIP.oyma && VIP.oyma.golge) || 'rgba(120,112,96,0.28)'; c.fillRect(t, s - t * 1.9, s - 2 * t, t * 0.9); c.fillRect(s - t * 1.9, t, t * 0.9, s - 2 * t);
  c.strokeStyle = TAS_KENAR; c.lineWidth = t * 1.1; c.strokeRect(t * 0.55, t * 0.55, s - t * 1.1, s - t * 1.1);
  mcache.set(key, cv); return cv;
}

export const COLORS = C;

// ---------- Aktif (dusen) parca: sicak bronz ton + net bronz dis hat ----------
const acache = new Map();
const TINT = {};   // v170: sabit palette düşen parçaya bronz ton binmez (eskiden klasikte kanun/terazi bronzlaşıyordu); her temada aynı görünüm
export function activeSprite(type, rot, golden, s) {
  const key = type + '|' + (rot & 3) + '|' + (golden ? 1 : 0) + '|' + s;
  let o = acache.get(key); if (o) return o;
  const base = getSprite(type, rot, golden, s), w = base.width, h = base.height;
  const t = TINT[type], body = mk(w, h), bc = body.getContext('2d');
  bc.drawImage(base, 0, 0);
  if (t && !golden) { bc.globalCompositeOperation = 'source-atop'; bc.fillStyle = t; bc.fillRect(0, 0, w, h); bc.globalCompositeOperation = 'source-over'; }
  const ow = Math.max(2, Math.round(s * 0.06)), pad = ow + 2, ring = mk(w + 2 * pad, h + 2 * pad), rc = ring.getContext('2d');
  const N = 16, dil = (r, col) => {
    const tmp = mk(w + 2 * pad, h + 2 * pad), tc = tmp.getContext('2d');
    for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; tc.drawImage(base, pad + Math.cos(a) * r, pad + Math.sin(a) * r); }
    tc.globalCompositeOperation = 'source-in'; tc.fillStyle = col; tc.fillRect(0, 0, tmp.width, tmp.height); return tmp;
  };
  rc.drawImage(dil(ow, VIP ? VIP.ring[0] : 'rgba(70,38,6,0.9)'), 0, 0);                    // koyu bronz dis kenar
  rc.drawImage(dil(Math.max(1, ow * 0.62), golden ? '#FFF2B0' : VIP ? VIP.ring[1] : '#F0B445'), 0, 0);   // parlak bronz/altin serit
  o = { body, ring, pad }; acache.set(key, o); return o;
}
