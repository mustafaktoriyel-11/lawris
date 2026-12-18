// Lex Stack - service worker: sayfa/JS/CSS önce ağ (her zaman güncel), ağ yoksa önbellek (çevrimdışı).
// v103: görsel, ses ve yazı tipi önbellek-önce: her açılışta 1–2 MB'ı ağda yeniden doğrulamak telefonda 30–50 sn sürüyordu
// (Deneme raporu: Forum 7,5 sn, Rostra 18 sn). Bunlar her sürümde (CACHE adı değişince) baştan ve taze indirilir;
// bu yüzden bir görsel değişince sürüm artırılmalı (zaten kural).
const CACHE = 'lexstack-v280';
const CORE = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'privacy.html', 'privacy-en.html', 'privacy-es.html', 'privacy-pt.html',
  'js/main.js', 'js/aureus.js', 'js/board.js', 'js/pieces.js', 'js/mermer-oy.js', 'js/mermer-is.js', 'js/render.js', 'js/input.js', 'js/theme.js',
  'js/music.js', 'js/sfx.js', 'js/maskot.js', 'js/menuyigin.js', 'js/menucanli.js', 'js/menusoz.js', 'js/acilis.js', 'js/menupisir.js', 'js/skor.js', 'js/rehber.js', 'js/fx.js', 'js/roma.js', 'js/sahne.js', 'js/demo.js', 'js/deneme.js', 'js/i18n.js', 'js/gunluk.js', 'js/liberti.js', 'js/denarius.js', 'js/liberti-veri.js', 'js/album.js', 'js/magaza.js', 'js/langsw.js', 'js/olcum.js', 'js/otobot.js', 'img/menu-tapinak.webp', 'img/menu-tapinak-kis.webp', 'img/menu-tapinak-gece.webp', 'img/menu-tapinak-kis-gece.webp', 'img/menu-tapinak-uzak.webp', 'img/menu-tapinak-kis-uzak.webp', 'img/menu-tapinak-gece-uzak.webp', 'img/menu-tapinak-kis-gece-uzak.webp', 'img/sahne/1-forum.webp', 'img/sahne/2-bazilika.webp', 'img/sahne/3-rostra.webp', 'img/sahne/4-tabularium.webp', 'img/sahne/5-curia.webp', 'img/sahne/6-vesta.webp', 'img/sahne/7-palatium.webp', 'img/sahne/8-pantheon.webp', 'img/sahne/t1.webp', 'img/sahne/t2.webp', 'img/sahne/t3.webp', 'img/sahne/t4.webp', 'img/sahne/t5.webp', 'img/sahne/t6.webp', 'img/sahne/t7.webp', 'img/sahne/t8.webp', 'img/sahne/10-saturn.webp', 'img/sahne/10-saturn-gece.webp', 'img/sahne/t10.webp', 'img/sahne/11-concilium.webp', 'img/sahne/t11.webp', 'img/sahne/9-atrium.webp', 'js/00-android.js', 'js/haptic.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'img/logo-lexstack.svg', 'img/logo-tas.svg', 'img/logo-a.svg'];
// Gerçek çalgı örnekleri (müzik motoru tembel yükler; çevrimdışı için önceden önbelleğe alınır)
const AUDIO = ['charp_A2.mp3', 'charp_A4.mp3', 'charp_B3.mp3', 'charp_C3.mp3', 'charp_D2.mp3', 'charp_D4.mp3', 'charp_E3.mp3', 'charp_F2.mp3', 'charp_F4.mp3', 'charp_G3.mp3', 'clap1.mp3', 'clap2.mp3', 'dar_doum1.mp3', 'dar_doum2.mp3', 'dar_ka1.mp3', 'dar_ka2.mp3', 'dar_slap1.mp3', 'dar_tek1.mp3', 'dar_tek2.mp3', 'fcym1.mp3', 'fdrum_doum1.mp3', 'fdrum_doum2.mp3', 'fdrum_tak1.mp3', 'fdrum_tek1.mp3', 'fdrum_tek2.mp3', 'hc_As3.mp3', 'hc_As4.mp3', 'hc_C4.mp3', 'hc_C5.mp3', 'hc_D4.mp3', 'hc_D5.mp3', 'hc_E4.mp3', 'hc_E5.mp3', 'hc_Fs4.mp3', 'harp_As3.mp3', 'harp_As4.mp3', 'harp_As5.mp3', 'harp_C3.mp3', 'harp_C4.mp3', 'harp_C5.mp3', 'harp_C6.mp3', 'harp_D3.mp3', 'harp_D4.mp3', 'harp_D5.mp3', 'harp_D6.mp3', 'harp_E3.mp3', 'harp_E4.mp3', 'harp_E5.mp3', 'harp_E6.mp3', 'harp_Fs3.mp3', 'harp_Fs4.mp3', 'harp_Fs5.mp3', 'harp_Fs6.mp3', 'harp_Gs3.mp3', 'harp_Gs4.mp3', 'harp_Gs5.mp3', 'harp_Gs6.mp3', 'psal_As5.mp3', 'psal_C5.mp3', 'psal_C6.mp3', 'psal_D5.mp3', 'psal_D6.mp3', 'psal_E5.mp3', 'psal_E6.mp3', 'psal_Fs5.mp3', 'psal_Fs6.mp3', 'psal_Gs5.mp3', 'psalb_C5.mp3', 'psalb_C6.mp3', 'psalb_E5.mp3', 'psalb_E6.mp3', 'psalb_Gs5.mp3', 'recS_l_As6.mp3', 'recS_l_E6.mp3', 'recS_l_Fs6.mp3', 'recS_s_As6.mp3', 'recS_s_E6.mp3', 'recS_s_Fs6.mp3', 'rec_l_As4.mp3', 'rec_l_As5.mp3', 'rec_l_D5.mp3', 'rec_l_D6.mp3', 'rec_l_Fs5.mp3', 'rec_s_As4.mp3', 'rec_s_As5.mp3', 'rec_s_C5.mp3', 'rec_s_C6.mp3', 'rec_s_D5.mp3', 'rec_s_D6.mp3', 'rec_s_E5.mp3', 'rec_s_Fs5.mp3', 'rec_s_Gs5.mp3', 'shk1.mp3', 'shk2.mp3', 'shk3.mp3', 'shk4.mp3', 'tamb_hit1.mp3', 'tamb_hit2.mp3', 'tamb_shake1.mp3', 'sfx_wood1.mp3', 'sfx_wood2.mp3', 'sfx_wood3.mp3', 'sfx_tick.mp3', 'sfx_clav1.mp3', 'sfx_clav2.mp3', 'sfx_cajon1.mp3', 'sfx_cajon2.mp3', 'sfx_cajon3.mp3', 'sfx_timp.mp3', 'sfx_timpL.mp3', 'sfx_bd.mp3', 'sfx_seal.mp3', 'sfx_slap1.mp3', 'sfx_slap2.mp3', 'sfx_rustle.mp3', 'sfx_tb_D4.mp3', 'sfx_tb_A4.mp3', 'sfx_tb_D5.mp3', 'sfx_gl_G5.mp3', 'sfx_gl_C6.mp3', 'sfx_fcym.mp3', 'sfx_hbell.mp3', 'sfx_tri.mp3', 'sfx_chimes.mp3', 'sfx_gong.mp3'].map((n) => 'audio/' + n);

// Kurulumda tarayıcının HTTP önbelleğini atla: yeni sürüm eski görseli önbelleğe almasın
const taze = (u) => new Request(u, { cache: 'reload' });
const DURAGAN = /\/(img|audio|fonts)\//;
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE.map(taze)).then(() => Promise.all(AUDIO.map((u) => c.add(taze(u)).catch(() => {}))))).catch(() => {}));
  self.skipWaiting();
});
// Portre dizisi sürümü (liberti.js portreUrl ?s=N ile aynı); eski dizinin önbellekteki yüzleri taşınmaz
const PORTRE_S = '?s=2';
// Sürüm değişince indirilmiş portreler eski önbellekle silinmesin
function tasiPortreler(eski) {
  return caches.open(eski).then((o) => o.keys().then((reqs) => caches.open(CACHE).then((n) => Promise.all(reqs
    .filter((r) => { const u = new URL(r.url); return u.pathname.includes('/img/liberti/') && u.search === PORTRE_S; })
    .map((r) => o.match(r).then((res) => res && n.put(r, res))))))).catch(() => {});
}
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => tasiPortreler(k).then(() => caches.delete(k)))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  // Liberti portreleri: önbellek-önce (CORE'a girmez; sırası gelince indirilir, sonra çevrimdışı da görünür)
  if (new URL(req.url).pathname.includes('/img/liberti/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // Görsel, ses, yazı tipi: önbellek-önce (bu sürümün önbelleği), yoksa ağdan alıp sakla
  if (DURAGAN.test(new URL(req.url).pathname)) {
    e.respondWith(caches.open(CACHE).then((c) => c.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req).then((res) => {
      if (res && res.ok) c.put(req, res.clone());
      return res;
    }))).catch(() => fetch(req)));
    return;
  }
  e.respondWith(
    fetch(req, { cache: 'no-cache' }).then((res) => {
      if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html')))
  );
});
