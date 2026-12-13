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
// v149: Constantinopolis teması: dış zemin lacivert ailesinde kalır (Senato/Kapitol'ün kızıl-kahvesi çini çerçeveyle sıcak kaçıyordu);
// günün saati sırası tonda korunur (şafak çelik mavisi -> deniz -> serülen -> gün batımı menekşesi -> gece)
// Tema tablosu: VIP tema kodu -> 8 mekânın dış zemini (LEVEL_COLORS sırasıyla). Tabloda olmayan tema klasik diziyi kullanır.
const ZEMINLER = {
  constantinopolis: [
    { bg: '#16233F', grid: '#22355C' }, { bg: '#122A40', grid: '#1D3D59' }, { bg: '#122A48', grid: '#1C3E63' }, { bg: '#18253F', grid: '#253757' },
    { bg: '#221F3F', grid: '#332E59' }, { bg: '#1C2140', grid: '#2B3159' }, { bg: '#1D1C40', grid: '#2C2A5C' }, { bg: '#10162E', grid: '#1B2445' },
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
export function setLevelColors(level, instant) {
  if (THEME.name !== 'b') return;
  const target = (isNight() && EXTRA_NIGHT[level]) || EXTRA_COLORS[level] || (VIP_ZEMIN || LEVEL_COLORS)[sceneOf(level)];
  fromLv = toLv; toLv = sceneOf(level); if (instant) fromLv = toLv;
  // v130: düşük bellekli cihazda / Orta grafikte zemin rengi anında değişir. 1,5 sn'lik geçişte --bg her karede değişince
  // bütün sayfanın stili yeniden hesaplanıyor, gövde zemini yeniden boyanıyor ve çerçeve (alınlık rengi) her karede yeniden çiziliyordu (J8 mekân geçişi takılması).
  if (!instant) try { if (window.__lsAzBellek || window.__lsGrafikDusuk) instant = true; } catch (_) { /* yoksay */ }
  from = { bg: THEME.bg, grid: THEME.grid }; to = target; t = instant ? 1 : 0;
  if (instant) apply(target.bg, target.grid);
}
function apply(bg, grid) {
  THEME.bg = bg; THEME.grid = grid; THEME.panel = grid;
  document.documentElement.style.setProperty('--bg', bg);
  document.documentElement.style.setProperty('--panel', grid);
}
// her karede çağrılır; geçiş ~1,5 sn sürer
export function tickColors(dt) {
  if (!to || t >= 1) return;
  t = Math.min(1, t + dt / 1500);
  const e = t * t * (3 - 2 * t);
  apply(mix(from.bg, to.bg, e), mix(from.grid, to.grid, e));
}
