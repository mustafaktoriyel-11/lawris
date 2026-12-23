// Lex Stack - service worker: sayfa/JS/CSS önce ağ (her zaman güncel), ağ yoksa önbellek (çevrimdışı).
// v284: görsel/ses/yazı tipinin içerik özeti (OZET, araclar/paketle.mjs üretir) değişmediyse yeni sürüm onu ağdan indirmez, eski önbellekten taşır.
// v103: görsel, ses ve yazı tipi önbellek-önce: her açılışta 1–2 MB'ı ağda yeniden doğrulamak telefonda 30–50 sn sürüyordu
// (Deneme raporu: Forum 7,5 sn, Rostra 18 sn). (v283'e dek her sürümde baştan indirilirdi);
// bu yüzden bir görsel değişince sürüm artırılmalı (zaten kural).
const CACHE = 'lexstack-v325';
const CORE = ['./', 'index.html', 'stil.css', 'manifest.webmanifest', 'privacy.html', 'privacy-en.html', 'privacy-es.html', 'privacy-pt.html',
  'js/oyun.js', 'js/mermer-oy.js', 'js/mermer-is.js', 'img/menu-tapinak.webp', 'img/menu-tapinak-kis.webp', 'img/menu-tapinak-gece.webp', 'img/menu-tapinak-kis-gece.webp', 'img/menu-tapinak-uzak.webp', 'img/menu-tapinak-kis-uzak.webp', 'img/menu-tapinak-gece-uzak.webp', 'img/menu-tapinak-kis-gece-uzak.webp', 'img/sahne/1-forum.webp', 'img/sahne/2-bazilika.webp', 'img/sahne/3-rostra.webp', 'img/sahne/4-tabularium.webp', 'img/sahne/5-curia.webp', 'img/sahne/6-vesta.webp', 'img/sahne/7-palatium.webp', 'img/sahne/8-pantheon.webp', 'img/sahne/t1.webp', 'img/sahne/t2.webp', 'img/sahne/t3.webp', 'img/sahne/t4.webp', 'img/sahne/t5.webp', 'img/sahne/t6.webp', 'img/sahne/t7.webp', 'img/sahne/t8.webp', 'img/sahne/10-saturn.webp', 'img/sahne/10-saturn-gece.webp', 'img/sahne/t10.webp', 'img/sahne/11-concilium.webp', 'img/sahne/t11.webp', 'img/sahne/9-atrium.webp', 'js/00-android.js', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png', 'img/logo-lexstack.svg', 'img/logo-tas.svg', 'img/logo-a.svg'];
// Gerçek çalgı örnekleri (müzik motoru tembel yükler; çevrimdışı için önceden önbelleğe alınır)
const AUDIO = ['charp_A2.mp3', 'charp_A4.mp3', 'charp_B3.mp3', 'charp_C3.mp3', 'charp_D2.mp3', 'charp_D4.mp3', 'charp_E3.mp3', 'charp_F2.mp3', 'charp_F4.mp3', 'charp_G3.mp3', 'clap1.mp3', 'clap2.mp3', 'dar_doum1.mp3', 'dar_doum2.mp3', 'dar_ka1.mp3', 'dar_ka2.mp3', 'dar_slap1.mp3', 'dar_tek1.mp3', 'dar_tek2.mp3', 'fcym1.mp3', 'fdrum_doum1.mp3', 'fdrum_doum2.mp3', 'fdrum_tak1.mp3', 'fdrum_tek1.mp3', 'fdrum_tek2.mp3', 'hc_As3.mp3', 'hc_As4.mp3', 'hc_C4.mp3', 'hc_C5.mp3', 'hc_D4.mp3', 'hc_D5.mp3', 'hc_E4.mp3', 'hc_E5.mp3', 'hc_Fs4.mp3', 'harp_As3.mp3', 'harp_As4.mp3', 'harp_As5.mp3', 'harp_C3.mp3', 'harp_C4.mp3', 'harp_C5.mp3', 'harp_C6.mp3', 'harp_D3.mp3', 'harp_D4.mp3', 'harp_D5.mp3', 'harp_D6.mp3', 'harp_E3.mp3', 'harp_E4.mp3', 'harp_E5.mp3', 'harp_E6.mp3', 'harp_Fs3.mp3', 'harp_Fs4.mp3', 'harp_Fs5.mp3', 'harp_Fs6.mp3', 'harp_Gs3.mp3', 'harp_Gs4.mp3', 'harp_Gs5.mp3', 'harp_Gs6.mp3', 'psal_As5.mp3', 'psal_C5.mp3', 'psal_C6.mp3', 'psal_D5.mp3', 'psal_D6.mp3', 'psal_E5.mp3', 'psal_E6.mp3', 'psal_Fs5.mp3', 'psal_Fs6.mp3', 'psal_Gs5.mp3', 'psalb_C5.mp3', 'psalb_C6.mp3', 'psalb_E5.mp3', 'psalb_E6.mp3', 'psalb_Gs5.mp3', 'recS_l_As6.mp3', 'recS_l_E6.mp3', 'recS_l_Fs6.mp3', 'recS_s_As6.mp3', 'recS_s_E6.mp3', 'recS_s_Fs6.mp3', 'rec_l_As4.mp3', 'rec_l_As5.mp3', 'rec_l_D5.mp3', 'rec_l_D6.mp3', 'rec_l_Fs5.mp3', 'rec_s_As4.mp3', 'rec_s_As5.mp3', 'rec_s_C5.mp3', 'rec_s_C6.mp3', 'rec_s_D5.mp3', 'rec_s_D6.mp3', 'rec_s_E5.mp3', 'rec_s_Fs5.mp3', 'rec_s_Gs5.mp3', 'shk1.mp3', 'shk2.mp3', 'shk3.mp3', 'shk4.mp3', 'tamb_hit1.mp3', 'tamb_hit2.mp3', 'tamb_shake1.mp3', 'sfx_wood1.mp3', 'sfx_wood2.mp3', 'sfx_wood3.mp3', 'sfx_tick.mp3', 'sfx_clav1.mp3', 'sfx_clav2.mp3', 'sfx_cajon1.mp3', 'sfx_cajon2.mp3', 'sfx_cajon3.mp3', 'sfx_timp.mp3', 'sfx_timpL.mp3', 'sfx_bd.mp3', 'sfx_seal.mp3', 'sfx_slap1.mp3', 'sfx_slap2.mp3', 'sfx_rustle.mp3', 'sfx_tb_D4.mp3', 'sfx_tb_A4.mp3', 'sfx_tb_D5.mp3', 'sfx_gl_G5.mp3', 'sfx_gl_C6.mp3', 'sfx_fcym.mp3', 'sfx_hbell.mp3', 'sfx_tri.mp3', 'sfx_chimes.mp3', 'sfx_gong.mp3'].map((n) => 'audio/' + n);

// OZET-BAS (üretilmiş satır; elle düzenleme)
const OZET = {"audio/charp_A2.mp3":"XMWqKvsR","audio/charp_A4.mp3":"0ziWEKfX","audio/charp_B3.mp3":"IpOWPC_G","audio/charp_C3.mp3":"qgyHzwI9","audio/charp_D2.mp3":"-LwGCOGm","audio/charp_D4.mp3":"8RRru8Wa","audio/charp_E3.mp3":"ycR-YmCF","audio/charp_F2.mp3":"e2sFgjAz","audio/charp_F4.mp3":"2enpQPau","audio/charp_G3.mp3":"h4mQUoyN","audio/clap1.mp3":"6iDGEGkz","audio/clap2.mp3":"nTTONUCB","audio/dar_doum1.mp3":"D9S_6CG9","audio/dar_doum2.mp3":"W_3h8L9l","audio/dar_ka1.mp3":"x7i_uX2U","audio/dar_ka2.mp3":"ZR2LvGcr","audio/dar_slap1.mp3":"A0X4vknX","audio/dar_tek1.mp3":"UhPOaDS0","audio/dar_tek2.mp3":"b7FEBU3x","audio/fcym1.mp3":"kJvfAbNq","audio/fdrum_doum1.mp3":"z4mE1y1U","audio/fdrum_doum2.mp3":"6jPOSnn-","audio/fdrum_tak1.mp3":"e57KmfAd","audio/fdrum_tek1.mp3":"0KQoSbKy","audio/fdrum_tek2.mp3":"eLMtRhoW","audio/harp_As3.mp3":"EvBXSbWT","audio/harp_As4.mp3":"Kv9Ud9iw","audio/harp_As5.mp3":"el4uclWQ","audio/harp_C3.mp3":"BjC24D3f","audio/harp_C4.mp3":"PnXTTqw1","audio/harp_C5.mp3":"zvenB8F2","audio/harp_C6.mp3":"KtYphWzr","audio/harp_D3.mp3":"Fupme6gs","audio/harp_D4.mp3":"dIoMee6D","audio/harp_D5.mp3":"lG0W_aU9","audio/harp_D6.mp3":"q_QGbrHZ","audio/harp_E3.mp3":"-EAgHnaR","audio/harp_E4.mp3":"1dm_q3Xn","audio/harp_E5.mp3":"LELm8574","audio/harp_E6.mp3":"isHTJSzN","audio/harp_Fs3.mp3":"xA0rZbVb","audio/harp_Fs4.mp3":"kC6KOAmk","audio/harp_Fs5.mp3":"tnoBejXn","audio/harp_Fs6.mp3":"_Yoy8fS2","audio/harp_Gs3.mp3":"iUYutBrx","audio/harp_Gs4.mp3":"M2wLhtsK","audio/harp_Gs5.mp3":"wJfM4HS4","audio/harp_Gs6.mp3":"otJTB226","audio/hc_As3.mp3":"d3Dct68G","audio/hc_As4.mp3":"CPtWeIdp","audio/hc_C4.mp3":"Ww2boENj","audio/hc_C5.mp3":"UGF0Uvz6","audio/hc_D4.mp3":"0J31SDDx","audio/hc_D5.mp3":"DiaowQeJ","audio/hc_E4.mp3":"ocESTDxA","audio/hc_E5.mp3":"7_PLC_dz","audio/hc_Fs4.mp3":"CDvV3DA0","audio/psal_As5.mp3":"fpJGX8ky","audio/psal_C5.mp3":"LbJfFOMF","audio/psal_C6.mp3":"1DsxLTlw","audio/psal_D5.mp3":"Nz_Y2doi","audio/psal_D6.mp3":"koVPRPYH","audio/psal_E5.mp3":"G1LmqwYf","audio/psal_E6.mp3":"Zb9ABi2S","audio/psal_Fs5.mp3":"oyXXF9li","audio/psal_Fs6.mp3":"Zqvx6tck","audio/psal_Gs5.mp3":"58UJv186","audio/psalb_C5.mp3":"18gS-AeK","audio/psalb_C6.mp3":"eM0Uf4_e","audio/psalb_E5.mp3":"KFxLMO5F","audio/psalb_E6.mp3":"-GZP2QCo","audio/psalb_Gs5.mp3":"QT_BSr9U","audio/recS_l_As6.mp3":"l-1dLxMD","audio/recS_l_E6.mp3":"LzP_Hcs3","audio/recS_l_Fs6.mp3":"TboZ_sNd","audio/recS_s_As6.mp3":"V1NudtSO","audio/recS_s_E6.mp3":"LDlHk2bE","audio/recS_s_Fs6.mp3":"h1dYTIsL","audio/rec_l_As4.mp3":"BPa11bdX","audio/rec_l_As5.mp3":"UkogIxmV","audio/rec_l_D5.mp3":"ft5Pok1T","audio/rec_l_D6.mp3":"magng1mu","audio/rec_l_Fs5.mp3":"b2TGyMnr","audio/rec_s_As4.mp3":"jCeKlmM3","audio/rec_s_As5.mp3":"2fjTcA6u","audio/rec_s_C5.mp3":"vSa2l-j1","audio/rec_s_C6.mp3":"COIT3aOr","audio/rec_s_D5.mp3":"rAYDxZRl","audio/rec_s_D6.mp3":"ym547Z8M","audio/rec_s_E5.mp3":"RU-uMiDF","audio/rec_s_Fs5.mp3":"S3uGzvJQ","audio/rec_s_Gs5.mp3":"oGXP9p5I","audio/sfx_bd.mp3":"5mDk7DU6","audio/sfx_cajon1.mp3":"2XzgcNiC","audio/sfx_cajon2.mp3":"h2AQbJuq","audio/sfx_cajon3.mp3":"_MvYq1so","audio/sfx_chimes.mp3":"7NzmglqZ","audio/sfx_clav1.mp3":"N2iukxqD","audio/sfx_clav2.mp3":"9Txqmfq5","audio/sfx_fcym.mp3":"eGhLcSD2","audio/sfx_gl_C6.mp3":"773kAkCT","audio/sfx_gl_G5.mp3":"DBu9CPHA","audio/sfx_gong.mp3":"qMWT3Z_M","audio/sfx_hbell.mp3":"g2aZCUjl","audio/sfx_rustle.mp3":"UvFB6J3D","audio/sfx_seal.mp3":"msraJBGP","audio/sfx_slap1.mp3":"Z6xkusBh","audio/sfx_slap2.mp3":"rMastWmR","audio/sfx_tb_A4.mp3":"APwPGhGh","audio/sfx_tb_D4.mp3":"WufD_uWc","audio/sfx_tb_D5.mp3":"HlMdf_yf","audio/sfx_tick.mp3":"GPQlxqIq","audio/sfx_timp.mp3":"Dj4YVs5b","audio/sfx_timpL.mp3":"irIaeHbO","audio/sfx_tri.mp3":"y9UH3zqV","audio/sfx_wood1.mp3":"D9egx__4","audio/sfx_wood2.mp3":"ZHtRbqPl","audio/sfx_wood3.mp3":"CSFihVVE","audio/shk1.mp3":"ixMTzOSj","audio/shk2.mp3":"MxiOVQmE","audio/shk3.mp3":"cLP9dWM_","audio/shk4.mp3":"CJKm7wcz","audio/tamb_hit1.mp3":"GG_xzL4t","audio/tamb_hit2.mp3":"IbfHjBlD","audio/tamb_shake1.mp3":"25L9o2Cb","icons/apple-touch-icon.png":"bMtXk70T","icons/icon-192.png":"SlAnGGf7","icons/icon-512.png":"FhhjU69O","icons/icon-maskable-512.png":"-rISkbwF","img/kucuk/alx.webp":"HcVwHieF","img/kucuk/atl.webp":"HViB1nz2","img/kucuk/ays.webp":"vO1I6bDl","img/kucuk/bbl.webp":"GidwmUT5","img/kucuk/chi.webp":"QCq5nELF","img/kucuk/efs.webp":"DOa3ig5N","img/kucuk/gug.webp":"jNipgaP_","img/kucuk/kol.webp":"O3eK4jMi","img/kucuk/ptr.webp":"JRexte59","img/kucuk/sgv.webp":"-f0xygbA","img/kucuk/sth.webp":"pq0tUdtj","img/kucuk/tapinak-kis.webp":"OvKAIaEA","img/kucuk/tapinak.webp":"9qDE0Duk","img/kucuk/yrd-iudex.webp":"Aq-f4vnq","img/kucuk/yrd-liberator.webp":"9rI782e0","img/kucuk/yrd-sacerdos.webp":"HvO4Njc4","img/logo-a.svg":"XVb1LMMr","img/logo-lexstack.svg":"OUXBuB0C","img/logo-tas.svg":"QPJy4G6q","img/menu-alx-gece-uzak.webp":"OOIB-hHr","img/menu-alx-gece.webp":"KFIDwOI9","img/menu-alx-su.png":"GAqhJhCe","img/menu-alx-uzak.webp":"Yargs3tF","img/menu-alx.webp":"PJwObu2P","img/menu-atl-gece-uzak.webp":"m0NuF33E","img/menu-atl-gece.webp":"ulvSjPb_","img/menu-atl-uzak.webp":"J7wKrQSh","img/menu-atl.webp":"1v8f7l6d","img/menu-ays-gece-uzak.webp":"Sl0h67i1","img/menu-ays-gece.webp":"i7nuwgnd","img/menu-ays-uzak.webp":"ysne2Eg1","img/menu-ays.webp":"cbLbLhAu","img/menu-bbl-gece-uzak.webp":"4_FN2hVz","img/menu-bbl-gece.webp":"cuvTgJlC","img/menu-bbl-palm.png":"hakLPYbF","img/menu-bbl-uzak.webp":"4BJ4dzai","img/menu-bbl.webp":"gSnzQBwH","img/menu-chi-gece-uzak.webp":"1VW-m04L","img/menu-chi-gece.webp":"i92_rQxz","img/menu-chi-orman.png":"FXa63N5Y","img/menu-chi-uzak.webp":"Az6DUJO8","img/menu-chi.webp":"r3cOegM7","img/menu-efs-gece-uzak.webp":"h531rv9S","img/menu-efs-gece.webp":"H7UUSJDv","img/menu-efs-uzak.webp":"x2JegGUe","img/menu-efs.webp":"9VkZe7Up","img/menu-gug-fener.png":"6EJ_Qffw","img/menu-gug-gece-uzak.webp":"6e4yOYXd","img/menu-gug-gece.webp":"FfGDXPz_","img/menu-gug-uzak.webp":"EyZqWBk3","img/menu-gug.webp":"lJcjIiIO","img/menu-kol-bez.png":"jS2UIdUP","img/menu-kol-gece-uzak.webp":"VqbrRkq3","img/menu-kol-gece.webp":"b-Dtv8mS","img/menu-kol-uzak.webp":"6SsTYDLI","img/menu-kol.webp":"Hn5U8qiq","img/menu-ptr-gece-uzak.webp":"5ptvvJ_R","img/menu-ptr-gece.webp":"mnqmnS5I","img/menu-ptr-heykel.png":"aI5E6lI6","img/menu-ptr-uzak.webp":"5lRpvpmc","img/menu-ptr.webp":"dkWJglry","img/menu-sgv-gece-uzak.webp":"SmqVcou1","img/menu-sgv-gece.webp":"Lqs2Oi6M","img/menu-sgv-uzak.webp":"pqFqJOJq","img/menu-sgv.webp":"V55WC2WD","img/menu-sth-gece-uzak.webp":"bZb916Jv","img/menu-sth-gece.webp":"q0F1V-fj","img/menu-sth-uzak.webp":"jlgih_D6","img/menu-sth.webp":"u0Dh5Qju","img/menu-tapinak-gece-uzak.webp":"1pwhsQOj","img/menu-tapinak-gece.webp":"Ue8y686F","img/menu-tapinak-kis-gece-uzak.webp":"XmKHwjer","img/menu-tapinak-kis-gece.webp":"v6ZoaOYp","img/menu-tapinak-kis-uzak.webp":"8-_EsCX1","img/menu-tapinak-kis.webp":"cFHWg-kk","img/menu-tapinak-uzak.webp":"O5Jy1WQA","img/menu-tapinak.webp":"IRmBynCP","img/sahne/1-forum.webp":"qGtuLucE","img/sahne/10-saturn-gece.webp":"QyDXjEDc","img/sahne/10-saturn.webp":"5-nHvY-I","img/sahne/11-concilium.webp":"Yzanh8fS","img/sahne/2-bazilika.webp":"dKhn8xEp","img/sahne/3-rostra.webp":"8sV8DFGX","img/sahne/4-tabularium.webp":"SgEHKpI9","img/sahne/5-curia.webp":"FZgDZH9-","img/sahne/6-vesta.webp":"2okswAan","img/sahne/7-palatium.webp":"cNmlXW6E","img/sahne/8-pantheon.webp":"sWuuDyAR","img/sahne/9-atrium.webp":"zIZQqasS","img/sahne/t1.webp":"227Ydxzt","img/sahne/t10.webp":"705TSrzZ","img/sahne/t11.webp":"R1uBwBez","img/sahne/t2.webp":"4t1uR6PO","img/sahne/t3.webp":"CqP5EABS","img/sahne/t4.webp":"zyFvMoaA","img/sahne/t5.webp":"w5Xbu8vi","img/sahne/t6.webp":"rhkd9rjk","img/sahne/t7.webp":"6MZ90Tgv","img/sahne/t8.webp":"FiCl_JtY","img/sahne/t9.webp":"bXu1T2wn"};
// OZET-SON
const OZET_AD = 'ozet.json';   // önbellekte saklanan kayıt: bu önbellekteki dosyaların özetleri

// Kurulumda tarayıcının HTTP önbelleğini atla: yeni sürüm eski görseli önbelleğe almasın
const taze = (u) => new Request(u, { cache: 'reload' });
const DURAGAN = /\/(img|audio|fonts)\//;
const yol = (u) => new URL(u, self.registration.scope).href;
// Eski önbelleklerde özeti aynı olan dosyaları taşı; taşınanların listesini döndür
async function tasi(c) {
  const tamam = new Set();
  for (const ad of (await caches.keys()).filter((k) => k !== CACHE && k.startsWith('lexstack-')).reverse()) {
    try {
      const o = await caches.open(ad), k = await o.match(yol(OZET_AD)); if (!k) continue;
      const eski = await k.json();
      for (const u of Object.keys(OZET)) {
        if (tamam.has(u) || eski[u] !== OZET[u]) continue;
        const res = await o.match(yol(u), { ignoreSearch: true });
        if (res && res.ok) { await c.put(yol(u), res); tamam.add(u); }
      }
    } catch (_) { /* bu önbellek okunamadı: dosyalar ağdan iner */ }
  }
  return tamam;
}
async function kur() {
  const c = await caches.open(CACHE), tamam = await tasi(c);
  const kod = CORE.filter((u) => !OZET[u]), gorsel = CORE.filter((u) => OZET[u] && !tamam.has(u)), ses = AUDIO.filter((u) => !tamam.has(u));
  await c.put(yol(OZET_AD), new Response(JSON.stringify(OZET), { headers: { 'content-type': 'application/json' } }));
  await c.addAll(kod.map(taze)).catch(() => {});
  // v286: aynı anda en çok 2 dosya (eskiden 100+ istek birden: J8'de oyunun ilk dakikasını takıltıyordu)
  const ekle = async (l) => { const q = [...l], is = async () => { while (q.length) { const u = q.shift(); await c.add(taze(u)).catch(() => {}); } }; await Promise.all([is(), is()]); };
  await ekle(gorsel); await ekle(ses);
}
self.addEventListener('install', (e) => {
  e.waitUntil(kur().catch(() => {}));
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
