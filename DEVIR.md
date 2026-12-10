# Lex Stack — Devir notu (9 Aralık 2026)

Yeni oturum bu dosyayı okuyup kaldığı yerden devam etsin. Depo: `mustafaktoriyel-11/lawris` (adı henüz "lexstack" olmadı, bkz. Yapılacaklar). web önbellek sürümü **v55**. **Oyun adresi: https://lexstack.lexodak.com/** (Cloudflare'de `lexstack` CNAME → `mustafaktoriyel-11.github.io`, gri bulut/DNS only; depoda `CNAME` dosyası). Eski github.io adresindeki tarayıcı kayıtları (skor, ayar, Deneme verisi) yeni adrese taşınmaz; Android uygulaması etkilenmez.

## Çalışma düzeni
- Kullanıcı Türkçe konuşur; işler Sonnet/Haiku alt ajanlarına dağıtılır (kota tasarrufu). Koordinatör: denetler, ekran görüntüsüne bakar, sürüm artırır, commit/push yapar.
- Push için kullanıcının açık onayı gerekir ("gönder"). Commit mesajına `[apk]` eklenirse GitHub Actions APK/AAB derler.
- **Sürüm kuralı (önemli):** `index.html` içindeki tüm `?v=N` (style.css, 00-android.js, main.js) ve importmap'teki her `./js/*.js?v=N` ile `sw.js` içindeki `CACHE = 'lexstack-vN'` hep birlikte artırılır. Yeni JS modülü → importmap'e ve `sw.js` CORE listesine eklenir; yeni görsel/ses → CORE/AUDIO listesine. (Eski sayfa + yeni dosya karışması bu yüzden yaşanmıştı.)
- Test: `python3 -m http.server`, Playwright + `/usr/bin/google-chrome`; rehberi atlamak için `localStorage['lexstack.rehber']='1'`. Geliştirici kancaları: `window.__lexstack` (setLevel/setRows…), `window.__menuCanli.birds(n)`, adres parametreleri `?saat=sabah|gun|aksam|gece`, `?mevsim=kis|yaz`, `?gun=YYYYMMDD` (Günlük Dava).

## Şu anki durum (hepsi yayında)
- **Sahneler:** 8 Roma mekânı elle boyanmış görsel (`img/sahne/1-forum … 8-pantheon.webp`, küçük resimler `t1–t8`), `js/sahne.js` + `js/render.js`. Aşamalar I/II/III = sabah / öğle / akşamüstü renk tonu (önceden hesaplanır, 1,8 sn geçiş). Satır silmede tam renk. Görsel yüklenmezse eski kod çizimi (`roma.js`) devreye girer.
- **Ana menü:** Gemini görseli + tribunal kürsüsü, solda Iustitia, sağda kullanıcının yüzüyle magistrat heykeli; bloklar kürsüye düşer (`js/menuyigin.js`, parçalar oyundaki bronz çerçeveli görünümde). Aslan başlığın altında (biraz küçültüldü), sikke düğmeler, tarihli Günlük Dava düğmesi, defne/mühür skor kutuları, dişli ayarlar paneli.
  - Mevsim: 1 Ara–Şubat sonu karlı görsel (`html.kis`), kar yağışı, kuş yok.
  - Saat: yaz 06–10 sabah, 10–16:30 gün, 16:30–19:30 akşam, sonrası gece; kış 07–10 / 10–16 / 16–18 / 18–07. Gece elle boyanmış görsel (`menu-tapinak-gece.webp`, `menu-tapinak-kis-gece.webp`): lacivert gök, dolunay, duvar üstünde tunç mangallar, kodla canlı alev/kıvılcım/ışık, yıldız, ateş böceği (`js/menucanli.js`). Gündüz mangal yok ("akşam getirilip yakıldı" yaklaşımı onaylandı).
  - Heykel yüzü (9 Ara, v47): kullanıcının fotoğraflarından Gemini'de büyük mermer baş çizildi, küçültülüp 4 menü görseline kompozitlendi (renk mermere uyduruldu, göz bebekleri hafif koyulaştırıldı); betik mantığı: 1080×1935 görselde ölçek 0,0315 (eski baş önce TELEA ile silinir), sol üst (923,1160), sert bakışlı ikinci çizim (v48 ton eşitlemesi kullanıcı beğenmediği için v49da geri alındı), baş sola dönük (3/4).
  - Heykel başı (10 Ara, v53): 3/4 dönük baş gövdeyle çarpık durduğu için önden bakan yeni baş + uzun boyun Gemini'de heykel kesiti (5x, 870,1130'dan 200×320) üzerinde çizdirildi; yalnızca baş-boyun silüeti (yakaya kadar) alındı, ölçekleme/uzatma YOK (elle boyun uzatma çeneyi bozuyor), eski baş TELEA ile silindi, renk her görselin eski heykel tonuna histogram eşlemesiyle uyduruldu. Gemini'nin gövdesi kullanılmadı (konturlar sahneden kalın).
  - Gemini yeni görsel üretince heykel yüzü ve Iustitia'nın terazisi sık bozuluyor → eski görselden PIL ile yumuşak maske kompoziti yapılıyor (yüz elipsi yaklaşık (1232,1548,1312,1648), terazi (180,1540,300,1710), 1438×2576 kaynakta).
- **İkon (9 Ara, v46):** Gemini'de boyanmış aslan büstü (defne tacı, LEX levhası, gök + bulanık sütunlar). `android-ayar/icon-1024.png` tam resim; uyarlanabilir ikon `ls_ikon_zemin.png` = aslan küçültülüp kenarları bulanık uzatılmış (ön katman `ls_ikon_on.png` boş); PWA `icons/*`; Play için `android-ayar/play-ikon-512.png`. Maskot SVG'sinde defne tacı aşağı alındı (tepesi kesiliyordu).
- **Sesler:** gerçek CC0 VCSL kayıtları (`audio/sfx_*`, `hc_*` klavsen). Parçaya özgü yerleşme, ağır dibe çakma, satır silme = ortak ödül + parça imzası (tokmak vuruşu vb.), mekânla zenginleşme, taş salon yankısı, stereo konum, tokmaklı oyun sonu. Menü müziği yeniden düzenlendi (dinamik yay, klavsen, tokmak motifi, geniş stereo, daha yüksek seviye). Fanfar (trompet/tuba, VSCO-2 CE CC0) kullanıcı isteğiyle **bekletiliyor**.
- **Günlük Dava:** günün mekânı tarihe göre döner (`gunluk.sceneOf`), mekân adı HUD/sonuç kartı/paylaşımda.
- **Oynanış/arayüz:** belirgin iniş gölgesi (kullanıcı şimdiki hâliyle kalsın dedi; altın köşe alternatifi reddedildi), düşen parça bronz çerçeve + sıcak LEX/terazi, mermer biraz serin. Tablette büyük arayüz. İpucu balonu tahtanın üstünde. Titreşim (ayarlardan kapatılabilir). `lawris.*` → `lexstack.*` anahtar göçü yapıldı.
- **Tam ekran:** Android sürükleyici mod (`android-ayar/java/MainActivity.java`), PWA `display: fullscreen`. **Gerçek cihazda henüz denenmedi.**
- **Deneme modu:** ayarlar panelinde "v1.0.0"ye (veya duraklatma kartı başlığına) 3 sn içinde 7 dokunuş; yedek yol adreste `?deneme=1` (kapatma `?deneme=0`, kalıcı). Rapor/Kayıtları sil düğmeleri duraklatma ve oyun sonu kartında. ⚑ "zorlandım" işareti (tahtanın sağ altı), "Rapor" düğmesi paylaşım menüsünü açar (`js/deneme.js`, son 20 oyun). Veri yalnız cihazda.

- **Telif (v50):** LICENSE (tüm hakları saklıdır, TR+EN; VCSL örnekleri CC0 istisnası), ayarlar panelinde © 2026 Mustafa Gökdemir, README sonunda not. İletişim e-postası (geçici): lexodak@gmail.com (privacy.html, privacy-en.html, LICENSE). Kullanıcıya önerildi: Play öncesi depoyu gizli yapıp siteyi Cloudflare Pages'e taşımak.

- **Parça renkleri (10 Ara, v54):** Roma tonları (B paleti): tokmak koyu ceviz, terazi eskimiş gümüş, sütun travertene kayan mermer, kanun sıcak travertin, § serpantin yeşili, kılıç caeruleum mavisi, kalem Tyros moru (`js/pieces.js` PAL). Altın parçalar (GOLDEN) değişmedi. Düşerken terazi/kanun üstüne bronz ton biniyor; fark en çok sıradaki/tut kutusunda görünür.

- **Satır silme animasyonu (10 Ara, v54):** satırı tamamlayan parçanın görsel imzası oynar (`fx.js` SIG: tokmak altın yaylar + yatay sarsıntı, kılıç çapraz bıçak izi, kalem imza, § yükselen işaret, kanun mühür süpürmesi, terazi iki yandan dengelenen kefe çizgisi, sütun ortadan kenarlara yükselen revak ışıkları). Silinen taşlar 4 parçaya ayrılıp savrulur (`render.drawDebris`, 680 ms; kılıçta ikiye kesilir, tokmakta güçlü, kalemde hafif). 3+ satırda dikey sarsıntı (tokmakta 2+). Oyun akışı beklemez; azaltılmış hareket ayarında kırıntı/sarsıntı yok.
  - Sarsıntı sesi ve titreşim (v55): `sfx.quake` (timpani + bas davul + sentez gümbürtü, iki geri tepme, kırıntı tıkırtıları) ve `haptic.quake` (sarsıntı ritminde 3 sönümlenen darbe); yalnız sarsıntılı silmelerde (3+ satır, tokmakta 2+). Kanunda fark az (kendi imzası zaten aynı kayıtlar). Titreşim gerçek cihazda denenmedi.

- **Ayar dişlisi (v52):** başlıkla aynı hizada (`top: max(4px, 64*k - gb/2)`), safe-area eklenmiyor; tam ekranda çentik payı yüzünden istatistik kutusuna biniyordu.

## Sıradaki işler
1. **Kullanıcı bugün Deneme modu raporu gönderecek** → zorluk ayarı (hız eğrisi, altın parça sıklığı, aşamalar).
1a. **Günlük kurtarma (10 Ara, karar):** Günlük Dava'ya hikâye katmanı: 30 kişilik kişisel sıra (`gorevler/havuz.md`, taslak, kullanıcı eleyecek), günde bir oyun borçtan düşer, kişi başı 2–5 gün, tazminat, portreler, basit albüm. Zorluk ayarından sonra, Play'den önce. Ayrıntı: `GOREVLER.md` → Aşama 0.
1b. (Yol haritası) **Haftalık bölümler / günlük kurtarma (10 Ara, konuşma aşamasında):** her hafta bir hikâye, Pazar–Cuma mağdur kurtarma (skor borçtan geriye akar, sonrası tazminat), Cumartesi duruşma, Liberti albümü, Android'de yerel bildirim. **Karar:** gün/hafta Play Games sıfırlamalarına uyar → gün TR 10:00'da döner (Günlük Dava da taşınacak), bölüm Pazar 10:00 başlar. Sıralama `js/sirala.js` arayüzü + Play Games kurallarını taklit eden sahte katmanla başlayacak. Tasarım ve uygulama sırası `GOREVLER.md`, ilk bölüm metni `gorevler/bolum-01.md`. Henüz kod yok.
2. Telefonda/tablette tam ekran, menü müziği ve seslerin kontrolü.
5. Yeni mekânlar (güncellemelerle): Basilica Ulpia, Comitium, Satürn Tapınağı, Concordia, Atrium Libertatis, Kolezyum/Circus Maximus.
6. Bekleyenler: fanfar gerçek kayıtla; Play Games sıralaması (Play Console açılınca); depo adını `lexstack` yapmak artık isteğe bağlı (paylaşım adresi lexstack.lexodak.com, "lawris" görünmüyor); tablette skor/mekân yazıları biraz küçük; ipucu balonu üst satırları kısa süre örtüyor.

## Reklam fikri (yalnız not — oyun olgunlaşmadan YAPILMAYACAK)
Kullanıcı oyunu kesen reklam istemiyor. Konuşulan seçenekler (karar verilmedi):
- AdMob sabit banner (Capacitor eklentisi, ör. `@capacitor-community/admob`). Ya yalnız menü + oyun sonu ekranında, ya da oyun sırasında altta. Altta olursa tahta ~50–60 dp küçülür, kazara tıklama kuralı yüzünden tahta/kontrollerle arasında boşluk gerekir.
- İsteğe bağlı ödüllü reklam ("Reklam izle, bir kez devam et") — banner'dan çok daha kazançlı, oyunu kesmez.
- Geçiş (tam ekran) reklamı yok.
- Gerekenler: AdMob hesabı (Play Console sonrası), AB/İngiltere için UMP izin penceresi, Play Console'da "Reklam içerir", veri güvenliği formunda reklam kimliği beyanı, sitede `app-ads.txt`.

## Gemini görsel tarifi (yeni sahneler için)
Ortak tarif: menü görseli referans, "hand-painted digital illustration with clean ink outlines, warm soft lighting… Vertical 9:16, sky upper third, main building centered, wide empty stone-paved plaza lower third, no people, no text, no inscriptions, no UI, no frame". Aynı sohbette devam; tarz kayarsa menü görselini yeniden ekle.
