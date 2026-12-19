// Lex Stack - renk temaları (?tema=a / ?tema=b ile denenebilir)
const q = (() => { try { return new URLSearchParams(location.search).get('tema'); } catch (_) { return null; } })();
const THEMES = {
  lacivert: { name: 'lacivert', bg: '#1B2340', grid: '#253058', panel: '#253058', f: '#E8E4DA', fD: '#A9A397', band: null, kanun: null },
  a: { name: 'a', bg: '#5A1520', grid: '#6B2230', panel: '#6B2230', f: '#C9A227', fD: '#8C6F12', band: null, kanun: null },
  b: { name: 'b', bg: '#190A0E', grid: '#2A1419', panel: '#2A1419', f: '#E8E4DA', fD: '#A9A397', band: '#C9A227', kanun: { main: '#4A72C4', dark: '#26407A' } },
};
export const THEME = THEMES[q] || THEMES.b;
// Varsayılan temada dış zemin: gök/zemin geçişi + vinyet + doku (style.css html.zemin); tahta tuvali saydam bırakılır
export const ZEMIN = THEME.name === 'b';
if (ZEMIN) document.documentElement.classList.add('zemin');
document.documentElement.style.setProperty('--bg', THEME.bg);
document.documentElement.style.setProperty('--panel', THEME.panel);

// Mahkeme seviyesine göre zemin renkleri (yalnızca varsayılan temada)
// Dış zemin çerçeveden belirgin koyu ve az doygun tutulur (hiyerarşi: parçalar > sahne > çerçeve > zemin); sıra günün saatini izler
const LEVEL_COLORS = [
  { bg: '#1B2C42', grid: '#28405A' }, // 0 Forum: şafak (koyu çelik mavisi)
  { bg: '#15343B', grid: '#204A53' }, // 1 Bazilika: kuşluk (koyu deniz yeşili)
  { bg: '#142F45', grid: '#1F445F' }, // 2 Rostra: öğle (koyu serülen)
  { bg: '#212219', grid: '#33352A' }, // 3 Tabularium: öğleden sonra (gölgede zeytin; bronz levha üstünde seçilsin)
  { bg: '#2B1817', grid: '#422622' }, // 4 Senato (Curia): gün batımı (gölgede kiremit)
  { bg: '#241C17', grid: '#382C24' }, // 5 Kapitol: altın saat (akşam gölgesinde kehribar)
  { bg: '#25213F', grid: '#352F58' }, // 6 Palatin: alacakaranlık (koyu mor)
  { bg: '#12162E', grid: '#1D2445' }, // 7 Pantheon: gece
];
// Tema tablosu: VIP tema kodu -> 8 mekânın dış zemini (LEVEL_COLORS sırasıyla). Tabloda olmayan tema klasik diziyi kullanır.
const ZEMINLER = {
  // v234 Constantinopolis: Boğaz sisi (sabah) -> erguvan moru (akşam) -> gece; lacivert çini ailesi kalktı. Gün sırası tonda korunur
  constantinopolis: [
    { bg: '#2B2A38', grid: '#3E3C50' }, { bg: '#26303A', grid: '#384552' }, { bg: '#243240', grid: '#35485A' }, { bg: '#2C2A33', grid: '#403D4A' },
    { bg: '#35202F', grid: '#4E3046' }, { bg: '#2F2028', grid: '#46303B' }, { bg: '#281D35', grid: '#3B2C4E' }, { bg: '#171427', grid: '#25213C' },
  ],
  // v158 Ephesus: Ege mavisi–turkuaz–zeytin ailesi (kızıl yok: pembe mermer taşlarla çatışmasın); gün sırası tonda korunur
  ephesus: [
    { bg: '#152B3A', grid: '#21404F' }, { bg: '#123238', grid: '#1D4A50' }, { bg: '#113046', grid: '#1B4763' }, { bg: '#1F2A1C', grid: '#2F3D2A' },
    { bg: '#251E2C', grid: '#382D42' }, { bg: '#24261A', grid: '#383A28' }, { bg: '#1E1E3A', grid: '#2E2E54' }, { bg: '#10172C', grid: '#1B2442' },
  ],
  // v169 Atlantis: derin deniz ailesi (petrol, deniz yeşili, gece laciverti); kızıl yok (mercan parçalar seçilsin); gün sırası tonda korunur
  atlantis: [
    { bg: '#102A36', grid: '#1A3F4E' }, { bg: '#0E3133', grid: '#18494B' }, { bg: '#0D2E40', grid: '#17455C' }, { bg: '#142A28', grid: '#213F3B' },
    { bg: '#18223A', grid: '#263353' }, { bg: '#152624', grid: '#223A36' }, { bg: '#141C38', grid: '#222C52' }, { bg: '#0A1426', grid: '#14213C' },
  ],  // v179 Petra: kayanın bantlarından (mürdüm, gölgede toprak, kök boya kızılı) çöl gecesi laciverdine; kumtaşı taşlarla karışmasın diye koyu ve az doygun
  petra: [
    { bg: '#2A1C2A', grid: '#3E2A3E' }, { bg: '#2B1D1C', grid: '#422D2A' }, { bg: '#2C2017', grid: '#423123' }, { bg: '#262216', grid: '#3A3422' },
    { bg: '#301A1C', grid: '#48292B' }, { bg: '#2A1D16', grid: '#402C21' }, { bg: '#251A31', grid: '#382848' }, { bg: '#131530', grid: '#1F2247' },
  ],
  // Segovia: Kastilya göğü ve arduvaz çatılar (soğuk mavi-gri), granit grisi; akşamda bakıra çalan kahve; gün sırası tonda korunur
  segovia: [
    { bg: '#1B2433', grid: '#29364A' }, { bg: '#1A2A38', grid: '#273E52' }, { bg: '#18293F', grid: '#243D5C' }, { bg: '#22262B', grid: '#33393F' },
    { bg: '#2A211F', grid: '#3F312D' }, { bg: '#20252C', grid: '#303741' }, { bg: '#1E1F34', grid: '#2D2F4D' }, { bg: '#10162A', grid: '#1A2340' },
  ],
  // v263 Stonehenge: sarsen grisi ve Salisbury göğü (soğuk gri-yeşil, arduvaz mavisi); akşamda toprak kahvesi; gün sırası tonda korunur
  stonehenge: [
    { bg: '#1E2628', grid: '#2D383B' }, { bg: '#1C2A2E', grid: '#2A3E44' }, { bg: '#1A2A36', grid: '#273E50' }, { bg: '#232724', grid: '#343A35' },
    { bg: '#2A2522', grid: '#3E3632' }, { bg: '#202624', grid: '#303836' }, { bg: '#1E2034', grid: '#2D304D' }, { bg: '#10162A', grid: '#1A2340' },
  ],
  // v301 Alexandria: lapis laciverti ve Nil turkuazı; akşamda hurma kahvesi, gece liman laciverdi. Pembe granit taşlar öne çıksın diye kızıl yok; gün sırası tonda korunur
  alexandria: [
    { bg: '#182848', grid: '#253A62' }, { bg: '#122F48', grid: '#1D4563' }, { bg: '#123056', grid: '#1D4776' }, { bg: '#26272C', grid: '#383A41' },
    { bg: '#2E2430', grid: '#433646' }, { bg: '#26241F', grid: '#39372F' }, { bg: '#1E1F42', grid: '#2D2F5E' }, { bg: '#0D1430', grid: '#172148' },
  ],
  // v305 Colosseum: arenanın gölgesi (kızıl toprak, yanık kahve), öğlede gölgelik altı zeytini, akşamda Pompei kızılı, gece Roma laciverdi; gün sırası tonda korunur
  colosseum: [
    { bg: '#2E2027', grid: '#453139' }, { bg: '#2B231C', grid: '#41362B' }, { bg: '#22292E', grid: '#343E45' }, { bg: '#28241A', grid: '#3D3729' },
    { bg: '#341C18', grid: '#4F2D26' }, { bg: '#2C1D15', grid: '#442F23' }, { bg: '#261A2E', grid: '#3A2A46' }, { bg: '#12152C', grid: '#1D2244' },
  ],
  // v306 Babylon: sırlı tuğlanın lapis gölgeleri, öğlede Fırat kamışı, akşamda kızıl kerpiç, gece çivit; gün sırası tonda korunur
  babylon: [
    { bg: '#1C2340', grid: '#2B3558' }, { bg: '#1A2A3C', grid: '#283F55' }, { bg: '#17274A', grid: '#243A69' }, { bg: '#2A261C', grid: '#3E392B' },
    { bg: '#33231A', grid: '#4C362A' }, { bg: '#2A2018', grid: '#403226' }, { bg: '#1E1B3E', grid: '#2E2A5A' }, { bg: '#0E122C', grid: '#181E46' },
  ],
  // v307 Chichen Itza: yağmur ormanının gölgesi (yosun, nemli yaprak), akşamda kızıl toprak, gece derin çamgöbeği lacivert; yeşim taşlar karışmasın diye koyu ve az doygun
  chichen: [
    { bg: '#1B2723', grid: '#2A3A34' }, { bg: '#1C2A1E', grid: '#2C3F2E' }, { bg: '#1A2B30', grid: '#284047' }, { bg: '#29281A', grid: '#3E3C28' },
    { bg: '#332119', grid: '#4C3328' }, { bg: '#271F18', grid: '#3C3026' }, { bg: '#1B2036', grid: '#2A3150' }, { bg: '#0A1822', grid: '#142836' },
  ],
  // v308 Yasak Şehir: mürekkep taşı grisi, avlu tuğlası, kiriş boyası (koyu çini yeşili), cila kırmızısının gölgesi, gece laciverdi; beyaz porselen taşlar parlasın diye koyu
  gugong: [
    { bg: '#22262C', grid: '#343A42' }, { bg: '#1C2B33', grid: '#2A3F4A' }, { bg: '#16302F', grid: '#234644' }, { bg: '#33241A', grid: '#4C3729' },
    { bg: '#3A1A18', grid: '#552A27' }, { bg: '#2B1520', grid: '#422435' }, { bg: '#1B1D3C', grid: '#2A2D58' }, { bg: '#0D1230', grid: '#191F4A' },
  ],
};
const VIP_ZEMIN = (() => { try { return ZEMINLER[window.__lsVip] || null; } catch (_) { return null; } })();
// Ek sahneler (id >= 100, sahne.js EXTRA): 100 Satürn Tapınağı (sıcak taş / bronz)
// Satürn: gündüz sahnenin gök rengine uyan arduvaz mavisi, gece lacivert (gece görseliyle aynı saat)
// 101 Concilium Deorum: göksel, koyu lacivert-mor (altın ışıklı bulut sahnesinin çevresi)
const EXTRA_COLORS = { 100: { bg: '#1C2430', grid: '#2A3444' }, 101: { bg: '#1D1E38', grid: '#2C2D52' } };
const EXTRA_NIGHT = { 100: { bg: '#10152A', grid: '#1A2140' } };
const isNight = () => { try { return !!window.__lsSaat && window.__lsSaat() === 'gece'; } catch (_) { return false; } };
// Sonsuz mod (seviye >= 8) main.js'te Concilium'a (101) çevrilir
const sceneOf = (lv) => (EXTRA_COLORS[lv] ? lv : ((lv % LEVEL_COLORS.length) + LEVEL_COLORS.length) % LEVEL_COLORS.length);
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => '#' + hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * t).toString(16).padStart(2, '0')).join('');
let from = null, to = null, t = 1, fromLv = 0, toLv = 0;
// Arka plan geçişi için: önceki/sonraki seviye ve 0..1 yumuşatılmış ilerleme
export function levelFade() { return { a: fromLv, b: toLv, e: t * t * (3 - 2 * t) }; }
// cssSonra: yalnız tahta renkleri (THEME) değişir; sayfanın renk değişkenleri cssYaz() ile sonraki bir karede yazılır (v287)
export function hedefRenk(level) { return (isNight() && EXTRA_NIGHT[level]) || EXTRA_COLORS[level] || (VIP_ZEMIN || LEVEL_COLORS)[sceneOf(level)]; }
export function setLevelColors(level, instant, cssSonra) {
  if (THEME.name !== 'b') return;
  const target = hedefRenk(level);
  fromLv = toLv; toLv = sceneOf(level); if (instant) fromLv = toLv;
  // v130: düşük bellekli cihazda / Orta grafikte zemin rengi anında değişir. 1,5 sn'lik geçişte --bg her karede değişince
  // bütün sayfanın stili yeniden hesaplanıyor, gövde zemini yeniden boyanıyor ve çerçeve (alınlık rengi) her karede yeniden çiziliyordu (J8 mekân geçişi takılması).
  if (!instant) try { if (window.__lsAzBellek || window.__lsGrafikDusuk) instant = true; } catch (_) { /* yoksay */ }
  from = { bg: THEME.bg, grid: THEME.grid }; to = target; t = instant ? 1 : 0;
  if (instant) apply(target.bg, target.grid, cssSonra);
}
function apply(bg, grid, cssSonra) {
  THEME.bg = bg; THEME.grid = grid; THEME.panel = grid;
  if (!cssSonra) cssYaz();
}
export function cssYaz() {
  document.documentElement.style.setProperty('--bg', THEME.bg);
  document.documentElement.style.setProperty('--panel', THEME.panel);
}
// her karede çağrılır; geçiş ~1,5 sn sürer
export function tickColors(dt) {
  if (!to || t >= 1) return;
  t = Math.min(1, t + dt / 1500);
  const e = t * t * (3 - 2 * t);
  apply(mix(from.bg, to.bg, e), mix(from.grid, to.grid, e));
}
