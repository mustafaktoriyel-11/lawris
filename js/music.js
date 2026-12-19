// Lex Stack - arka plan müziği ve "Hüküm" sesi (Web Audio)
// Antik Roma / Akdeniz havasında neşeli, dans ettiren "casual oyun" müziği (~124 BPM): Dorian / Miksolidyen ezgi,
// Frig-dominant (bII-I, yükseltilmiş 3.) renkler. GERÇEK ÇALGI KAYITLARI (audio/*.mp3, CC0 Versilian Community Sample
// Library): blok flüt (aulos rolü, lider), folk harp (lir / kithara: cevaplar + arpejler), konser harbi (bas),
// psaltery (ışıltı + yaylı zemin), çerçeve davulu + darbuka (ritim), tef, shaker, alkış, parmak zilleri.
// Örnekler ilk init'ten sonra tembelce yüklenir; hazır olana dek eski prosedürel sesler (Karplus-Strong lir, aulos,
// cornu...) çalar ve bir sonraki ölçü başında kesintisiz örneklere geçilir (örnekler yüklenemezse sentez sürer).
// Kanca (aulos soru -> lir cevap) oyunun kimliğidir. A / B / A' / C = 32 ölçü (~1 dk) döngü.
// Her mahkeme derecesinde enerji artar (katman + tempo + ton yükselişi); seviye >= 8 (sonsuz mod) güvenle sınırlanır.
// Gerginlikte darbuka 16'lık dolguları + shaker ve tempo itişi.
const LS_KEY = 'lexstack.music';
const BASE_BPM = 124;
const LOOKAHEAD = window.__lsAzBellek ? 0.7 : 0.3;   // v289: zayıf telefonda 0,7: ana iş kısa takılsa da notalar önceden sırada
//   // sn (tablette ana iş parçacığı yoğunken kesinti olmasın diye geniş)
const TICK_MS = 50;
const SPB = 16;          // ölçü başına adım sayısı (16'lık nota)

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const rnd = (a) => (Math.random() * 2 - 1) * a;
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const wrapTo = (m, lo) => lo + (((m - lo) % 12) + 12) % 12;   // m'nin perde sınıfını [lo, lo+12) aralığına al
const fold = (m, lo, hi) => { while (m > hi) m -= 12; while (m < lo) m += 12; return m; };   // oktav katlayarak aralığa sığdır

// Akorlar: kök (Do'ya göre yarım ses; ana ton Re) + tür
const CH = {
  Dm: { r: 2, q: 'm' }, D: { r: 2, q: 'M' }, C: { r: 0, q: 'M' }, G: { r: 7, q: 'M' },
  A: { r: 9, q: 'M' }, Eb: { r: 3, q: 'M' }, Bb: { r: 10, q: 'M' },
};
const TRI = { M: [0, 4, 7], m: [0, 3, 7] };
// v136: Constantinopolis teması (Deneme): menü müziği Re Hicaz'da (Bizans kromatik dizisine yakın: Re Mib Fa# Sol La Sib Do) + ison (sürekli pes Re).
// Ezgiler aynı; perde sınıfları diziye taşınır (Mi->Mib, Fa->Fa#, Si->Sib, Do#->Do), akorlar Hicaz'ın akorlarına (Dm->D, C->Cm, G->Gm, A/Bb->Eb/Gm).
// v142: Constantinopolis Hicaz denemesi yeniden açık (kullanıcı isteği): menüde Hicaz'a çevrilmiş eski B bölümüyle (asıl Hicaz ezgisi) başlar, sonra A.
CH.Cm = { r: 0, q: 'm' }; CH.Gm = { r: 7, q: 'm' };
// Tema tablosu: VIP tema kodu -> müzik. Tabloda olmayan tema klasik müziği çalar.
//   dizi: ezginin perde sınıfları (çarpma süsü bir üst basamağı buradan seçer); pc: perde sınıfı eşlemesi (eski -> yeni);
//   ch: akor eşlemesi (CH adları); sira: bölüm sırası (SECTIONS dizinleri, menü ve oyun);
//   sus: flütte kayarak giriş + titreşim; carpma: uzun notada üst basamaktan çarpma (menü); kanun: harp/lir cevaplarında tekrar;
//   darbuka: maksum ritmi; ison: sürekli pes ses frekansı (Hz) ya da 0
const MUZIK = {
  // v271 Constantinopolis: görsel Bizans dönemi Ayasofya (minaresiz) -> Osmanlı rengi (Hicaz, darbuka maksum, kanun tekrarı, ney kayışı) kaldırıldı.
  // Bizans kilise müziği: 4. mod (Echos tetartos, "Agia"; Re Miksolidya: Re Mi Fa# Sol La Si Do), sürekli ison (pes Re), ilahi gibi sade ezgi harpte, uzun kilise yankısı.
  // Menüde davul ve flüt yok; ölçü başında boğuk tahta vuruşu, cümle başlarında semantron (manastır tahta levhası) figürü. Oyunda yalnız dizi/akor değişir (v164 kuralı).
  constantinopolis: {
    dizi: [2, 4, 6, 7, 9, 11, 0], pc: { 3: 4, 5: 6, 10: 11, 1: 0, 8: 7 }, ch: { Dm: 'D', A: 'Am', Eb: 'Em', Bb: 'C' },
    sira: [0, 1, 2, 3], tempo: 0.88, ison: 146.83, menuDavul: false, menuFlut: false, semantron: true, yanki: 0.5,
  },
  // v160 Ephesus: Re İon (majör: Re Mi Fa# Sol La Si Do#), aydınlık ve sakin; Dm-C-G-Dm -> D-A(7)-G-D. Süsleme yok; tempo yalnız menüde biraz yavaş.
  ephesus: {
    dizi: [2, 4, 6, 7, 9, 11, 1], pc: { 3: 4, 10: 11, 5: 6, 0: 1 }, ch: { Dm: 'D', C: 'A', Eb: 'Em', Bb: 'G' },
    sira: [0, 1, 2, 3], tempo: 0.94, ison: 0,
  },
  // v172 Atlantis: Re Lidya (Re Mi Fa# Sol# La Si Do#; Efes'in majörüne rüya gibi yükseltilmiş 4. derece), akorlar D / A / E (Lidya'nın II'si) / Bm.
  // Menüde: davul ve flüt yok, ezgi uzun yankılı harpte (+ uzun notada bir oktav üstte ışıltı), klavsen yok, su sesi (dalga uğultusu + damla), daha yavaş, daha çok yankı.
  // Oyunda yalnız dizi/akor değişir (hız akışı ve çalgılar her temada aynı; v164 kuralı).
  atlantis: {
    dizi: [2, 4, 6, 8, 9, 11, 1], pc: { 3: 4, 10: 11, 5: 6, 0: 1, 7: 8 }, ch: { Dm: 'D', C: 'A', G: 'E', Eb: 'Bm', Bb: 'Bm' },
    sira: [0, 1, 2, 3], tempo: 0.94, ison: 0, menuDavul: false, menuFlut: false, su: true, yanki: 0.52,
  },
  // v188 Petra: Re Buselik (doğal minör: Re Mi Fa Sol La Sib Do), sakin ve hüzünlü (kullanıcı kulak testinde Kürdi'ye karşı seçti).
  // Akorlar Dm / C / Gm / Bb, cevap sonu C -> Dm. Menüde davul ve flüt yok, ezgi harpte; çöl rüzgârı (ruzgar). Oyunda yalnız dizi/akor değişir.
  petra: {
    dizi: [2, 4, 5, 7, 9, 10, 0], pc: { 3: 4, 11: 10, 6: 5, 1: 0 }, ch: { G: 'Gm', A: 'C', D: 'Dm', Eb: 'Bb' },
    sira: [0, 1, 2, 3], tempo: 0.88, ison: 0, menuDavul: false, menuFlut: false, ruzgar: true, yanki: 0.45,
  },
  // Segovia: Re Dor (Re Mi Fa Sol La Si Do) + Kastilya gitarı. A bölümleri Dorian (Mib->Mi, Sib->Si; La akorunun Do#'u kalır: İspanyol rengi),
  // B bölümü Endülüs rengi (pcB/chB: Dm C Dm C | Gm Bb A A, Sib ve Do#'lu). Menüde davul ve flüt yok: ezgi tel çekme gitarda (Karplus-Strong, gövde rezonansı),
  // ölçüde hafif rasgueado (aşağı-yukarı tarama). Flamenko klişesi yok (alkış/kastanyet yok). Oyunda yalnız dizi/akor değişir (v164 kuralı).
  segovia: {
    dizi: [2, 4, 5, 7, 9, 11, 0], pc: { 3: 4, 10: 11 }, ch: { Eb: 'Em', Bb: 'G' },
    pcB: { 6: 5, 3: 4, 11: 10, 8: 7 }, chB: { D: 'Dm', Eb: 'C', G: 'Gm' },
    sira: [0, 1, 2, 3], tempo: 0.9, ison: 0, menuDavul: false, menuFlut: false, gitar: true, yanki: 0.38,
  },
  // v272 Stonehenge (Neolitik taş çember, açık ova): Re minör pentatonik (Re Fa Sol La Do; yarım ses yok, en eski ezgi dili), akorlar üçlüsüz boş beşli (D5 C5 G5 A5 F5).
  // Menüde: sürekli pes Re (ison), kalp atışı gibi çerçeve davulu (vuruş 1 güçlü + hemen ardından hafif), ezgi blok flütte (kemik/kamış flüt rengi), klavsen yok, ova rüzgârı, açık hava yankısı.
  // Oyunda yalnız dizi/akor değişir (v164 kuralı).
  stonehenge: {
    dizi: [2, 5, 7, 9, 0], pc: { 4: 5, 11: 12, 10: 9, 3: 2, 1: 0, 6: 5, 8: 7 }, ch: { Dm: 'D5', D: 'D5', C: 'C5', G: 'G5', A: 'A5', Eb: 'F5', Bb: 'F5' },
    sira: [0, 1, 2, 3], tempo: 0.9, ison: 146.83, menuDavul: false, kalp: true, klavsen: false, ruzgar: true, yanki: 0.3,
  },
  // v301 Alexandria: yükseltilmiş 4. dereceli Re minör (Re Mi Fa Sol# La Si Do; Fa–Sol# arası geniş adım Nil kıyısı rengi verir; Hicaz değil: pes ikinci derece, yani Mib, yok).
  // Akorlar Dm / Am / E / F (hepsi dizinin içinden). Menüde davul ve flüt yok: ezgi harpte (Mısır'ın çalgısı), ölçü başında yumuşak çerçeve davulu, vuruş aralarında sistrum (tapınak çıngırağı).
  // Sürekli fon sesi yok. Oyunda yalnız dizi/akor değişir (v164 kuralı).
  alexandria: {
    dizi: [2, 4, 5, 8, 9, 11, 0], pc: { 3: 4, 10: 11, 6: 5, 1: 0, 7: 8 }, ch: { G: 'E', C: 'Am', A: 'Am', D: 'Dm', Eb: 'F', Bb: 'F' },
    sira: [0, 1, 2, 3], tempo: 0.94, ison: 0, menuDavul: false, menuFlut: false, sistrum: true, yanki: 0.42,
  },
  // v305 Colosseum: Re armonik minör (Re Mi Fa Sol La Sib Do#), ağırbaşlı ve görkemli; kullanıcının sevmediği pes ikinci derece (Mib) yok. Akorlar Dm / A7 / Gm / Bb.
  // Menüde flüt ve klasik davul yok: ezgi harpte, ölçüde iki vuruşlu tören yürüyüşü (çerçeve davulu), dört ölçüde bir uzaktan cornu çağrısı (Re–La; arenada çalınan tunç boru).
  // Sürekli fon sesi yok. Oyunda yalnız dizi/akor değişir (v164 kuralı).
  colosseum: {
    dizi: [2, 4, 5, 7, 9, 10, 1], pc: { 3: 4, 11: 10, 6: 5, 0: 1, 8: 9 }, ch: { G: 'Gm', C: 'A7', D: 'Dm', Eb: 'Gm' },
    sira: [0, 1, 2, 3], tempo: 0.96, ison: 0, menuDavul: false, menuFlut: false, boru: true, yanki: 0.44,
  },
  // v306 Babylon: Re Miksolidya b6 (Re Mi Fa# Sol La Sib Do): majör üçlü ile pes altıncı yan yana, sıcak ve eski; pes ikinci derece (Mib) yok. Akorlar D / C / Gm / Am.
  // Menüde flüt ve klasik davul yok: ezgi harpte (Ur lirinin akrabası), altında iki tel pes lir eşliği (kök ve beşli), ölçü başında yumuşak çerçeve davulu, dört ölçüde bir küçük zil.
  // Sürekli fon sesi yok. Oyunda yalnız dizi/akor değişir (v164 kuralı).
  babylon: {
    dizi: [2, 4, 6, 7, 9, 10, 0], pc: { 3: 4, 5: 6, 11: 10, 1: 0, 8: 9 }, ch: { Dm: 'D', G: 'Gm', A: 'Am', Eb: 'Gm', Bb: 'Gm' },
    sira: [0, 1, 2, 3], tempo: 0.92, ison: 0, menuDavul: false, menuFlut: false, lir: true, yanki: 0.46,
  },
  // v307 Chichen Itza: Re majör pentatonik (Re Mi Fa# La Si): ormanın aydınlık, yarım sessiz dili; Stonehenge'in minör pentatoniğinden sıcak. Akorlar D / Bm / A5.
  // Menüde: ezgi flütte, klasik davul yok; yerine tunkul (Maya'nın iki dilli yarık tahta davulu: pes–tiz iki ahşap ses) ve hafif tohum çıngırağı.
  // Sürekli fon sesi yok. Oyunda yalnız dizi/akor değişir (v164 kuralı).
  chichen: {
    dizi: [2, 4, 6, 9, 11], pc: { 3: 4, 5: 6, 7: 6, 10: 9, 0: 11, 1: 2, 8: 9 }, ch: { Dm: 'D', C: 'A5', G: 'Bm', A: 'A5', Eb: 'Bm', Bb: 'Bm' },
    sira: [0, 1, 2, 3], tempo: 0.95, ison: 0, menuDavul: false, klavsen: false, tunkul: true, yanki: 0.36,
  },
  // v308 Yasak Şehir: Çin'in beş sesli dizisi, Re–Mi–Sol–La–Do (shang kipi; üçlü yok, açık ve havadar). Stonehenge'in Fa'lı minör, Chichen'in Fa#'lı majör pentatoniğinden ayrı. Akorlar D5 / C / G5 / Am.
  // Menüde flüt ve klasik davul yok: ezgi harpte, altında guzheng: ölçü başında pes tel, dört ölçüde bir hızlı tel süpürmesi; sekiz ölçüde bir kısık gong.
  // Sürekli fon sesi yok. Oyunda yalnız dizi/akor değişir (v164 kuralı).
  gugong: {
    dizi: [2, 4, 7, 9, 0], pc: { 3: 4, 5: 4, 6: 7, 8: 9, 10: 9, 11: 12, 1: 2 }, ch: { Dm: 'D5', D: 'D5', G: 'G5', A: 'Am', Eb: 'C', Bb: 'C' },
    sira: [0, 1, 2, 3], tempo: 0.92, ison: 0, menuDavul: false, menuFlut: false, guzheng: true, yanki: 0.46,
  },
};
const MZ = (() => { try { return MUZIK[window.__lsVip] || null; } catch (_) { return null; } })();
const VIP_MUZ = !!MZ;
const CPL = () => VIP_MUZ && mode === 'menu';
const ustBasamak = (m) => { for (let k = 1; k <= 4; k++) if (MZ.dizi.includes(((m + k) % 12 + 12) % 12)) return m + k; return m + 2; };
const diziye = (m, P) => { const pc = ((m % 12) + 12) % 12; P = P || MZ.pc; return pc in P ? m + P[pc] - pc : m; };

// ---- LEX STACK TEMASI ----
// Biçim: ölçü başına [[adım(0-15), midi (Re modu), uzunluk(adım)], ...]
// A (Re Dorian): 1-2. ölçü aulos "soru" kancası (Re Re Fa La / Sol Fa Mi Re ve bir basamak aşağısı), 3-4. ölçü lir "cevap"
const HA = [
  [[0, 74, 1], [2, 74, 1], [3, 77, 1], [4, 81, 2], [8, 79, 1], [10, 77, 1], [11, 76, 1], [12, 74, 3]],   // Dm
  [[0, 72, 1], [2, 72, 1], [3, 76, 1], [4, 79, 2], [8, 77, 1], [10, 76, 1], [11, 74, 1], [12, 72, 3]],   // C
  [[0, 83, 1], [1, 81, 1], [2, 79, 1], [4, 81, 1], [6, 79, 1], [8, 74, 2], [12, 71, 2]],                 // G (cevap)
  [[0, 69, 1], [2, 74, 1], [4, 77, 1], [6, 81, 2], [10, 77, 1], [12, 74, 3]],                            // Dm (cevap)
  [[0, 74, 1], [2, 74, 1], [3, 77, 1], [4, 81, 2], [8, 84, 1], [10, 81, 1], [11, 77, 1], [12, 74, 3]],   // Dm (kanca, farklı son)
  [[0, 72, 1], [2, 72, 1], [3, 76, 1], [4, 79, 2], [8, 84, 2], [12, 79, 2]],                             // C
  [[0, 72, 1], [2, 76, 1], [4, 79, 1], [6, 84, 2], [10, 79, 1], [12, 76, 2]],                            // C
  [[0, 73, 1], [2, 76, 1], [4, 81, 2], [8, 79, 1], [10, 76, 1], [12, 73, 1], [14, 70, 1]],               // A: yükseltilmiş 3. (Do#) + Sib (b9) -> Re
];
// A': ilk iki ölçü lirde, cevap aulosta; 7. ölçüde Sib (bVI) rengi
const HA2 = HA.map((b, i) => (i === 6 ? [[0, 74, 1], [2, 77, 1], [4, 82, 2], [8, 77, 1], [10, 74, 1], [12, 70, 2]] : b));
// B: Frig-dominant renk (Re Mib Fa# Sol La Sib Do), bII -> I; daha senkoplu
const HB = [
  [[0, 74, 1], [2, 78, 1], [3, 81, 1], [6, 86, 2], [10, 81, 1], [12, 78, 2]],                // D
  [[0, 75, 1], [2, 79, 1], [3, 82, 1], [6, 87, 2], [10, 82, 1], [12, 79, 2]],                // Eb
  [[0, 86, 1], [2, 81, 1], [3, 78, 1], [4, 81, 1], [6, 78, 1], [8, 74, 2], [12, 78, 2]],     // D
  [[0, 84, 1], [2, 79, 1], [4, 76, 1], [6, 79, 1], [8, 84, 2], [12, 79, 2]],                 // C
  [[0, 79, 1], [2, 83, 1], [4, 86, 2], [8, 83, 1], [10, 79, 1], [12, 74, 2]],                // G (lir)
  [[0, 82, 1], [2, 86, 1], [4, 89, 2], [8, 86, 1], [10, 82, 1], [12, 77, 2]],                // Bb (lir)
  [[0, 81, 1], [2, 85, 1], [4, 88, 2], [8, 85, 1], [10, 81, 1], [12, 76, 2]],                // A
  [[0, 73, 1], [2, 76, 1], [4, 81, 2], [8, 82, 1], [10, 81, 1], [12, 76, 1], [14, 73, 1]],   // A
];
// C: köprü - uzun aulos nağmeleri, lirde 16'lık arpej koşusu, sonda tef roll'u
const HC = [
  [[0, 81, 4], [6, 77, 2], [8, 74, 4]],                                          // Dm
  [[0, 79, 4], [6, 76, 2], [8, 72, 4]],                                          // C
  [[0, 79, 3], [4, 83, 1], [6, 86, 2], [10, 83, 2], [13, 79, 2]],                // G
  [[0, 81, 2], [2, 77, 1], [4, 74, 2], [8, 77, 1], [10, 81, 1], [12, 86, 3]],    // Dm
  [[0, 87, 2], [3, 82, 1], [4, 79, 2], [8, 75, 2], [12, 79, 2]],                 // Eb
  [[0, 86, 2], [3, 81, 1], [4, 78, 2], [8, 74, 2], [12, 78, 2]],                 // D
  [[0, 81, 1], [2, 85, 1], [4, 88, 2], [8, 85, 1], [10, 88, 1], [12, 81, 2]],    // A
  [[0, 81, 1], [1, 82, 1], [2, 81, 1], [4, 76, 1], [6, 73, 1], [8, 70, 2], [12, 73, 1], [14, 76, 1]],   // A: kromatik iniş
];

// Bas kalıpları (adım, kökten aralık, uzunluk) - sekmeli "oom-pah", kısa; menüde sade
const BASS = [
  [[0, 0, 2], [3, 0, 1], [6, 7, 1], [8, 0, 2], [11, 0, 1], [14, 7, 1]],
  [[0, 0, 2], [4, 12, 1], [6, 0, 1], [8, 7, 2], [10, 0, 1], [12, 12, 1], [14, 0, 1]],
];
const BASS_MENU = [[0, 0, 6], [8, 0, 5]];
// Cornu / buccina fanfarı (yalnızca sentez yedeğinde): (adım, tondan aralık, uzunluk) - boş beşli/oktav
const FAN = [[0, 0, 2], [3, 0, 1], [4, 7, 2], [6, 12, 2]];

const mk = (...names) => names.map((n) => CH[n]);
const SECTIONS = [
  { chords: mk('Dm', 'C', 'G', 'Dm', 'Dm', 'C', 'C', 'A'), lead: HA, who: 'aallaaaa' },
  { chords: mk('D', 'Eb', 'D', 'C', 'G', 'Bb', 'A', 'A'), lead: HB, who: 'aaaallaa' },
  { chords: mk('Dm', 'C', 'G', 'Dm', 'Dm', 'C', 'Bb', 'A'), lead: HA2, who: 'llaallaa', dbl: true, march: true },
  { chords: mk('Dm', 'C', 'G', 'Dm', 'Eb', 'D', 'A', 'A'), lead: HC, who: 'aaaaaaaa', run: true, march: true },
];
CH.F = { r: 5, q: 'M' }; CH.Em = { r: 4, q: 'm' }; CH.Bm = { r: 11, q: 'm' }; CH.E = { r: 4, q: 'M' }; CH.Am = { r: 9, q: 'm' };
TRI.p5 = [0, 7, 12]; CH.D5 = { r: 2, q: 'p5' }; CH.C5 = { r: 0, q: 'p5' }; CH.G5 = { r: 7, q: 'p5' }; CH.A5 = { r: 9, q: 'p5' }; CH.F5 = { r: 5, q: 'p5' };   // tema akor eşlemesi için (v141 bloğu da aynılarını kullanır)
TRI.d7 = [0, 4, 7, 10]; CH.A7 = { r: 9, q: 'd7' };   // v305 Colosseum
// Segovia: B bölümü (si 1) kendi eşlemesiyle (pcB/chB), diğer temalarda bütün bölümler aynı eşlemede
const SEC_VIP = MZ ? SECTIONS.map((sec, si) => { const B = si === 1 && MZ.chB, CHM = B ? MZ.chB : MZ.ch, PCM = B ? MZ.pcB : MZ.pc; return { ...sec,
  chords: sec.chords.map((c) => { const ad = Object.keys(CH).find((k) => CH[k] === c); return CH[CHM[ad] || ad]; }),
  lead: sec.lead.map((bar) => bar.map(([st, m, l]) => [st, diziye(m, PCM), l])) }; }) : null;
// v141: kullanıcı B bölümündeki Frig-dominant geçişi (bII akoru Mib, yükseltilmiş 3., Sib b9) sevmedi ("12–16. saniye").
// Ezgiler aynı kalır; Mib -> Mi, Sib -> Si (Sib akorlu ölçüler hariç), akorlar Eb -> Em, B bölümünde Bb -> Bm. Böylece müzik baştan sona aydınlık Dorian/Miksolidyen.
{
  const ad = (c) => Object.keys(CH).find((k) => CH[k] === c);
  SECTIONS.forEach((sec, si) => {
    sec.chords = sec.chords.map((c) => (ad(c) === 'Eb' ? CH.Em : ad(c) === 'Bb' && si === 1 ? CH.Bm : c));
    sec.lead = sec.lead.map((bar, bi) => bar.map(([st, m, l]) => {
      const pc = ((m % 12) + 12) % 12, bb = ad(sec.chords[bi]) === 'Bb';
      return [st, pc === 3 ? m + 1 : pc === 10 && !bb ? m + 1 : m, l];
    }));
  });
}
TRI.d7 = [0, 4, 7, 10];
if (!CH.A7) CH.A7 = { r: 9, q: 'd7' };
if (!CH.Am) CH.Am = { r: 9, q: 'm' };
if (!CH.F) CH.F = { r: 5, q: 'M' };
// v270 menü (klasik): cümle sonlarında ölçü ortası akor; A'nın ikinci yarısı ilkini tekrar etmesin; 2. turda birkaç ölçü başka akor (tekrar hissi azalsın)
const YARIM = { 0: { 3: 'F', 6: 'Am' }, 1: { 1: 'G', 3: 'Am', 7: 'A7' } };   // A: 4. ölçü Dm->F, 7. ölçü C->Am; B: 2. ölçü Em->G, 4. ölçü C->Am, 8. ölçü A->A7
const FARKLI = { 0: { 4: 'F', 6: ['Am', 'F'] } };
const FARKLI2 = { 0: { 2: 'Em' }, 1: { 2: 'Bm', 4: 'Em' } };
let menuTur2 = 0;
function menuAkorAd(si, bi, h) {
  let o = h ? (YARIM[si] || {})[bi] || null : null;
  const f = (menuTur2 % 2 === 0 ? (FARKLI2[si] || {})[bi] : undefined) || (FARKLI[si] || {})[bi];
  if (f) o = Array.isArray(f) ? f[h] : f;
  return o;
}
const SEC_START = [];
let TOTAL_BARS = 0;
for (const s of SECTIONS) { SEC_START.push(TOTAL_BARS); TOTAL_BARS += s.chords.length; }   // 32 ölçü = ~1 dk
const MENU_BARS = 16;    // menü yalnızca A + B bölümünü döndürür
const XF = 2.4;          // seviye geçişi çapraz solma süresi (sn)
const MAX_TIER = 3;      // katman tablosu (LV) 0..3; daha yüksek seviyeler ek enerji (ex) + tempo + ton kaydırır
const MAX_LVL = 99;      // setLevel üst sınırı (sonsuz mod güvenliği)
const MAX_OSC = 64;      // aynı anda canlı kısa ömürlü osilatör / kaynak sınırı (mobil CPU)
const MAX_V = 52;        // örnek sesleri için ses sayısı sınırı (öncelik düşük olanlar 38'de susar)
// Seviye başına ton (yarım ses) ve tempo (+3 BPM / seviye, 7. seviyede sınır)
const KEY = [0, 0, 2, 3, 4, 5, 5, 6];
const keyOf = (n) => KEY[Math.min(n, KEY.length - 1)];
const bpmOf = (n) => BASE_BPM + 3 * Math.min(n, 7);
// Mahkeme derecesi: Forum (sabah) hafif, harp ağırlıklı / Bazilika tef + alkışlı / Senato shaker + psaltery ışıltılı / Pantheon en büyük
// fd: çerçeve davulu, dar: darbuka, psal: psaltery ışıltı, lyre: folk harp eşlik, rec: blok flüt, brs: fanfar gücü
const LV = [
  { fd: 0.7, dar: 0.3,  clap: 0,   fcym: 0.5, psal: 0,   tamb: 0,   shk: 0,   lyre: 1,   rec: 0.8, brs: 0,   pad: 1,   send: 0.26, fb: 0.24, dlf: 2400 },
  { fd: 1,   dar: 0.6,  clap: 0.8, fcym: 0.7, psal: 0,   tamb: 0.6, shk: 0,   lyre: 1,   rec: 1,   brs: 0.3, pad: 1,   send: 0.22, fb: 0.22, dlf: 2600 },
  { fd: 1,   dar: 0.85, clap: 1,   fcym: 0.8, psal: 0.5, tamb: 0.85, shk: 0.6, lyre: 0.9, rec: 1,   brs: 1,   pad: 0.9, send: 0.22, fb: 0.24, dlf: 2800 },
  { fd: 1,   dar: 1,    clap: 1,   fcym: 1,   psal: 1,   tamb: 1,   shk: 1,   lyre: 1,   rec: 1,   brs: 1.1, pad: 1,   send: 0.24, fb: 0.26, dlf: 3000 },
];
const RAMPED = ['fd', 'dar', 'clap', 'fcym', 'psal', 'tamb', 'shk', 'lyre', 'rec', 'brs', 'pad', 'send', 'fb', 'dlf'];
// Örnek ses seviyeleri (normalize edilmiş MP3'lere çarpan; yedek sentezle yaklaşık aynı genel ses)
const G = { hc: 0.42, harp: 0.5, rec: 0.44, bass: 0.5, psal: 0.3, pad: 0.32, doum: 0.34, tek: 0.2, dar: 0.27, tamb: 0.13, clap: 0.18, shk: 0.14, fc: 0.1 };

let ctx = null, fade = null, bus = null, master = null;
let isonNodes = [], isonG = null;
let timer = null, nextT = 0, step = 0, bar = 0, loopN = 0;
let level = 0;       // istenen (bekleyen) seviye - setLevel yazar
let curLevel = 0;    // çalan seviye - yalnızca ölçü başında güncellenir
let tier = 0, ex = 0;   // tier: katman tablosu satırı (0..3); ex: 3. seviyenin üstündeki ek enerji (0..1)
let live = 0;        // canlı kısa ömürlü osilatör / kaynak sayısı
let fanOn = false, fanV = 0;   // bu ölçüde fanfar var mı (ilk yarıda ezgi susar)
let bassBus = null, dfade = null, dryBus = null, sendG = null, fbG = null, dlyLp = null, mainLp = null, bassNodes = [];
// Tehlike (0..1): hedef + yumuşatılmış değer (ctx.currentTime ile; duraklatılınca donar)
let tensTarget = 0, tens = 0, tensT = 0;
const T_UP = 0.65, T_DOWN = 1.3;   // zaman sabitleri (sn): ~1.5 sn'de yükselir, ~3 sn'de gevşer
const LP_LO = 11000, LP_HI = 15000;  // ana alçak geçiren: sakin -> gergin (parlaklık artar). v270: 5200/8000'den açıldı (ölçüm: 10 kHz üstü neredeyse yoktu, müzik boğuktu)
const TRIM = 0.08;                 // gergin müzikte genel seviye payı
const R = {};        // katman rampaları: ad -> {v0, v1, t0, t1}
let muted = false, running = false, paused = false;
let sfxMuted = false, hidden = false, mode = 'game';   // mode: 'menu' | 'game'
// Test: adreste ?sessiz=flut,isilti,zil,tef,shaker,klavsen,harp,bas,zemin -> o çalgılar susar (tiz sesin kaynağını kulakla bulmak için)
const SESSIZ = (() => { try { return new Set((new URLSearchParams(location.search).get('sessiz') || '').split(',').map((x) => x.trim()).filter(Boolean)); } catch (_) { return new Set(); } })();
let recBus = null;          // menü flütü yumuşatma zinciri (oturum başına)
const REC_MENU_K = 0.85;    // menüde flüt seviyesi (~-1,4 dB)
let wetIn = null, duckG = null, holdG = null, sfxIn = null, sfxMaster = null, menuTm = null;
const LS_SFX = 'lexstack.sfx';
const MUSIC_GAIN = 0.12;   // müzik veriyolu
const SFX_GAIN = 0.5;      // efekt veriyolu (müzikten belirgin yüksek; hepsi aynı sınırlayıcıdan geçer)
const GAME_VOL = 2.8;      // v270: oyun müziği +9 dB (ölçüm: müzik -33 LUFS, efektlerin ~16 dB altında kalıyordu; hedef ~7 dB altı)
const MENU_VOL = 10.2;       // menü müziği seviyesi (fade düğümü; kullanıcı müzik sesi master'da, buradan bağımsız). Menü örnekleri sessiz kaydı için yükseltilmiş
// Menü: 16 ölçülük büyük yay (açılış seyrek/yumuşak -> ortası dolgun -> dönüşten önce hafif çekilme) ve ölçü başına katman girişleri / çıkışları
const ARC = [[0, 0.56], [3, 0.64], [4, 0.7], [7, 0.82], [8, 0.9], [10, 1], [12.5, 1.06], [14, 0.92], [16, 0.58]];   // ölçü konumu -> genlik çarpanı (16 = 0. ölçü: kesintisiz)
const ML = {
  bass: [0.4, 0, 0.8, 0.9, 0.9, 0.7, 0.9, 0.9, 1, 1, 0.8, 0.9, 1, 1, 0.7, 0.4],
  fd:   [0.8, 0.45, 0.7, 0.8, 0.8, 0.6, 0.85, 0.8, 1, 1, 0.9, 1, 1, 1, 0.75, 0.3],
  tek:  [0, 0, 0.5, 0.7, 0.7, 0, 0.8, 0.7, 0.9, 0.9, 0.8, 0.9, 0.9, 0.9, 0, 0],
  tamb: [0, 0, 0, 0, 0, 0, 0.5, 0.7, 0.8, 0.9, 0.8, 0.9, 1, 1, 0.4, 0],
  shk:  [0, 0, 0, 0, 0, 0, 0, 0.4, 0.5, 0.6, 0.6, 0.7, 0.7, 0.7, 0, 0],
  hc:   [0, 0, 0, 0.7, 0.8, 0.6, 0, 0.8, 1, 0.9, 1, 1, 1, 1, 0.6, 0.5],
  spk:  [0, 0, 0.3, 0.5, 0.5, 0.4, 0.6, 0.7, 0.8, 0.8, 0.8, 0.9, 1, 1, 0.5, 0.6],
  rec:  [0.9, 0.9, 1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0.9, 0.9, 0, 0.55],   // 7. ve 14. ölçüde flüt susar (harp ezgiyi alır)
};
let menuDyn = 1;
// v270: oyunda da dinamik: 32 ölçülük döngü yayı (A sade -> B kabarır -> A' tam -> C doruk, dönüşte yumuşar) x 4 ölçülük cümle nefesi x vuruş vurgusu
const GARC = [[0, 0.86], [4, 0.9], [8, 0.98], [12, 1.02], [16, 0.96], [20, 1.04], [24, 1.06], [28, 1.12], [31, 1.14], [32, 0.86]];
let gameDyn = 1;
function gameLevel(pos, s) {
  let a = GARC[GARC.length - 1][1];
  for (let i = 1; i < GARC.length; i++) if (pos <= GARC[i][0]) { const p = GARC[i - 1], q = GARC[i]; a = p[1] + (q[1] - p[1]) * (pos - p[0]) / (q[0] - p[0]); break; }
  return a * (0.9 + 0.18 * Math.sin(Math.PI * ((pos % 4) / 4))) * (s % 4 === 0 ? 1.06 : s % 2 === 1 ? 0.94 : 1);
}           // menü: o adımdaki yay x cümle nefesi çarpanı (sPlay'de menüde uygulanır)
try { muted = localStorage.getItem(LS_KEY) === 'off'; } catch (_) { muted = false; }
try { sfxMuted = localStorage.getItem(LS_SFX) === 'off'; } catch (_) { sfxMuted = false; }

function build() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  // büyük tampon: cızırtıya karşı. v110: düşük bellekli cihazda 24 kHz (örnekler 32 kHz kayıt; çözülmüş PCM ve yankı/işlem yükü yarıya iner)
  // v289: örnekler 32 kHz kayıt: bütün cihazlarda ses motoru 32 kHz (48 kHz'e göre ~1/3 az işlem, duyulan içerik aynı). Zayıf telefonda ayrıca 2 kat tampon (~43 ms; v292: 85 ms oyunda sesleri geç duyuruyordu): kesinti (cızırtı/takılma) olmasın
  const opt = { latencyHint: 'playback', sampleRate: 32000 }; if (window.__lsAzBellek) { opt.sampleRate = 24000; opt.latencyHint = 0.043; }
  try { ctx = new AC(opt); } catch (_) { try { ctx = new AC({ latencyHint: 'playback' }); } catch (__) { ctx = new AC(); } }
  master = ctx.createGain(); master.gain.value = muted ? 0 : MUSIC_GAIN;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = LP_LO; lp.Q.value = 0.4; mainLp = lp;
  // sınırlayıcı: müzik + efekt üst üste binince kırpılma (cızırtı) olmasın
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -6; lim.knee.value = 6; lim.ratio.value = 12; lim.attack.value = 0.003; lim.release.value = 0.2;
  duckG = ctx.createGain(); holdG = ctx.createGain();   // duckG: büyük efektlerde müziği kıs; holdG: duraklatma
  // Telefon hoparlörü için ton dengesi: 150–300 Hz çamurunu azalt, 2.5 kHz üstüne parlaklık/varlık ekle
  const eqLo = ctx.createBiquadFilter(); eqLo.type = 'peaking'; eqLo.frequency.value = 230; eqLo.Q.value = 0.9; eqLo.gain.value = -3;
  const eqHi = ctx.createBiquadFilter(); eqHi.type = 'highshelf'; eqHi.frequency.value = 2500; eqHi.gain.value = 4;
  lp.connect(eqLo); eqLo.connect(eqHi); eqHi.connect(duckG); duckG.connect(holdG); holdG.connect(master); master.connect(lim); lim.connect(ctx.destination);
  buildSfxBus(lim);
  fade = null;
  bus = ctx.createGain();
  bus.connect(lp);
  dryBus = ctx.createGain(); dryBus.connect(lp);   // davul: yankı göndermeden
  // basit geri beslemeli gecikme = oda yankısı
  const dly = ctx.createDelay(1); dly.delayTime.value = 0.24;   // ~sekizlik nota (124 BPM)
  const fb = ctx.createGain(); fb.gain.value = 0.3;
  const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 1800;
  const dhp = ctx.createBiquadFilter(); dhp.type = 'highpass'; dhp.frequency.value = 350; // geri beslemede çamurlaşmayı önler
  const send = ctx.createGain(); send.gain.value = 0.35;
  bus.connect(send); send.connect(dly); dly.connect(dlp); dlp.connect(dhp); dhp.connect(fb); fb.connect(dly); dlp.connect(lp);
  sendG = send; fbG = fb; dlyLp = dlp;
  // hafif oda yankısı (üretilmiş, karanlık, çift kanallı dürtü yanıtı ~1.2 sn): örnekler daha "odada" duyulsun
  try {
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.2 * IR_K), ir = ctx.createBuffer(2, len, sr), pre = Math.floor(sr * 0.012);
    const zarf = new Float32Array(len);   // v282: sönüm eğrisi iki kanal için bir kez hesaplanır (açılışta ana iş parçacığı)
    for (let i = pre; i < len; i++) zarf[i] = Math.pow(1 - (i - pre) * IR_K / (len - pre), 3.2) * irSon(i, len);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lpv = 0;
      for (let i = pre; i < len; i++) { lpv += ((Math.random() * 2 - 1) - lpv) * 0.4; d[i] = lpv * zarf[i]; }
    }
    const cv = ctx.createConvolver(); cv.buffer = ir;
    const rs = ctx.createGain(); rs.gain.value = 0.2;
    const rd = ctx.createGain(); rd.gain.value = 0.05;
    const rlp = ctx.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 4200;
    bus.connect(rs); dryBus.connect(rd); rs.connect(cv); rd.connect(cv); cv.connect(rlp); rlp.connect(lp);
  } catch (_) { /* yankısız devam */ }
  if (!document.documentElement.classList.contains('ac-yuk')) setTimeout(loadSamples, 60);   // v291: yükleme ekranında sırası gelince (yukle)
  //   // açılışı bloklama: örnekler arka planda yüklenir
  return true;
}
// Menü stereo yankısı: yalnızca menüde açılır. Girişler tek kanala indirilir (explicit mono) -> iki kanallı dürtü yanıtı sol/sağ'ı
// birbirinden bağımsız (ilintisiz) yansımalarla doldurur: genişlik artar, tek kanala toplanınca renklenme / faz iptali olmaz.
let mrevB = null, mrevD = null, mrevOn = true;
const IR_K = window.__lsAzBellek ? 0.6 : 1;   // v289: zayıf telefonda yankı kuyruğu kısa (sonu yumuşak söner)
const irSon = (i, len) => (IR_K === 1 ? 1 : Math.min(1, (len - i) / (len * 0.25)));
function ensureMenuRev() {
  if (mrevB || !ctx || !bus) return;
  try {
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.7 * IR_K), ir = ctx.createBuffer(2, len, sr);
    const tapsL = [0.013, 0.027, 0.043, 0.061, 0.088], tapsR = [0.019, 0.033, 0.051, 0.074, 0.097];   // sol / sağ farklı erken yansımalar
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch), i0 = Math.floor(sr * 0.02); let lpv = 0;
      // v282: üstel eğriler her örnekte Math.exp yerine çarparak ilerler (aynı eğri)
      let e1 = Math.exp(-4.4 * IR_K * i0 / len), e2 = Math.exp(-i0 / (sr * 0.03)); const k1 = Math.exp(-4.4 * IR_K / len), k2 = Math.exp(-1 / (sr * 0.03));
      for (let i = i0; i < len; i++, e1 *= k1, e2 *= k2) {
        const x = i / len;
        lpv += ((Math.random() * 2 - 1) - lpv) * (0.5 - 0.38 * Math.min(1, x * 1.8));
        d[i] = lpv * e1 * (1 - e2) * 0.5 * irSon(i, len);
      }
      (ch ? tapsR : tapsL).forEach((tp, k) => { const i = Math.floor(sr * tp); if (i < len) d[i] += (k % 2 ? -1 : 1) * 0.5 * Math.pow(0.8, k); });
    }
    const cv = ctx.createConvolver(); cv.buffer = ir;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 260;
    const rl = ctx.createBiquadFilter(); rl.type = 'lowpass'; rl.frequency.value = 4800;
    const mk1 = () => { const g = ctx.createGain(); g.gain.value = 0; g.channelCount = 1; g.channelCountMode = 'explicit'; g.channelInterpretation = 'speakers'; return g; };
    mrevB = mk1(); mrevD = mk1();
    bus.connect(mrevB); dryBus.connect(mrevD); mrevB.connect(cv); mrevD.connect(cv); cv.connect(hp); hp.connect(rl); rl.connect(mainLp);
  } catch (_) { mrevB = mrevD = null; }
}
function menuRev(on) {
  if (!ctx) return;
  // v289: zayıf telefonda (tek hoparlör) oyun sırasında ikinci müzik yankısı tamamen bağlantısız: yankılar ses işinin ~yarısıydı
  if (window.__lsAzBellek) {
    if (!on) { if (mrevB && mrevOn) { mrevOn = false; try { bus.disconnect(mrevB); dryBus.disconnect(mrevD); } catch (_) { /* yoksay */ } } return; }
    if (mrevB && !mrevOn) { mrevOn = true; bus.connect(mrevB); dryBus.connect(mrevD); }
  }
  ensureMenuRev();   // v270: oyunda da kullanılır (düşük gönderim)
  if (!mrevB) return;
  const t = ctx.currentTime;
  mrevB.gain.setTargetAtTime(on ? ((MZ && MZ.yanki) || 0.34) : 0.12, t, 0.3); mrevD.gain.setTargetAtTime(on ? 0.1 : 0.04, t, 0.3);   // v270: oyunda da düşük gönderimle (stereo genişlik)
}
// Efekt veriyolu: yumuşak sınırlama (tanh) + kısa oda yankısı + kendi seviyesi
function buildSfxBus(lim) {
  sfxIn = ctx.createGain(); sfxIn.gain.value = 1;
  const sh = ctx.createWaveShaper(), n = 1024, k = 1.7, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); }
  sh.curve = c; sh.oversample = '2x';
  sfxMaster = ctx.createGain(); sfxMaster.gain.value = sfxMuted ? 0 : SFX_GAIN;
  sfxIn.connect(sh); sh.connect(sfxMaster); sfxMaster.connect(lim);
  // Ortak taş salon yankısı (tek ConvolverNode, dürtü yanıtı bir kez üretilir): efektler sfx.js'te kendi "wet" gönderimini
  // bu girişe bağlar (wetIn); hareket/dönüş ~0, çan/gong yüksek. Çıkış doğrudan efekt ana kanalına (limiter öncesi) gider.
  try {
    const sr = ctx.sampleRate, len = Math.floor(sr * 1.5 * IR_K), pre = Math.floor(sr * 0.014), ir = ctx.createBuffer(2, len, sr);
    const tapsL = [0.011, 0.023, 0.037, 0.052], tapsR = [0.017, 0.029, 0.044, 0.061];   // erken yansımalar
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let lpv = 0;
      let e1 = 1, e2 = 1; const k1 = Math.exp(-5.2 * IR_K / (len - pre)), k2 = Math.exp(-90 * IR_K / (len - pre));   // v282: aynı üstel eğriler, çarparak
      for (let i = pre; i < len; i++, e1 *= k1, e2 *= k2) {
        const x = (i - pre) / (len - pre), k = 0.55 - 0.4 * Math.min(1, x * 1.6);   // zamanla kararan (daha yumuşak) süzgeç
        lpv += ((Math.random() * 2 - 1) - lpv) * k;
        d[i] = lpv * e1 * (1 - e2) * irSon(i, len);
      }
      for (const tp of (ch ? tapsR : tapsL)) { const i = Math.floor(sr * tp); if (i < len) d[i] += (Math.random() < 0.5 ? -1 : 1) * 0.5; }
    }
    // enerji normalizasyonu: her frekansta ~birim kazanç (convolver.normalize kapalı), wet payı gönderim kazancı kadar olur
    let en = 0; for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) en += d[i] * d[i]; }
    const nk = 1 / Math.sqrt(en / 2 || 1);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] *= nk; }
    const cv = ctx.createConvolver(); cv.normalize = false; cv.buffer = ir;
    wetIn = ctx.createGain(); wetIn.gain.value = 1;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 220;      // wet'te alçak çamur olmasın
    const rlp = ctx.createBiquadFilter(); rlp.type = 'lowpass'; rlp.frequency.value = 5200;
    wetIn.connect(hp); hp.connect(cv); cv.connect(rlp); rlp.connect(sfxMaster);
  } catch (_) { wetIn = null; }
}

// Oturum: her müzik başlangıcı (menü / oyun) kendi solma düğümlerini alır; eskisi ~1 sn'de söner (çapraz solma)
function newSession(target, inDur) {
  const t = ctx.currentTime;
  const old = { fade, dfade, bass: bassBus, nodes: bassNodes };
  for (const f of [old.fade, old.dfade]) if (f) {
    f.gain.cancelScheduledValues(t); f.gain.setValueAtTime(Math.max(f.gain.value, 0.0001), t);
    f.gain.linearRampToValueAtTime(0.0001, t + inDur);
  }
  fade = ctx.createGain(); fade.gain.setValueAtTime(0.0001, t); fade.gain.linearRampToValueAtTime(target, t + inDur);
  fade.connect(bus);                      // melodi + bas: yankı gönderimi var
  dfade = ctx.createGain(); dfade.gain.setValueAtTime(0.0001, t); dfade.gain.linearRampToValueAtTime(target, t + inDur);
  dfade.connect(dryBus);                  // davul: yankısız (kuru) yol
  // bas zinciri: 75 Hz altı kes (telefonda boğuk uğultu yapmasın) + 2.-3. harmonik bölgesine hafif vurgu + alçak geçiren
  bassBus = ctx.createGain(); bassBus.gain.value = 1;
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 75; hp.Q.value = 0.6;
  const pk = ctx.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 260; pk.Q.value = 0.9; pk.gain.value = 3.5;
  const bl = ctx.createBiquadFilter(); bl.type = 'lowpass'; bl.frequency.value = 2200; bl.Q.value = 0.5;
  bassBus.connect(hp); hp.connect(pk); pk.connect(bl); bl.connect(fade);
  bassNodes = [hp, pk, bl];
  // menü flütü: tizi törpüle (ana çıkıştaki +4 dB tiz rafını flütte geri al, 2,5-3 kHz "tırmalama" bölgesini hafif oy), alçak geçiren yok: nefes / çıtırtı korunur
  recBus = ctx.createGain(); recBus.gain.value = 1;
  const rpk = ctx.createBiquadFilter(); rpk.type = 'peaking'; rpk.frequency.value = 2800; rpk.Q.value = 0.8; rpk.gain.value = -4;
  const rhs = ctx.createBiquadFilter(); rhs.type = 'highshelf'; rhs.frequency.value = 5000; rhs.gain.value = -3;
  recBus.connect(rpk); rpk.connect(rhs); rhs.connect(fade);
  // v136: ison (Constantinopolis menüsü): sürekli pes Re (D3 + yumuşak D2), testere -> alçak geçiren (insan sesi / ney gövdesi gibi), yavaş titreşim; oturumla solar
  for (const o of isonNodes) try { o.stop(t + inDur + 0.2); } catch (_) { /* yoksay */ }
  isonNodes = [];
  isonG = null;
  if (VIP_MUZ && MZ.ison) {
    const ig = ctx.createGain(); ig.gain.setValueAtTime(0.0001, t); ig.gain.linearRampToValueAtTime(mode === 'menu' ? 0.05 : 0.0001, t + 2.5); isonG = ig;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 620; lp.Q.value = 0.7;
    const fm = ctx.createBiquadFilter(); fm.type = 'peaking'; fm.frequency.value = 420; fm.Q.value = 1.2; fm.gain.value = 4;   // "o" sesli harfi gibi gövde
    lp.connect(fm); fm.connect(ig); ig.connect(fade);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.21; lg.gain.value = 1.6;   // ~±1,6 Hz: canlı ses titreşimi
    lfo.connect(lg);
    const f0 = MZ.ison;
    for (const [f, ty, g] of [[f0, 'sawtooth', 0.55], [f0 * 1.003, 'sawtooth', 0.35], [f0 / 2, 'sine', 0.6]]) {
      const o = ctx.createOscillator(), og = ctx.createGain(); o.type = ty; o.frequency.value = f; og.gain.value = g;
      lg.connect(o.frequency); o.connect(og); og.connect(lp); o.start(t); isonNodes.push(o);
    }
    lfo.start(t); isonNodes.push(lfo);
  }
  // v172 Atlantis menüsü: dalga uğultusu (pes süzülmüş gürültü, ~12 sn'de bir kabarıp çekilir, sol/sağ ayrı); oturumla solar (isonNodes ile durdurulur)
  if (VIP_MUZ && MZ.su && mode === 'menu' && !SESSIZ.has('su')) {
    const sr = ctx.sampleRate, nb = ctx.createBuffer(2, sr * 4, sr);
    for (let ch = 0; ch < 2; ch++) { const d = nb.getChannelData(ch); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.985 + (Math.random() * 2 - 1) * 0.12; d[i] = b; } }
    const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; lp.Q.value = 0.5;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03, t + 3);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.083; lg.gain.value = 0.022;   // kabarma
    const lfo2 = ctx.createOscillator(), lg2 = ctx.createGain(); lfo2.frequency.value = 0.05; lg2.gain.value = 160;   // dalga tepesinde biraz parlar
    lfo.connect(lg); lg.connect(g.gain); lfo2.connect(lg2); lg2.connect(lp.frequency);
    src.connect(lp); lp.connect(g); g.connect(fade);
    src.start(t); lfo.start(t); lfo2.start(t); isonNodes.push(src, lfo, lfo2);
  }
  // v187 Petra menüsü: çöl rüzgârı (kayalıklarda uğuldayan esinti): bant geçiren gürültü, merkez frekansı ve şiddeti çok yavaş dolaşır; sol/sağ ayrı
  if (VIP_MUZ && MZ.ruzgar && mode === 'menu' && !SESSIZ.has('ruzgar')) {
    const sr = ctx.sampleRate, nb = ctx.createBuffer(2, sr * 5, sr);
    for (let ch = 0; ch < 2; ch++) { const d = nb.getChannelData(ch); let b = 0; for (let i = 0; i < d.length; i++) { b = b * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = b; } }
    const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 3.2;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.022, t + 4);
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.061; lg.gain.value = 0.016;   // esinti kabarır, diner (~16 sn)
    const lfo2 = ctx.createOscillator(), lg2 = ctx.createGain(); lfo2.frequency.value = 0.037; lg2.gain.value = 260;   // uğultunun perdesi yavaşça dolaşır
    const lfo3 = ctx.createOscillator(), lg3 = ctx.createGain(); lfo3.frequency.value = 0.13; lg3.gain.value = 70;
    lfo.connect(lg); lg.connect(g.gain); lfo2.connect(lg2); lg2.connect(bp.frequency); lfo3.connect(lg3); lg3.connect(bp.frequency);
    src.connect(bp); bp.connect(lp); lp.connect(g); g.connect(fade);
    src.start(t); lfo.start(t); lfo2.start(t); lfo3.start(t); isonNodes.push(src, lfo, lfo2, lfo3);
  }
  bassNodes.push(rpk, rhs, recBus);
  setTimeout(() => {
    try { for (const n of [old.fade, old.dfade, old.bass, ...old.nodes]) if (n) n.disconnect(); } catch (_) { /* yoksay */ }
  }, (inDur + 0.5) * 1000);
}

// ---- YEDEK SENTEZ SESLERİ (örnekler yüklenene / yüklenemezse): önceki prosedürel müzik ----
// Kısa ömürlü osilatör: sayaçlı, bitince düğümleri serbest bırakır
function osc(type, f, t0, t1, dest) {
  const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
  if (dest) o.connect(dest);
  live++;
  o.onended = () => { live--; try { o.disconnect(); } catch (_) { /* yoksay */ } };
  o.start(t0); o.stop(t1);
  return o;
}
// son osilatör bitince listedeki düğümleri bırak
const freeAfter = (o, nodes) => o.addEventListener('ended', () => { for (const n of nodes) { try { n.disconnect(); } catch (_) { /* yoksay */ } } });

// ---- LİR / KITHARA: Karplus-Strong ile önceden üretilmiş telli çalgı tamponları (N örnek uzunluğuna göre önbellek) ----
const KS = new Map();
(window.__lsSesKay = window.__lsSesKay || []).push(KS);
function ksBuf(N) {
  const key = N + '@' + ctx.sampleRate;
  let b = KS.get(key); if (b) return b;
  const sr = ctx.sampleRate, len = Math.floor(sr * 1.1), ring = new Float32Array(N);
  b = ctx.createBuffer(1, len, sr);
  const d = b.getChannelData(0), decay = Math.pow(0.001, (N + 0.5) / (sr * 1.3));   // ~1.3 sn'de -60 dB (üst sesler daha hızlı söner)
  let pv = 0, mx = 0;
  for (let i = 0; i < N; i++) { pv += (Math.random() * 2 - 1 - pv) * 0.6; ring[i] = pv; }   // yumuşatılmış mızrap vuruşu
  for (let n = 0, i = 0; n < len; n++) {
    const a = ring[i], c = ring[(i + 1) % N];
    d[n] = a; ring[i] = decay * 0.5 * (a + c); i = (i + 1) % N;
    const v = Math.abs(a); if (v > mx) mx = v;
  }
  const k = mx > 0 ? 1 / mx : 1;
  for (let n = 0; n < len; n++) d[n] *= k;
  KS.set(key, b);
  return b;
}
function lyre(t, midi, vel) {
  if (vel < 0.02 || live > MAX_OSC - 4) return;
  const f = hz(midi), sr = ctx.sampleRate, N = Math.max(2, Math.round(sr / f - 0.5));
  const src = ctx.createBufferSource(); src.buffer = ksBuf(N);
  src.playbackRate.value = f / (sr / (N + 0.5));   // ince ayar (tamsayı gecikme hatasını telafi)
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(5200, f * 9); lp.Q.value = 0.3;
  const g = ctx.createGain(), peak = 0.17 * vel;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.002);
  g.gain.exponentialRampToValueAtTime(peak * 0.35, t + 0.22); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
  src.connect(lp); lp.connect(g); g.connect(fade);
  live++;
  src.onended = () => { live--; try { src.disconnect(); lp.disconnect(); g.disconnect(); } catch (_) { /* yoksay */ } };
  src.start(t); src.stop(t + 1.05);
}

// ---- GİTAR (Segovia menüsü): naylon telli gitar = Karplus-Strong tel + gövde rezonansı (iki tepe) + yumuşak alçak geçiren ----
function gitar(t, midi, vel, dur) {
  if (SESSIZ.has('gitar') || vel < 0.02 || live > MAX_OSC - 6) return;
  const f = hz(midi), sr = ctx.sampleRate, N = Math.max(2, Math.round(sr / f - 0.5)), son = t + Math.min(1.05, Math.max(0.4, dur || 1));
  const src = ctx.createBufferSource(); src.buffer = ksBuf(N);
  src.playbackRate.value = f / (sr / (N + 0.5));
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(3600, f * 6); lp.Q.value = 0.5;
  const b1 = ctx.createBiquadFilter(); b1.type = 'peaking'; b1.frequency.value = 110; b1.Q.value = 1.4; b1.gain.value = 7;
  const b2 = ctx.createBiquadFilter(); b2.type = 'peaking'; b2.frequency.value = 240; b2.Q.value = 1.2; b2.gain.value = 4;
  const g = ctx.createGain(), peak = 0.2 * vel;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.003);
  g.gain.exponentialRampToValueAtTime(peak * 0.45, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, son);
  src.connect(lp); lp.connect(b1); b1.connect(b2); b2.connect(g); g.connect(fade);
  live++;
  src.onended = () => { live--; try { src.disconnect(); lp.disconnect(); b1.disconnect(); b2.disconnect(); g.disconnect(); } catch (_) { /* yoksay */ } };
  src.start(t); src.stop(son + 0.03);
}
// tarama: akor gitar aralığında (Re3 civarı) 5 tel; aşağı (pesten tize) ya da yukarı (tizden pese, en pes tel yok), teller arası ~14 ms
function tara(t, c, key, yukari, vel) {
  const tri = TRI[c.q], kok = wrapTo(c.r + key, 45), tel = [kok, kok + 7, kok + 12, kok + 12 + tri[1], kok + 19];
  const sira = yukari ? tel.slice(1).reverse() : tel;
  sira.forEach((m, i) => gitar(t + i * 0.014, m, vel * (yukari ? 0.8 : 1) * (1 - i * 0.05), 1.0));
}

// ---- AULOS: çift kamışlı, genizsel (testere + kare, ~1.1 / 1.6 kHz formant), hafif vibrato, kısa staccato ----
function aulos(t, midi, dur, vel) {
  if (vel < 0.02 || live > MAX_OSC - 8) return;
  const f = hz(midi), end = t + Math.max(0.12, dur);
  const g = ctx.createGain(), mix = ctx.createGain(), lp = ctx.createBiquadFilter();
  const b1 = ctx.createBiquadFilter(), b2 = ctx.createBiquadFilter(), gb2 = ctx.createGain(), gd = ctx.createGain();
  b1.type = 'bandpass'; b1.frequency.value = 1150; b1.Q.value = 2;
  b2.type = 'bandpass'; b2.frequency.value = 1650; b2.Q.value = 2.4; gb2.gain.value = 0.7;
  lp.type = 'lowpass'; lp.frequency.value = 3000; lp.Q.value = 0.3; gd.gain.value = 0.3;
  mix.connect(b1); b1.connect(g);
  mix.connect(b2); b2.connect(gb2); gb2.connect(g);
  mix.connect(lp); lp.connect(gd); gd.connect(g);
  const peak = 0.3 * vel;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.02);
  g.gain.exponentialRampToValueAtTime(peak * 0.7, t + 0.09);
  g.gain.setValueAtTime(peak * 0.7, end); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.06);
  const ga = ctx.createGain(), gc = ctx.createGain(); ga.gain.value = 0.6; gc.gain.value = 0.45;
  const o1 = osc('sawtooth', f, t, end + 0.09, ga), o2 = osc('square', f, t, end + 0.09, gc);
  o2.detune.value = 8;
  ga.connect(mix); gc.connect(mix);
  const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(11, t + 0.2);   // vibrato (sent) gecikmeli girer
  const l = osc('sine', 5.3, t, end + 0.08, lg);
  lg.connect(o1.detune); lg.connect(o2.detune);
  g.connect(fade);
  nz(t, 'bandpass', 2600, 3, 0.05, 0.012 * vel, fade);   // nefes "çıt"ı
  freeAfter(o2, [g, mix, lp, b1, b2, gb2, gd, ga, gc, lg]); void l;
}

// ---- CORNU / BUCCINA: iki hafif akortsuz testere + alçak geçiren "şişme" ----
function brass(t, midi, dur, vel) {
  if (vel < 0.02 || live > MAX_OSC - 8) return;
  const f = hz(midi), end = t + Math.max(0.1, dur);
  const g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 0.7;
  lp.frequency.setValueAtTime(f * 1.3, t); lp.frequency.exponentialRampToValueAtTime(Math.min(3000, f * 5), t + 0.09);
  const peak = 0.075 * vel;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.035);
  g.gain.setValueAtTime(peak * 0.9, end); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.1);
  const g3 = ctx.createGain(); g3.gain.value = 0.6;
  const a = osc('sawtooth', f, t, end + 0.13, lp), c = osc('sawtooth', f, t, end + 0.13, lp), d = osc('triangle', f, t, end + 0.13, g3);
  a.detune.value = -6; c.detune.value = 6;
  g3.connect(lp); lp.connect(g); g.connect(fade);
  freeAfter(d, [g, lp, g3]); void a; void c;
}

// Yumuşak ışıltılı zemin: aulos "ison" (boş beşli) gibi, çok alçak seviye
function pad(t, midi, dur, k) {
  if (k < 0.02 || live > MAX_OSC - 6) return;
  const g = ctx.createGain(), f = hz(midi);
  const peak = 0.028 * k;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.25);
  g.gain.setValueAtTime(peak, t + dur - 0.15); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.5);
  [-6, 6].forEach((d, i) => {
    const o = osc(i ? 'sine' : 'triangle', f, t, t + dur + 0.6, g); o.detune.value = d;
    if (i) freeAfter(o, [g]);
  });
  g.connect(fade);
}

// Bas: kısa, tıkırtılı (alçalan filtre), telefon hoparlörü için 80 Hz altına inmez
function bassNote(t, midi, dur, vol) {
  if (vol < 0.02 || live > MAX_OSC - 4) return;
  const f = hz(midi), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  lp.type = 'lowpass'; lp.Q.value = 1.1;
  lp.frequency.setValueAtTime(Math.min(1400, f * 9), t); lp.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.1);
  const peak = 0.2 * vol, d = Math.max(0.1, dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + 0.006);
  g.gain.exponentialRampToValueAtTime(peak * 0.45, t + d * 0.5);
  g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.05);
  const g2 = ctx.createGain(); g2.gain.value = 0.3;
  osc('sine', f, t, t + d + 0.1, lp);
  const o2 = osc('sawtooth', f, t, t + d + 0.1, g2);
  g2.connect(lp); lp.connect(g); g.connect(bassBus);
  freeAfter(o2, [g, lp, g2]);
}

// ---- Perküsyon: gürültü + osilatör, hepsi kısa ve yumuşak ----
function nz(t, type, f, q, dur, v, dest) {
  const n = ctx.createBufferSource(); n.buffer = noiseBuffer();
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(fl); fl.connect(g); g.connect(dest);
  n.onended = () => { try { n.disconnect(); fl.disconnect(); g.disconnect(); } catch (_) { /* yoksay */ } };
  n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.03);
}
// tef / tympanon: alçak "dum" (derin vuruş) ve deri "tak" (kenar vuruşu)
function thud(t, v) {
  if (live > MAX_OSC - 2) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42 * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  const o = osc('sine', 155, t, t + 0.24, g);
  o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(86, t + 0.1);
  g.connect(dfade);
  freeAfter(o, [g]);
  nz(t, 'lowpass', 900, 0.7, 0.04, 0.05 * v, dfade);   // deri tıkı
}
// v308 gong: kısık, uyumsuz üst sesli, yavaş sönen tunç (tek vuruş; sürekli ses değil)
function gong(t, v) {
  if (SESSIZ.has('davul') || live > MAX_OSC - 6) return;
  for (const [f, a, sn] of [[98, 0.2, 3.4], [146, 0.12, 2.6], [203, 0.08, 2.0], [287, 0.05, 1.3], [421, 0.025, 0.8]]) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a * v, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + sn);
    const o = osc('sine', f, t, t + sn + 0.05, g); g.connect(dfade); freeAfter(o, [g]);
  }
}
// v307 tunkul: yarık tahta davulun dili (kısa, yuvarlak ahşap ses): ana ses + kısa üst ses + tokmak tıkı
function tunkul(t, f, v) {
  if (SESSIZ.has('davul') || live > MAX_OSC - 3) return;
  for (const [k, a, sn] of [[1, 0.34, 0.3], [2.76, 0.09, 0.07]]) {
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a * v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + sn);
    const o = osc('sine', f * k, t, t + sn + 0.03, g); g.connect(dfade); freeAfter(o, [g]);
  }
  nz(t, 'bandpass', 900, 1.2, 0.025, 0.05 * v, dfade);
}
function slap(t, v) {
  nz(t, 'bandpass', 2000, 1.1, 0.07, 0.15 * v, dfade);
  nz(t + 0.002, 'bandpass', 1000, 1.5, 0.1, 0.06 * v, dfade);
}
function clap(t, v) {
  [0, 0.011, 0.023].forEach((d, i) => nz(t + d, 'bandpass', 1700, 0.9, i === 2 ? 0.13 : 0.03, 0.15 * v, dfade));
}
// parmak zilleri: iki yüksek sinüs + kısa gürültü çıtası (kulak yormaz)
function fcym(t, v) {
  if (v < 0.02 || live > MAX_OSC - 4) return;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.02 * v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  osc('sine', 5300, t, t + 0.44, g);
  const o2 = osc('sine', 7350, t, t + 0.44, g);
  g.connect(dfade); freeAfter(o2, [g]);
  nz(t, 'highpass', 7000, 0.7, 0.03, 0.025 * v, dfade);
}
// crotale (kristal çınlama): temel + yarı uyumsuz üst ton
function crotale(t, midi, v) {
  if (v < 0.02 || live > MAX_OSC - 6) return;
  const f = hz(midi), g = ctx.createGain(), g2 = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.07 * v, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  g2.gain.setValueAtTime(0.0001, t); g2.gain.linearRampToValueAtTime(0.025 * v, t + 0.002); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  osc('sine', f, t, t + 0.85, g);
  const o2 = osc('sine', f * 2.76, t, t + 0.35, g2);
  g.connect(fade); g2.connect(fade); freeAfter(o2, [g2]);
}

// ---- GERÇEK ÇALGI ÖRNEKLERİ (audio/*.mp3, mono 32 kHz): tembel yükleme, bir kez çözülür, tamponlar önbellekte ----
const NN = ['C', 'Cs', 'D', 'Ds', 'E', 'F', 'Fs', 'G', 'Gs', 'A', 'As', 'B'];
const nname = (m) => NN[m % 12] + (Math.floor(m / 12) - 1);   // 60 -> C4
const range = (a, b, st) => { const r = []; for (let m = a; m <= b; m += st) r.push(m); return r; };
// Perdeli gruplar: [midi listesi, dosya öneki]. Blok flüt: kısa (staccato) ve uzun (sustain); alto ~87'ye kadar, üstü soprano
const GROUPS = {
  harp: [range(48, 92, 2).map((m) => [m, 'harp_' + nname(m)])],
  charp: [[38, 41, 45, 48, 52, 55, 59, 62, 65, 69].map((m) => [m, 'charp_' + nname(m)])],
  recS: [range(70, 86, 2).map((m) => [m, 'rec_s_' + nname(m)]).concat([88, 90, 94].map((m) => [m, 'recS_s_' + nname(m)]))],
  recL: [[70, 74, 78, 82, 86].map((m) => [m, 'rec_l_' + nname(m)]).concat([88, 90, 94].map((m) => [m, 'recS_l_' + nname(m)]))],
  psal: [range(72, 90, 2).map((m) => [m, 'psal_' + nname(m)])],
  psalb: [[72, 76, 80, 84, 88].map((m) => [m, 'psalb_' + nname(m)])],
  hc: [[[58, 'hc_As3'], [60, 'hc_C4'], [62, 'hc_D4'], [64, 'hc_E4'], [66, 'hc_Fs4'], [70, 'hc_As4'], [72, 'hc_C5'], [74, 'hc_D5'], [76, 'hc_E5']]],   // klavsen (lute stop): menü "saray" rengi
};
// menü: soprano örnekleri (88+) sert/tiz; menüde yalnız alto örnekleri kullanılır (en tiz notalar birkaç yarım ses yukarı çekilmiş alto)
GROUPS.recSA = [GROUPS.recS[0].filter((e) => e[0] <= 86)];
GROUPS.recLA = [GROUPS.recL[0].filter((e) => e[0] <= 86)];
const CORE_NAMES = [].concat(
  GROUPS.harp[0].map((e) => e[1]), GROUPS.charp[0].map((e) => e[1]), GROUPS.recS[0].map((e) => e[1]),
  ['fdrum_doum1', 'fdrum_doum2', 'fdrum_tek1', 'fdrum_tek2', 'fdrum_tak1', 'dar_doum1', 'dar_doum2', 'dar_tek1', 'dar_tek2',
    'dar_ka1', 'dar_ka2', 'dar_slap1', 'fcym1', 'clap1', 'clap2', 'tamb_hit1', 'tamb_hit2', 'tamb_shake1', 'shk1', 'shk2', 'shk3', 'shk4']);
const LATE_NAMES = [].concat(GROUPS.recL[0].map((e) => e[1]), GROUPS.psal[0].map((e) => e[1]), GROUPS.psalb[0].map((e) => e[1]), GROUPS.hc[0].map((e) => e[1]), ['sfx_wood1', 'sfx_wood2']);
const SMP = {};            // ad -> { b: AudioBuffer, off: ilk ses saniyesi (kodlayıcı gecikmesine karşı) }
(window.__lsSesKay = window.__lsSesKay || []).push(SMP);   // v110: ölçüm için çözülmüş ses belleği (olcum.js)
let sampReady = false, sampLoading = false, useSamp = false;
const audioUrl = (n) => new URL('../audio/' + n + '.mp3', import.meta.url).href;
const decode = (ab) => new Promise((res, rej) => {
  try { const p = ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); } catch (e) { rej(e); }   // Safari: geri çağırma biçimi
});
// MP3 kodlayıcı/çözücü gecikmesi platforma göre değişir: gerçek ilk sesi bul ve başlangıç ofseti yap (vuruşlar kaymasın)
// v172 su damlası ("blup"): kısa sinüs, perde hızla yukarı kayar, yankıya gider
function damla(t, f, v) {
  if (SESSIZ.has('su')) return;
  const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine';
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.9, t + 0.07);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
  o.connect(g); g.connect(fade); o.start(t); o.stop(t + 0.16); o.onended = () => { try { o.disconnect(); g.disconnect(); } catch (_) { /* yoksay */ } };
}
function onsetOf(buf) {
  const d = buf.getChannelData(0), n = Math.min(d.length, Math.floor(buf.sampleRate * 0.12));
  let mx = 0; for (let i = 0; i < n; i++) { const v = Math.abs(d[i]); if (v > mx) mx = v; }
  const thr = Math.max(0.004, mx * 0.04);
  let k = 0; while (k < n && Math.abs(d[k]) < thr) k++;
  return k >= n ? 0 : Math.max(0, k / buf.sampleRate - 0.0015);
}
function ortakTampon(n) {
  for (const T of window.__lsSesKay || []) { if (T === SMP || T instanceof Map) continue; const e = T[n]; if (e && e.b && e.b.sampleRate === ctx.sampleRate) return e; }
  return null;
}
let sampP = null;
function loadSamples() { return sampLoading && sampP ? sampP : (sampP = loadSamples0()); }
async function loadSamples0() {
  if (sampLoading || !ctx) return;
  sampLoading = true;
  const queue = CORE_NAMES.concat(LATE_NAMES).filter((n) => !SMP[n]);
  let coreLeft = CORE_NAMES.filter((n) => !SMP[n]).length;
  const markCore = () => { if (coreLeft <= 0 && SMP.harp_C4 && SMP.fdrum_doum1) sampReady = true; };
  const worker = async () => {
    while (queue.length && ctx) {
      const n = queue.shift(), isCore = CORE_NAMES.includes(n);
      const hazir = ortakTampon(n);   // v110: efektler aynı arp örneğini zaten çözdüyse paylaş
      if (hazir) { SMP[n] = hazir; if (isCore) { coreLeft--; markCore(); } continue; }
      try {
        const r = await fetch(audioUrl(n)); if (!r.ok) throw new Error('http ' + r.status);
        const buf = await decode(await r.arrayBuffer());
        SMP[n] = { b: buf, off: onsetOf(buf) };
      } catch (_) { /* bu örnek yok: o ses yedeğe düşer */ }
      if (isCore) { coreLeft--; markCore(); }
    }
  };
  try { await Promise.all([worker(), worker(), worker(), worker()]); } catch (_) { /* yoksay */ }
  sampLoading = false;
}
// grup içinden en yakın (yüklü) örneği seç -> [örnek, çalma hızı]
function pick(group, m) {
  let best = null, bd = 99;
  for (const [pm, nm] of GROUPS[group][0]) { const d = Math.abs(pm - m); if (SMP[nm] && d < bd) { bd = d; best = [SMP[nm], Math.pow(2, (m - pm) / 12)]; } }
  return best;
}
const rrs = {};
const rr = (k) => (rrs[k] = (rrs[k] || 0) ^ 1) + 1;   // 1,2,1,2... (aynı vuruş tekrarında makine tüfeği etkisi olmasın)
// Örnek sesi: hold>0 ise o süre sonra rel sn'de söner; 0 ise doğal uzunluğunda. prio: düşük öncelikli sesler kalabalıkta susar
function sPlay(P, t, peak, hold, rel, atk, dest, pan, prio, sus) {
  if (mode === 'menu') peak *= menuDyn; else peak *= gameDyn;
  if (!P || peak < 0.004 || live > (prio ? MAX_V - 14 : MAX_V)) return false;
  const smp = P[0], rate = P[1];
  const src = ctx.createBufferSource(); src.buffer = smp.b; src.playbackRate.value = rate;
  // v139 süsleme (Constantinopolis menüsü): sus.gl yarım ses alttan kayarak giriş (sus.glT sn), sus.vib sent titreşim (gecikmeli, ney gibi)
  if (sus && sus.gl) { src.playbackRate.setValueAtTime(rate * Math.pow(2, -sus.gl / 12), t); src.playbackRate.exponentialRampToValueAtTime(rate, t + (sus.glT || 0.09)); }
  if (sus && sus.vib && src.detune) {
    const lf = ctx.createOscillator(), lg = ctx.createGain(); lf.frequency.value = 5.2 + rnd(0.4);
    lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + 0.22); lg.gain.linearRampToValueAtTime(sus.vib, t + 0.5);
    lf.connect(lg); lg.connect(src.detune); lf.start(t); lf.stop(t + Math.max(0.6, hold + rel + 0.1));
  }
  const nat = Math.max(0.05, (smp.b.duration - smp.off) / rate);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + atk);
  let stopAt = t + nat;
  if (hold > atk + 0.01 && hold < nat) {
    g.gain.setValueAtTime(peak, t + hold); g.gain.exponentialRampToValueAtTime(0.0001, t + hold + rel);
    stopAt = t + hold + rel + 0.02;
  }
  let pn = null;
  if (pan && ctx.createStereoPanner) { pn = ctx.createStereoPanner(); pn.pan.value = pan; src.connect(g); g.connect(pn); pn.connect(dest); }
  else { src.connect(g); g.connect(dest); }
  live++;
  src.onended = () => { live--; try { src.disconnect(); g.disconnect(); if (pn) pn.disconnect(); } catch (_) { /* yoksay */ } };
  src.start(t, smp.off); src.stop(stopAt + 0.03);
  return true;
}
const drum = (name, t, v, rate, pan) => !SESSIZ.has('davul') && !!SMP[name] && sPlay([SMP[name], (rate || 1) * (1 + rnd(0.012))], t, v * (1 + rnd(0.07)), 0, 0, 0.001, dfade, (pan || 0) * (mode === 'menu' ? 0.5 : 1), false);

// ---- Ses rolleri: örnekler hazırsa gerçek çalgı, değilse eski sentez (bar başında yapılan geçiş) ----
// folk harp (lir / kithara): dur sn'de yumuşakça söner
function vLyre(t, m, vel, dur, lowPrio) { if (SESSIZ.has('harp')) return;
  if (useSamp) { const P = pick('harp', fold(m, 48, 92)); if (P && sPlay(P, t, vel * G.harp, dur || 1.1, 0.3, 0.002, fade, mode === 'menu' ? -0.3 : (lowPrio ? -0.42 : -0.24), lowPrio)) return; }
  lyre(t, m, vel);
}
// blok flüt (aulos rolü): len >= 3 adımda uzun (sustain) örnek, aksi halde kısa (staccato)
function vLead(t, m, len, vel, sd) { if (SESSIZ.has('flut')) return;
  if (useSamp) {
    const long = len >= 3, dur = Math.max(0.17, len * sd * 0.92), mm = fold(m, 68, 95);
    const menu = mode === 'menu';
    const P = menu ? ((long && pick('recLA', mm)) || pick('recSA', mm)) : ((long && pick('recL', mm)) || pick('recS', mm));
    // oyunda (hızlı) yalnız uzun notalarda, daha hafif kayma/titreşim
    const sus = !VIP_MUZ || !MZ.sus ? null : CPL() && len >= 2 ? { gl: long ? 1.6 : 0.9, glT: long ? 0.11 : 0.06, vib: long ? 22 : 0 } : VIP_MUZ && !menu && long ? { gl: 1.1, glT: 0.06, vib: 12 } : null;
    if (P && sPlay(P, t, vel * G.rec * (menu ? REC_MENU_K : 1), long ? dur : dur * 1.2, long ? 0.09 : 0.05, long ? 0.014 : 0.004, menu && recBus ? recBus : fade, menu ? 0.26 : 0.22, false, sus)) return;
  }
  aulos(t, m, len * sd * 0.9, vel);
}
// konser harbi: tok, kısa bas çekimi (2.-3. harmonikler telefonda bası taşır)
function vBass(t, m, dur, vol) { if (SESSIZ.has('bas')) return;
  if (useSamp) { const P = pick('charp', fold(m, 38, 71)); if (P && sPlay(P, t, vol * G.bass, Math.max(0.22, dur * 1.15), 0.2, 0.003, bassBus)) return; }
  bassNote(t, m, dur, vol);
}
// zemin: yaylı psaltery (yumuşak uzun nota); yedek: boş beşli drone
function vPad(t, m, dur, k) { if (SESSIZ.has('zemin')) return;
  if (useSamp) {
    let P = pick('psalb', fold(m + 24, 72, 88));
    if (P) {   // geniş zemin (v270: oyunda da): hafif akortsuz iki kopya sol / sağda (tek kanala toplanınca da uyumlu, faz iptali yok)
      const h = Math.max(0.5, dur - 0.1);
      sPlay(P, t, k * G.pad * 0.56, h, 0.6, 0.3, fade, -0.55, true);
      sPlay([P[0], P[1] * 1.0021], t + 0.006, k * G.pad * 0.56, h, 0.6, 0.3, fade, 0.55, true);
      return;
    }
    if (P && sPlay(P, t, k * G.pad, Math.max(0.5, dur - 0.1), 0.6, 0.3, fade, 0, true)) return;
  }
  pad(t, m, dur, k * 0.8);
}
// ışıltı: çekilmiş psaltery; yedek: crotale
let sparkSide = 1;
function vSpark(t, m, v) { if (SESSIZ.has('isilti')) return;
  if (useSamp) { const P = pick('psal', fold(m, 72, 90)); if (P && sPlay(P, t, v * G.psal, 0, 0, 0.002, fade, (sparkSide = -sparkSide) * (mode === 'menu' ? 0.55 : 0.45), true)) return; }
  crotale(t, m, v);
}
// klavsen (lute stop; lavta / kithara rengi): kısa, kuru, hafif sağda; yedek yok (örnek yoksa susar)
function vHc(t, m, vel, dur) { if (SESSIZ.has('klavsen')) return;
  if (!useSamp) return;
  const P = pick('hc', fold(m, 58, 77));
  if (P) sPlay(P, t, vel * G.hc, dur || 0.9, 0.25, 0.002, fade, 0.38, true);
}
// "tokmak": menü açılışında iki yumuşak ahşap vuruş (hukuk teması), kuru yolda, düşük seviyede
function vGavel(t, name, v, rate) { if (useSamp && SMP[name]) sPlay([SMP[name], rate], t, v, 0, 0, 0.001, dfade, 0.04, false); }
// perküsyon: doum (çerçeve davulu), tek (çerçeve davulu kenar), darbuka, alkış, parmak zili, tef, shaker
function vDoum(t, v) { if (useSamp && drum('fdrum_doum' + rr('fdd'), t, v * G.doum)) return; thud(t, v); }
function vTek(t, v) { if (useSamp && drum('fdrum_tek' + rr('fdt'), t, v * G.tek)) return; slap(t, v); }
function vTak(t, v) { if (useSamp && drum('fdrum_tak1', t, v * G.tek)) return; slap(t, v * 0.6); }
function vDar(t, kind, v) {
  if (useSamp) {
    const nm = kind === 'slap' ? 'dar_slap1' : 'dar_' + kind + (kind === 'doum' || kind === 'tek' || kind === 'ka' ? rr('d' + kind) : '');
    if (drum(nm, t, v * G.dar * (kind === 'doum' ? 1.1 : 1), 1, kind === 'ka' ? -0.36 : kind === 'doum' ? 0 : 0.3)) return;
  }
  slap(t, v * 0.6);
}
function vClap(t, v) { if (useSamp && drum('clap' + rr('cl'), t, v * G.clap, 1, 0)) return; clap(t, v); }
function vFc(t, v) { if (SESSIZ.has('zil')) return; if (useSamp && drum('fcym1', t, v * G.fc, Math.random() < 0.5 ? 1 : 1.12, 0.3)) return; fcym(t, v); }
function vTamb(t, v, shake) { if (SESSIZ.has('tef')) return; if (useSamp && drum(shake ? 'tamb_shake1' : 'tamb_hit' + rr('tb'), t, v * G.tamb, 1, -0.42)) return; nz(t, 'highpass', 6500, 0.7, 0.05, 0.03 * v, dfade); }
function vShk(t, v) { if (SESSIZ.has('shaker')) return; if (useSamp && drum('shk' + (1 + Math.floor(Math.random() * 4)), t, v * G.shk, 1, 0.45)) return; nz(t, 'highpass', 7500, 0.7, 0.03, 0.02 * v, dfade); }

// ---- Katman rampaları (ölçü sınırında çapraz solma) ----
function val(name, t) {
  const r = R[name]; if (!r) return 0;
  if (t >= r.t1) return r.v1;
  if (t <= r.t0) return r.v0;
  return r.v0 + (r.v1 - r.v0) * (t - r.t0) / (r.t1 - r.t0);
}
function paramOf(name) {
  if (name === 'send') return sendG && sendG.gain;
  if (name === 'fb') return fbG && fbG.gain;
  if (name === 'dlf') return dlyLp && dlyLp.frequency;
  return null;
}
function ramp(name, to, t, dur) {
  const from = val(name, t);
  R[name] = { v0: from, v1: to, t0: t, t1: t + dur };
  const p = paramOf(name);
  if (p) { p.cancelScheduledValues(t); p.setValueAtTime(Math.max(from, 0.0001), t); p.linearRampToValueAtTime(Math.max(to, 0.0001), t + dur); }
}
function resetRamps(tr) {
  for (const k of RAMPED) R[k] = { v0: LV[tr][k], v1: LV[tr][k], t0: 0, t1: 0 };
}

// Ölçü başında: bekleyen seviyeyi uygula (katman rampaları; ton ve tempo bu ölçüden itibaren). Değiştiyse true
function applyLevel(t) {
  if (curLevel === level) return false;
  curLevel = level; tier = Math.min(MAX_TIER, curLevel); ex = clamp01((curLevel - MAX_TIER) / 4);
  for (const k of RAMPED) ramp(k, LV[tier][k], t, XF);
  return true;
}

const tempoK = () => (bpmOf(curLevel) / BASE_BPM) * (1 + 0.06 * tens) * (mode === 'menu' ? 0.85 * ((MZ && MZ.tempo) || 1) : 1);   // tema tempo çarpanı yalnız menüde (v164: oyunun hız akışı her temada aynı); tehlike: +%0..6 tempo (yumuşak)
const stepDur = () => 60 / (BASE_BPM * tempoK()) / 4;

// Menü genlik yayı: büyük yay (ARC, doğrusal ara değer) x 4 ölçülük cümle nefesi (ortada hafif kabarır, sonda yumuşar) x vuruş vurgusu
function menuLevel(pos, s) {
  let a = ARC[ARC.length - 1][1];
  for (let i = 1; i < ARC.length; i++) if (pos <= ARC[i][0]) { const p = ARC[i - 1], q = ARC[i]; a = p[1] + (q[1] - p[1]) * (pos - p[0]) / (q[0] - p[0]); break; }
  return a * (0.93 + 0.14 * Math.sin(Math.PI * ((pos % 4) / 4))) * (s % 4 === 0 ? 1.04 : s % 4 === 2 ? 0.97 : 1);
}

function scheduleStep(t, s, b) {
  let lvUp = false;
  if (s === 0) { lvUp = applyLevel(t); useSamp = sampReady; if (isonG && mode === 'game') isonG.gain.setTargetAtTime(0.0001, t, 1.5); }   // v276: oyunda ison (sürekli pes uğultu) da yok   // v143: ison yalnız sakin mekânlarda (Forum–Rostra)
  let si = SECTIONS.length - 1; while (SEC_START[si] > b) si--;
  // v143: tema Hicaz'ı oyunda da çalar (sıra B, A, A', C: asıl Hicaz bölümü önce)
  const sec = (VIP_MUZ ? SEC_VIP[MZ.sira[si]] : SECTIONS[si]), bi = b - SEC_START[si];
  let c = sec.chords[bi]; if (Array.isArray(c)) c = c[s < 8 ? 0 : 1];
  if (mode === 'menu' && !VIP_MUZ && si <= 1) {   // v270: menü akor değişiklikleri (ölçü ortası + farklı akorlar + 2. tur)
    if (s === 0 && si === 0 && bi === 0) menuTur2++;
    const o = menuAkorAd(si, bi, s >= 8 ? 1 : 0); if (o) c = CH[o];
  }
  const tri = TRI[c.q], key = keyOf(curLevel), sd = stepDur(), menu = mode === 'menu';
  const hot = clamp01((tens - 0.3) / 0.7);
  const tt0 = t + (s % 2 ? sd * 0.1 : 0);   // hafif swing: tek 16'lıklar biraz geç (zıplama)
  const mb = b % MENU_BARS;
  if (menu) menuDyn = menuLevel(mb + s / SPB, s);
  else gameDyn = gameLevel(b + s / SPB, s);
  const tt = menu ? tt0 + rnd(0.006) : tt0;   // menüde insan dokunuşu: ±6 ms mikro zamanlama (tt: ezgi / eşlik; davul t'de kalır)
  const fdK = val('fd', t), darK = val('dar', t), clapK = val('clap', t), fcK = val('fcym', t), spK = val('psal', t);
  const tbK = val('tamb', t), shK = val('shk', t), lyK = val('lyre', t), auK = val('rec', t), brK = val('brs', t);

  // Fanfar (B ve C bölümü başı, döngü başı (Senato+), her seviye geçişi): ilk yarı ölçüde ezgi susar.
  // Örneklerle: harp glissando + parmak zili + çerçeve davulu roll'u; sentez yedeğinde cornu
  if (s === 0) {
    fanOn = !menu && ((lvUp && curLevel >= 1) || (bi === 0 && (((si === 1 || si === 3) && brK > 0.25) || (b === 0 && loopN > 0 && curLevel >= 2))));
    fanV = lvUp ? 0.7 : Math.min(1.1, Math.max(0.5, brK));
    if (fanOn && useSamp) {
      const base = wrapTo(c.r + key, 55), gl = [0, tri[1], tri[2], 12, 12 + tri[1], 12 + tri[2], 24, 24 + tri[1], 24 + tri[2]];
      gl.forEach((iv, i) => vLyre(t + i * sd * 0.5, base + iv, (0.45 + 0.06 * i) * Math.min(1, fanV + 0.2), 1.3));
      vFc(t, 1); vDoum(t, 1);
    }
  }
  if (fanOn && !useSamp) for (const [fs, iv, len] of FAN) if (fs === s) {
    const m = 62 + key + iv;
    brass(t, m, len * sd * 0.92, fanV);
    if (tier >= 3) brass(t, m + 12, len * sd * 0.92, fanV * 0.4);
  }
  if (fanOn && useSamp && s >= 12) vTek(t, 0.45 + 0.15 * (s - 12));   // roll
  // Yürüyüş vurguları (Senato / Pantheon): sentez yedeğinde cornu boş beşli darbeleri; örneklerde çeyrek doumlar
  if (!menu && sec.march && brK > 0.3 && !(fanOn && s < 8) && (s === 0 || s === 10) && (s === 0 ? bi % 2 === 0 : bi % 2 === 1) && !useSamp) {
    const hb = wrapTo(c.r + key, 50);
    brass(t, hb, sd * 1.6, 0.55 * Math.min(1, brK)); brass(t, hb + 7, sd * 1.6, 0.4 * Math.min(1, brK));
  }

  // Çerçeve davulu + darbuka ritmi (menüde yalnızca çok hafif çerçeve davulu)
  if (menu && VIP_MUZ && MZ.menuDavul === false) {   // v172 Atlantis: davul yok; döngü başında yine iki yumuşak tokmak, ölçü içinde ara sıra su damlası
    if (mb === 0 && useSamp) { if (s === 0) vGavel(t, 'sfx_wood1', 0.4, 0.82); if (s === 4) vGavel(t, 'sfx_wood2', 0.28, 0.76); }
    if (MZ.su && s % 2 === 1 && Math.random() < 0.06) damla(tt0 + Math.random() * 0.05, 700 + Math.random() * 900, 0.05 + Math.random() * 0.05);
    // v174 hafif nabız (kullanıcı: "fazla yavaş" hissi): vuruş 1 ve 3'te kısık, boğuk çerçeve davulu; 2 ve 4'te akordan bir notada yumuşak damla tıkı. İlk ölçü sessiz giriş.
    if (mb >= 1) {
      const fm = ML.fd[mb];
      // v175 kullanıcı: "seviye iyi ama fazla seri ve sık" → ölçüde 4 yerine 2 olay: 1. vuruşta davul, 3. vuruşta damla tıkı
      if (s === 0 && !MZ.semantron) vDoum(t, 0.24 * Math.max(0.5, fm));
      if (MZ.kalp && s === 2) vDoum(t, 0.13 * Math.max(0.5, fm));   // v272 Stonehenge: kalp atışı (güçlü + hemen ardından hafif)
      // v271 Bizans: ölçü başında boğuk tahta; her cümle başında (4 ölçüde bir) semantron figürü: güçlü vuruş, ardından hızlanan üç hafif vuruş
      if (MZ.semantron && useSamp) {
        if (s === 0) vGavel(t, 'sfx_wood2', (mb % 4 === 0 ? 0.34 : 0.2) * Math.max(0.6, fm), 0.62);
        if (mb % 4 === 0 && (s === 6 || s === 9 || s === 11)) vGavel(t, 'sfx_wood1', (s === 6 ? 0.2 : 0.15) * Math.max(0.6, fm), 0.7);
      }
      if (MZ.sistrum) { if (s === 4 || s === 12) vShk(t, 0.3 * fm); if (s === 8) vTamb(t, 0.2 * fm, true); if (mb % 4 === 3 && (s === 13 || s === 14)) vTamb(t, 0.12 * fm, true); }   // v301 sistrum
      if (MZ.lir) {   // v306 pes lir: 1½'de kök, 2½'de beşli, 4'te oktav; dört ölçüde bir küçük zil
        const r = wrapTo(c.r + key, 45); if (s === 4) vLyre(t, r, 0.42, 1.6, true); if (s === 7) vLyre(t, r + 7, 0.3, 1.2, true); if (s === 12) vLyre(t, r + 12, 0.3, 1.2, true);
        if (mb % 4 === 2 && s === 0) vFc(t, 0.22);
      }
      if (MZ.guzheng) {   // v308: 1½'de kök, 2½'de beşli, 4'te oktav; her 4. ölçünün sonunda aşağıdan yukarı tel süpürmesi; 8 ölçüde bir gong
        const r = wrapTo(c.r + key, 45); if (s === 2) vLyre(t, r, 0.4, 1.8, true); if (s === 6) vLyre(t, r + 7, 0.28, 1.3, true); if (s === 12 && mb % 4 !== 3) vLyre(t, r + 12, 0.26, 1.2, true);
        if (mb % 4 === 3 && s === 12) [62, 64, 67, 69, 72, 74, 76, 79].forEach((n, i) => vLyre(t + i * 0.062, n + key, 0.16 + i * 0.022, 1.1, true));
        if (mb % 8 === 1 && s === 0) gong(t, 0.3);
      }
      if (MZ.tunkul) {   // v307: 1'de davulla birlikte pes dil, 3'te tiz dil, çift ölçülerde 3½'de kısık pes; 2'de tohum çıngırağı
        const k = Math.max(0.55, fm); if (s === 0) tunkul(t, 196, 0.3 * k); if (s === 8) tunkul(t, 261.6, 0.24 * k); if (s === 11 && mb % 2) tunkul(t, 196, 0.13 * k); if (s === 4) vShk(t, 0.2 * fm);
      }
      if (MZ.boru) {   // v305 tören yürüyüşü + uzaktan cornu çağrısı (akorun kökü ve beşlisi)
        const k = Math.max(0.5, fm); if (s === 8) vDoum(t, 0.17 * k); if (s === 12 || s === 14) vTek(t, (s === 12 ? 0.12 : 0.08) * k);
        if (mb % 4 === 0) { const r = wrapTo(c.r + key, 50); if (s === 0) brass(t, r, sd * 2.6, 0.42); if (s === 3) brass(t, r, sd * 0.8, 0.3); if (s === 4) brass(t, r + 7, sd * 6.5, 0.46); }
      }
      if (MZ.su && s === 8) damla(tt0, hz(wrapTo(c.r + key, 79) + tri[mb % 3]), 0.03);
    }
    // Segovia: ölçüde hafif rasgueado: 1. vuruş aşağı, 2½ yukarı, 3 aşağı (kısık), 4 yukarı (kısık); ilk ölçü sessiz giriş
    if (MZ.gitar && mb >= 1) {
      if (s === 0) tara(t, c, key, false, 0.42);
      else if (s === 6) tara(t, c, key, true, 0.22);
      else if (s === 8) tara(t, c, key, false, 0.26);
      else if (s === 12) tara(t, c, key, true, 0.18);
    }
  } else if (menu) {
    const fm = ML.fd[mb], tk = ML.tek[mb], tbm = ML.tamb[mb], shm = ML.shk[mb];
    if (VIP_MUZ && MZ.darbuka && useSamp && mb >= 2) {   // v139: Constantinopolis: darbukada maksum (düm tek . tek düm . tek .) + hafif ka'lar; ilk iki ölçü sessiz giriş
      const dv = 0.34 + 0.2 * fm;
      if (s === 0 || s === 8) vDar(t, 'doum', dv);
      else if (s === 2 || s === 6 || s === 12) vDar(tt0, 'tek', dv * 0.62);
      else if ((s === 10 || s === 14) && mb % 2 === 1) vDar(tt0, 'ka', dv * 0.35);
      if (mb % 4 === 3 && s >= 13) vDar(t, s === 14 ? 'ka' : 'tek', 0.3 + 0.08 * (s - 13));
    } else
    if (s === 0 || (s === 8 && fm > 0.5)) vDoum(t, 0.38 * fm);
    if (s === 12 && tk > 0) vTek(t, 0.2 * tk);
    if (s === 4 && tk > 0.6) vTek(t, 0.11 * tk);
    if (s === 10 && fm > 0.5) vFc(tt0, 0.14);
    if (tbm > 0 && (s === 2 || s === 6 || s === 10 || s === 14)) vTamb(tt0, (s === 2 || s === 10 ? 0.5 : 0.34) * tbm);
    if (shm > 0 && s % 2 === 0) vShk(tt0, (s % 4 === 0 ? 0.42 : 0.3) * shm);
    if (mb % 4 === 3) {   // cümle sonu: "adalet terazisi" gibi hafif parmak zili ışıltısı
      if (s === 12) vFc(t, 0.13);
      if (s === 14) vFc(t + 0.01, 0.09);
    }
    if (mb === 0 && useSamp) {   // döngü başı: iki yumuşak tokmak vuruşu (ahşap), kuru ve düşük
      if (s === 0) vGavel(t, 'sfx_wood1', 0.5, 0.82);
      if (s === 4) vGavel(t, 'sfx_wood2', 0.36, 0.76);
    }
  } else {
    if (fdK > 0.02) {
      if (s === 0) vDoum(t, 1 * fdK);
      else if (s === 6) vDoum(t, 0.6 * fdK);
      else if (s === 10) vDoum(t, 0.75 * fdK);
      else if (s === 14 && (tier >= 2 || hot > 0.3)) vDoum(t, 0.5 * fdK);
      if (s === 4 || s === 12) vTek(t, 0.85 * fdK);
      if (sec.march && useSamp && (s === 8 || s === 2) && fdK > 0.5) { if (s === 8) vDoum(t, 0.45 * fdK); else vTak(tt, 0.4 * fdK); }
    }
    if (VIP_MUZ && MZ.darbuka && darK > 0.02 && (s === 2 || s === 6) && !(fanOn && s < 8)) vDar(tt, 'tek', 0.4 * darK);   // v143: maksum hissi (düm . tek . . . tek .)
    if (darK > 0.02) {   // darbuka: hayalet vuruşlar (ka / tek) senkop doldurur
      if (s === 3 || s === 11) vDar(tt, 'ka', 0.5 * darK);
      else if (s === 7 || s === 15) vDar(tt, 'tek', 0.55 * darK);
      else if (s === 9 && darK > 0.7) vDar(tt, 'ka', 0.35 * darK);
    }
    if ((s === 4 || s === 12) && clapK > 0.02) vClap(t, clapK);
    if (darK > 0.02 && bi % 4 === 3 && s >= 13) vDar(t, s === 14 ? 'ka' : 'tek', (0.35 + 0.12 * (s - 13)) * darK);   // ölçü sonu dolgusu
    if (sec.run && bi === 7 && s >= 8 && darK > 0.02) vDar(t, s % 2 ? 'ka' : 'tek', (0.2 + 0.08 * (s - 8)) * darK);   // köprü sonu roll
    if (ex > 0 && bi % 2 === 1 && s >= 14) vDar(t, s === 14 ? 'slap' : 'tek', 0.5 + 0.4 * ex);   // yüksek seviyelerde sık dolgu
    if (hot > 0.05 && s % 4 !== 0) { if (s % 2) vDar(tt, 'ka', 0.6 * hot); else vDar(t, 'tek', 0.5 * hot); }   // gerginlik: 16'lık darbuka dolgusu
    if (tbK > 0.02) {   // tef: sekizlik arka vuruşlar
      if (s === 2 || s === 10) vTamb(tt, 0.65 * tbK);
      else if (s === 6 || s === 14) vTamb(tt, 0.45 * tbK);
      else if (s === 15 && tbK > 0.9 && bi % 2 === 1) vTamb(t, 0.5 * tbK, true);
    }
    const shv = Math.max(shK, hot * 0.9);   // shaker: 16'lık akış (Senato+ ya da gerginlikte)
    if (shv > 0.02) vShk(tt, (s % 4 === 0 ? 0.7 : s % 2 === 0 ? 0.55 : 0.35) * shv);
    // Parmak zilleri ve psaltery ışıltısı
    if (fcK > 0.02) {
      if (s === 2 || s === 10) vFc(t, fcK * 0.7);
      else if ((s === 6 || s === 14) && tier >= 1) vFc(t, fcK * 0.4);
      if (s === 0 && bi % 4 === 0) vFc(t, fcK);
    }
    if (spK > 0.02 && (s === 14 || s === 6 || (s === 0 && bi === 0)) && Math.random() < 0.55 + 0.45 * spK + 0.2 * ex) {
      const base = wrapTo(c.r + key, 79);
      vSpark(tt, base + tri[(bi + s) % tri.length], spK * (s === 0 ? 1 : 0.75));
    }
  }

  // Bas (konser harbi)
  const root = wrapTo(c.r + key, 40);
  const bsm = menu ? ML.bass[mb] : 1;
  // v274 kullanıcı (gerçek oyunda dinledi): klasikteki yürüyen bas (oyun) ve durağan alçak arp (menü) çok rahatsız etti -> ikisi de kaldırıldı, eski bas kalıbı
  if (bsm > 0) for (const [bs, iv, len] of (menu ? BASS_MENU : BASS[bi % 2])) if (bs === s && (!menu || bsm >= 0.5 || s === 0)) vBass(tt0, root + iv, len * sd * 0.9, menu ? 0.6 * bsm : 1);
  // v270 bölüm sonu geçişleri (klasik). Menü: A -> B (8. ölçü) alçak arpta yükselen La7 koşusu + hafif kabaran çerçeve davulu; B -> A (16. ölçü) inen koşu (üstteki yükselen ışıltıya karşıt).
  // Oyun: her bölümün son ölçüsünde alçak, hızlı yükselen La7 koşusu (sonraki bölüme hazırlık)
  if (!VIP_MUZ && useSamp && s >= 12) {
    if (menu && (mb === 7 || mb === 15)) {
      vLyre(tt0, (mb === 7 ? [57, 61, 64, 67] : [67, 64, 61, 57])[s - 12] + key, 0.5 + 0.04 * (s - 12), 0.7, true);
      if (mb === 7 && s % 2 === 0) vTek(t, 0.12 + 0.06 * (s - 12));
    } else if (!menu && bi === 7) vLyre(tt0, [57, 61, 64, 67][s - 12] + key, 0.55, 0.5, true);
  }

  // Zemin: yaylı psaltery (boş beşli). Menüde YOK (v69): iki oktav yukarıdaki sürekli, akortsuz çift kopya kulağı tırmalıyordu (kullanıcı ?sessiz=zemin ile doğruladı)
  if (false && s === 0 && !menu) {   // v276 kullanıcı: arka planda sürekli çalan zemin huzursuz etti -> menüde (v275) ve oyunda (v276) kaldırıldı
    const pr = wrapTo(c.r + key, 50), k = val('pad', t) * (menu ? 0.75 : 0.7);
    if (useSamp) { vPad(t, pr, sd * SPB, k); vPad(t, pr + 7, sd * SPB, k * 0.8); }
    else [0, 7, 12].forEach((i) => vPad(t, pr + i, sd * SPB, k));
  }

  // Lider kanca: blok flüt soru <-> folk harp cevap (menüde: 'a' ölçülerinde yumuşak flüt, 'l' ölçülerinde harp); flüt notaları harple ikilenir
  const lead_ = sec.lead[bi], who = sec.who[bi];
  for (const [ls, m, len] of lead_) {
    if (ls !== s) continue;
    if (menu) {
      const rc = ML.rec[mb], hcm = ML.hc[mb];
      if (CPL() && MZ.kanun) {   // v139: Constantinopolis: ney gibi kayan/titreşen flüt + uzun notada üstten çarpma; harp cevaplarında kanun gibi tekrar (tremolo)
        if (who === 'a' && useSamp && rc > 0.15) {
          if (len >= 3 && MZ.carpma) vLead(tt - sd * 0.45, ustBasamak(m + key), 1, 0.32 * rc, sd);
          vLead(tt, m + key, len, 0.55 * rc, sd); vLyre(tt + 0.003, m + key, 0.22, 1.0);
        } else if (len >= 2 && MZ.kanun) {
          const n = len * 2;
          for (let k = 0; k < n; k++) vLyre(tt + k * sd * 0.5, m + key, 0.7 * (k === 0 ? 1 : 0.62 - 0.03 * k), 0.5, k > 0);
        } else vLyre(tt, m + key, 0.72, 1.0);
        continue;
      }
      if (VIP_MUZ && MZ.gitar) { gitar(tt, m + key - 12, len >= 3 ? 0.95 : 0.8, len >= 3 ? 1.05 : 0.7); continue; }   // Segovia: ezgi gitarda (bir oktav pes)
      if (VIP_MUZ && MZ.menuFlut === false) {   // v172 Atlantis: ezgi yalnız harpte, uzun ve yankılı; uzun notada yarım vuruş sonra bir oktav üstte ışıltı
        vLyre(tt, m + key, 0.7, len >= 3 ? 2.6 : 1.6);
        if (len >= 3 && useSamp) vSpark(tt + sd * 2, m + key + 12, 0.28);
        continue;
      }
      if (who === 'a' && useSamp && rc > 0.15) { vLead(tt, m + key, len, 0.5 * rc, sd); vLyre(tt + 0.003, m + key, 0.3, 1.0); }
      else vLyre(tt, m + key, 0.72, 1.3);
      if (hcm > 0.05 && len >= 2) vHc(tt + 0.012, m + key - 12, 0.5 * hcm, 0.9);   // klavsen uzun nota vurgularını bir oktav altından tınlatır
      continue;
    }
    if (fanOn && s < 8) continue;
    if (VIP_MUZ && MZ.kanun && who !== 'a' && len >= 3 && useSamp) {   // v143: oyunda kanun tekrarı yalnız uzun cevap notalarında (4 vuruş)
      for (let k = 0; k < 4; k++) vLyre(tt + k * sd * 0.5, m + key, 0.9 * Math.max(lyK, 0.7) * (k ? 0.55 : 1), 0.5, k > 0);
      continue;
    }
    if (who === 'a') {
      vLead(tt, m + key, len, auK, sd);
      vLyre(tt + 0.003, m + key, tier === 0 ? 0.45 : 0.28, 0.9);
      if (sec.dbl && loopN % 2 === 1 && tier >= 2) vLyre(tt + 0.006, m + key + 12, 0.3, 0.9, true);
      if (ex > 0.01 && len >= 2 && useSamp) vLead(tt + 0.004, m + key + 12, len, 0.4 * ex * auK, sd);   // yüksek seviyeler: oktav ikilemesi
    } else {
      vLyre(tt, m + key, 0.9 * Math.max(lyK, 0.7), 1.2);
    }
  }

  // Menü ekleri: klavsen "continuo" vuruşları, psaltery ışıltısı ve son ölçüde (dominant A) Re'ye dönen yükselen ışıltı
  if (menu && useSamp) {
    const hcm = VIP_MUZ && (MZ.menuFlut === false || MZ.klavsen === false) ? 0 : ML.hc[mb], spm = ML.spk[mb];   // v172: Atlantis menüsünde klavsen yok
    if (hcm > 0.05 && (s === 6 || s === 14) && !lead_.some(([ls]) => Math.abs(ls - s) <= 1)) {
      const hb = wrapTo(c.r + key, 60);
      vHc(tt, hb + tri[((mb >> 1) + (s >> 3)) % 3] + (s === 14 ? 12 : 0), 0.34 * hcm, 0.7);
    }
    if (spm > 0.05 && mb !== 15 && (s === 14 || (s === 6 && mb % 2 === 1)) && Math.random() < 0.35 + 0.5 * spm) {
      vSpark(tt, wrapTo(c.r + key, 79) + tri[(mb + s) % 3], 0.55 * spm);
    }
    if (mb === 15 && s >= 8 && s % 2 === 0 && s < 15) {   // dönüş: A - Do# - Mi - La yükselerek 0. ölçüdeki Re'ye bağlanır
      vSpark(tt, 73 + key + [0, 3, 8, 12][(s - 8) >> 1], 0.5);
    }
  }

  // Lir eşliği: akor arpeji (liderin sustuğu yerlerde); köprüde 16'lık koşu
  if (menu ? (mb === 0 || mb === 1 || mb === 15 ? s % 8 === 2 : s % 4 === 2) : lyK > 0.02) {
    const base = wrapTo(c.r + key, 57), up = (i) => base + (i < tri.length ? tri[i] : tri[i - tri.length] + 12);
    if (!menu && sec.run) {
      vLyre(tt, up([0, 1, 2, 3, 2, 1][(s + bi) % 6]) + 12 * (s % 8 > 3 ? 1 : 0), 0.4 * lyK * (s % 4 === 0 ? 1 : 0.7), 0.6, true);
    } else if (menu || s % 2 === 0 || Math.random() < hot * 0.5) {
      const near = lead_.some(([ls]) => Math.abs(ls - s) <= 1) && !(fanOn && s < 8);
      if (!near) {
        const av = (menu ? 0.4 : 0.52) * (menu ? 1 : lyK) * (s % 4 === 2 ? 1 : 0.72);
        vLyre(tt, up([0, 1, 2, 3, 2, 1][((s >> 1) + bi) % 6]), av, menu ? 1.3 : 0.9, true);
        if (ex > 0.01 && s % 4 === 0 && !menu) vLyre(tt + 0.01, up([0, 1, 2, 3, 2, 1][((s >> 1) + bi) % 6]) + 12, 0.3 * ex, 0.6, true);
      }
    }
  }
}

// Yumuşatılmış tehlike değerini now'a kadar ilerlet (üstel yaklaşım)
function tensStep(now) {
  const dt = Math.max(0, now - tensT); tensT = now;
  tens += (tensTarget - tens) * (1 - Math.exp(-dt / (tensTarget > tens ? T_UP : T_DOWN)));
}
// Ses parametrelerini hedefe yumuşakça yönlendir (atlama yok: mevcut değerden başlar)
function tensAudio(now) {
  if (!ctx || !mainLp) return;
  const tau = tensTarget > tens ? T_UP : T_DOWN;
  mainLp.frequency.cancelScheduledValues(now); mainLp.frequency.setValueAtTime(LP_LO + (LP_HI - LP_LO) * tens, now);
  mainLp.frequency.setTargetAtTime(LP_LO + (LP_HI - LP_LO) * tensTarget, now, tau);
  for (const bg of [bus.gain, dryBus.gain]) {
    bg.cancelScheduledValues(now); bg.setValueAtTime(1 - TRIM * tens, now);
    bg.setTargetAtTime(1 - TRIM * tensTarget, now, tau);
  }
}

function tick() {
  if (!ctx || !running) return;
  tensStep(ctx.currentTime);
  while (nextT < ctx.currentTime + LOOKAHEAD) {
    scheduleStep(Math.max(nextT, ctx.currentTime + 0.03), step, bar);   // geç kalan nota hemen değil, kısa payla başlasın (tık sesi olmasın)
    nextT += stepDur();
    if (++step >= SPB) { step = 0; bar = (bar + 1) % (mode === 'menu' ? MENU_BARS : TOTAL_BARS); if (bar === 0) loopN++; }
  }
}



// ---- Altın etki sesleri (kısa, yumuşak; sessizde / ses kapalıyken hiçbir şey yapmaz) ----
let noiseBuf = null, sfxLive = 0;
function noiseBuffer() {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const len = Math.floor(ctx.sampleRate * 1.0);
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
// filtreli gürültü: f0 -> f1 süpürme, a: [atak, ömür], v: seviye
function sfxNoise(out, t, type, f0, f1, q, atk, dur, v) {
  const n = ctx.createBufferSource(); n.buffer = noiseBuffer();
  const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  n.connect(f); f.connect(g); g.connect(out);
  n.start(t, Math.random() * 0.5); n.stop(t + dur + 0.03);
}
function sfxTone(out, t, type, f0, f1, atk, dur, v, vib) {
  const o = ctx.createOscillator(); o.type = type;
  o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out);
  if (vib) {
    const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1];
    l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05);
  }
  o.start(t); o.stop(t + dur + 0.05);
}
const SFX = {
  tokmak(o, t) {
    [[0, 1], [0.15, 0.65]].forEach(([d, v]) => {
      sfxTone(o, t + d, 'sine', 125, 100, 0.004, 0.2, 0.75 * v);
      sfxNoise(o, t + d, 'bandpass', 1500, 1100, 1.4, 0.002, 0.05, 0.9 * v);
    });
    sfxTone(o, t + 0.15, 'triangle', 320, 290, 0.004, 0.3, 0.1);   // ahşap tınısı
    sfxNoise(o, t + 0.15, 'bandpass', 620, 560, 7, 0.004, 0.32, 0.25);
  },
  kilic(o, t) {
    sfxNoise(o, t, 'bandpass', 1200, 7000, 1.1, 0.12, 0.27, 0.5);
    sfxNoise(o, t + 0.05, 'highpass', 3000, 6500, 0.7, 0.1, 0.22, 0.18);
    [[1240, 0.2, 0.5], [1870, 0.12, 0.38], [2630, 0.08, 0.28]].forEach(([f, v, d]) => sfxTone(o, t + 0.25, 'sine', f, f, 0.004, d, v));
  },
  kalem(o, t) {
    let d = 0;
    const n = 4 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const f = 3000 + Math.random() * 2000;
      sfxNoise(o, t + d, 'bandpass', f, f * (0.85 + Math.random() * 0.3), 2.5, 0.006, 0.035 + Math.random() * 0.03, 0.5);
      d += 0.045 + Math.random() * 0.05;
    }
    sfxNoise(o, t + d + 0.03, 'bandpass', 900, 700, 1.5, 0.002, 0.04, 0.45);
    sfxTone(o, t + d + 0.03, 'sine', 220, 160, 0.002, 0.07, 0.2);
  },
  paragraf(o, t) {
    sfxNoise(o, t, 'bandpass', 3200, 1100, 0.9, 0.015, 0.3, 0.5);
    sfxTone(o, t + 0.2, 'sine', 1760, 1760, 0.006, 0.5, 0.16);
    sfxTone(o, t + 0.2, 'sine', 3520, 3520, 0.006, 0.3, 0.04);
  },
  sutun(o, t) {
    sfxNoise(o, t, 'lowpass', 160, 380, 0.7, 0.35, 0.5, 0.8);
    sfxTone(o, t, 'sine', 62, 90, 0.4, 0.55, 0.45);
    [[196, 0.22], [293.7, 0.12]].forEach(([f, v]) => sfxTone(o, t + 0.45, 'sine', f, f, 0.02, 0.35, v));
  },
  kanun(o, t) {
    sfxTone(o, t, 'sine', 95, 50, 0.004, 0.3, 0.85);
    sfxNoise(o, t, 'lowpass', 700, 300, 0.8, 0.003, 0.14, 0.7);
    [[1318.5, 0.3], [1975.5, 0.36]].forEach(([f, d], i) => {
      sfxTone(o, t + 0.26 + i * 0.1, 'triangle', f, f, 0.004, 0.32, 0.22);
      sfxTone(o, t + 0.26 + i * 0.1, 'sine', f * 2, f * 2, 0.004, 0.18, 0.06);
    });
  },
  terazi(o, t) {
    sfxTone(o, t, 'sine', 880, 440, 0.18, 0.7, 0.3, [5.5, 9]);
    sfxTone(o, t, 'sine', 1320, 660, 0.2, 0.6, 0.06, [5.5, 12]);
    sfxNoise(o, t + 0.5, 'bandpass', 2400, 2200, 6, 0.002, 0.04, 0.3);
    sfxTone(o, t + 0.5, 'sine', 1500, 1400, 0.002, 0.06, 0.08);
  },
};
function stopTimer() { if (timer) { clearInterval(timer); timer = null; } }

function resetPlayback() {
  const now = ctx.currentTime;
  stopTimer();
  paused = false; running = true;
  level = 0; curLevel = 0; tier = 0; ex = 0; step = 0; bar = 0; loopN = 0; fanOn = false; useSamp = sampReady;
  tensTarget = 0; tens = 0; tensT = now;
  mainLp.frequency.cancelScheduledValues(now); mainLp.frequency.setValueAtTime(LP_LO, now);
  for (const bg of [bus.gain, dryBus.gain]) { bg.cancelScheduledValues(now); bg.setValueAtTime(1, now); }
  holdG.gain.cancelScheduledValues(now); holdG.gain.setValueAtTime(1, now);
  resetRamps(0);
  for (const [n, p] of [['send', sendG.gain], ['fb', fbG.gain], ['dlf', dlyLp.frequency]]) { p.cancelScheduledValues(now); p.setValueAtTime(LV[0][n], now); }
  if (!hidden) ctx.resume();
  nextT = now + 0.15;
  if (!muted) timer = setInterval(tick, TICK_MS);   // v279: müzik kapalıyken zamanlayıcı kurulmaz (yeni düğüm üretilmez); açılınca setMuted başlatır
}
// Sesin hazır olup olmadığı (efekt açık, sayfa görünür); askıdaki bağlam ilk harekette açılır
const sfxReady = () => !!ctx && !sfxMuted && !hidden && ctx.state !== 'closed';

export const music = {
  // Kullanıcı hareketi içinde çağrılmalı (ilk dokunuş, Oyna / Tekrar oyna)
  init() {
    try {
      if (!ctx && !build()) return;
      if (ctx.state === 'suspended' && !hidden) ctx.resume();
    } catch (_) { /* yoksay */ }
  },
  // v289: açılıştaki yükleme ekranı: bütün örnekler çözülünce biter
  yukle() { this.init(); if (ctx) ensureMenuRev(); return ctx ? loadSamples() : Promise.resolve(); },
  // Oyun müziği: menüden (ya da sessizlikten) ~1 sn çapraz solmayla girer
  start() {
    try {
      if (!ctx) this.init();
      if (!ctx) return;
      if (!sampReady && !sampLoading) loadSamples();
      clearTimeout(menuTm); menuTm = null;
      mode = 'game';
      menuRev(false);
      newSession(GAME_VOL, 1.0);
      resetPlayback();
    } catch (_) { /* yoksay */ }
  },
  // Menü müziği: daha yavaş, kısık, gerilimsiz; zaten çalıyorsa dokunmaz. delayMs: oyun bitişi sesinden sonra girmek için
  startMenu(delayMs = 0) {
    clearTimeout(menuTm); menuTm = null;
    if (delayMs > 0) { menuTm = setTimeout(() => { menuTm = null; this.startMenu(0); }, delayMs); return; }
    try {
      if (!ctx) this.init();
      if (!ctx) return;
      if (!sampReady && !sampLoading) loadSamples();
      if (running && mode === 'menu') return;
      mode = 'menu';
      menuRev(true);
      newSession(MENU_VOL, running ? 1.0 : 1.6);
      resetPlayback();
    } catch (_) { /* yoksay */ }
  },
  cancelMenu() { clearTimeout(menuTm); menuTm = null; },
  get mode() { return running ? mode : 'off'; },
  // Duraklatma: bağlamı askıya almadan (arayüz tıkları çalsın diye) zamanlayıcıyı durdurup müziği kıs
  pause() {
    paused = true;
    try {
      if (!ctx || !running) return;
      stopTimer();
      const t = ctx.currentTime;
      holdG.gain.cancelScheduledValues(t); holdG.gain.setValueAtTime(holdG.gain.value, t); holdG.gain.linearRampToValueAtTime(0.0001, t + 0.25);
    } catch (_) { /* yoksay */ }
  },
  resume() {
    paused = false;
    try {
      if (!ctx || !running) return;
      const t = ctx.currentTime;
      holdG.gain.cancelScheduledValues(t); holdG.gain.setValueAtTime(Math.max(holdG.gain.value, 0.0001), t); holdG.gain.linearRampToValueAtTime(1, t + 0.3);
      stopTimer(); nextT = t + 0.1; if (!muted) timer = setInterval(tick, TICK_MS);   // v279
    } catch (_) { /* yoksay */ }
  },
  // Sayfa gizlenince bağlamı gerçekten askıya al (pil), görününce aç
  setHidden(h) {
    hidden = !!h;
    try { if (ctx) { if (hidden) ctx.suspend(); else ctx.resume(); } } catch (_) { /* yoksay */ }
  },
  fadeOut(dur = 1.2) {   // (kaynaklar doğal ömrüyle biter; fade düğümleri 'newSession' ile temizlenir)
    if (!ctx || !running) return;
    running = false; stopTimer();
    try {
      const t = ctx.currentTime;
      for (const f of [fade, dfade]) {
        f.gain.cancelScheduledValues(t);
        f.gain.setValueAtTime(Math.max(f.gain.value, 0.0001), t);
        f.gain.linearRampToValueAtTime(0.0001, t + dur);
      }
    } catch (_) { /* yoksay */ }
  },
  // Büyük efektlerde müziği kıs (varsayılan -6 dB, ~0.4 sn)
  duck(amount = 0.5, hold = 0.25) {
    if (!ctx || !duckG) return;
    try {
      const t = ctx.currentTime, g = duckG.gain;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(amount, t + 0.03);
      g.setValueAtTime(amount, t + 0.03 + hold); g.linearRampToValueAtTime(1, t + 0.03 + hold + 0.25);
    } catch (_) { /* yoksay */ }
  },
  // efekt kitaplığı (sfx.js) için ortak ses çekirdeği
  core() {
    return ctx && sfxIn ? { ctx, out: sfxIn, wet: wetIn, noise: noiseBuffer, tone: sfxTone, noiseTo: sfxNoise, hz } : null;
  },
  sfxReady,
  // Bekleyen seviye; bir sonraki ölçü başında çapraz solmayla uygulanır (start öncesi/duraklatılmışken de güvenli)
  // Her tam sayı >= 0 geçerli (sonsuz mod dahil): katman tablosu 3'te doyar, daha yükseği tempo / ton / ek enerji katar
  setLevel(i) { const n = Number(i); level = Number.isFinite(n) ? Math.max(0, Math.min(MAX_LVL, Math.floor(n))) : 0; },
  // Tehlike 0..1 (yığın yüksekliği); atak ~1.5 sn, gevşeme ~3 sn. Çalmıyorken yalnızca hedefi saklar.
  setTension(x) {
    const n = Number(x);
    tensTarget = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0;
    try { if (ctx && running) { const now = ctx.currentTime; tensStep(now); tensAudio(now); } } catch (_) { /* yoksay */ }
  },
  isMuted() { return muted; },
  setMuted(m) {
    muted = !!m;
    try { localStorage.setItem(LS_KEY, muted ? 'off' : 'on'); } catch (_) { /* yoksay */ }
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : MUSIC_GAIN, ctx.currentTime, 0.05);
    // v279: kapalıyken zamanlayıcıyı durdur (kaynak/kazanç üretimi biter); açılınca aynı mod/seviye/adımdan, duraklatılmamışsa yeniden başlat
    try {
      if (muted) stopTimer();
      else if (ctx && running && !paused && !timer) { nextT = ctx.currentTime + 0.1; timer = setInterval(tick, TICK_MS); }
    } catch (_) { /* yoksay */ }
  },
  isSfxMuted() { return sfxMuted; },
  setSfxMuted(m) {
    sfxMuted = !!m;
    try { localStorage.setItem(LS_SFX, sfxMuted ? 'off' : 'on'); } catch (_) { /* yoksay */ }
    if (sfxMaster && ctx) sfxMaster.gain.setTargetAtTime(sfxMuted ? 0 : SFX_GAIN, ctx.currentTime, 0.03);
  },
  // Altın parça duyurusu: yumuşak, parlak iki parçalı çınlama
  chime() {
    if (!sfxReady() || !sfxIn) return;
    try {
      const t = ctx.currentTime + 0.01;
      for (const [f, v, d, off, type] of [[1318.5, 0.5, 0.75, 0, 'sine'], [1976, 0.32, 0.7, 0.06, 'triangle'], [2637, 0.14, 0.5, 0.06, 'sine'], [659.3, 0.22, 0.9, 0, 'sine'], [3951, 0.05, 0.35, 0.1, 'sine']]) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = type; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + off);
        g.gain.linearRampToValueAtTime(v, t + off + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, t + off + d);
        o.connect(g); g.connect(sfxIn);
        o.start(t + off); o.stop(t + off + d + 0.05);
      }
    } catch (_) { /* yoksay */ }
  },
  // Satır silme: yumuşak tahta tokmak darbesi
  knock() {
    if (!sfxReady() || !sfxIn) return;
    try {
      const t = ctx.currentTime + 0.01;
      const len = Math.floor(ctx.sampleRate * 0.08);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      const n = ctx.createBufferSource(); n.buffer = buf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 1.2;
      const ng = ctx.createGain(); ng.gain.value = 0.9;
      n.connect(bp); bp.connect(ng); ng.connect(sfxIn);
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(65, t + 0.12);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.7, t + 0.004); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(og); og.connect(sfxIn);
      n.start(t); o.start(t); o.stop(t + 0.25);
    } catch (_) { /* yoksay */ }
  },
  // Altın etki sesi (kind: tokmak|kilic|kalem|paragraf|sutun|kanun|terazi); vol 0..1
  sfx(kind, vol = 1) {
    if (!sfxReady() || !sfxIn || !SFX[kind] || sfxLive >= 3) return;
    try {
      const out = ctx.createGain(); out.gain.value = Math.max(0, Math.min(1, vol)) * 0.6;
      out.connect(sfxIn); sfxLive++;
      SFX[kind](out, ctx.currentTime + 0.01);
      setTimeout(() => { sfxLive = Math.max(0, sfxLive - 1); try { out.disconnect(); } catch (_) { /* yoksay */ } }, 1100);
    } catch (_) { /* yoksay */ }
  },
  // Rehber demosu için: yalnızca ses zaten çalışıyorsa ve kapalı değilse (asla sesi başlatmaz)
  isLive() { return sfxReady() && ctx.state === 'running'; },
};
