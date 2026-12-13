# Lex Stack — VIP tema rehberi (Constantinopolis'ten çıkan yöntem)

İlk VIP tema **Constantinopolis** 12–13 Aralık 2026'da (v130–v154) yapıldı. Bu dosya bir sonraki temayı aynı yoldan, daha az denemeyle yapmak için yazıldı. Ayrıntılı tarihçe `DEVIR.md`'de v130–v154 bölümlerinde.

## 1. VIP tema neleri değiştirir, neleri değiştirmez

**Değişir (temanın "ruhu"):**
- Menü görseli gündüz + gece (ortadaki yapı **mutlaka klasik tapınaktan farklı** olmalı; ilk denemede aynı tapınak kaldı, kullanıcı "çok benzeşiyor" dedi)
- Yerleşmiş taşların malzemesi (klasikte mermer kabartma; çinide sırlı beyaz + kobalt sembol)
- Oyun çerçevesi (sütun/alınlık/kaide malzemesi ve deseni)
- Pencereler, üst şerit, Talik/Sıradaki yuvaları, oyun düğmeleri (CSS)
- Tahta dışındaki zemin renkleri (8 mekân dizisi)
- Müzik (menü + oyun; dizi/süsleme/ritim)
- Gece menüsünün canlı öğeleri: ay konumu, meşale/mangal alevleri

**Değişmez (kullanıcı kararları):**
- **Parça renkleri (v170, 13 Ara 11:31 kullanıcı kararı): bütün temalarda (Klasik dahil) sabit tek palet** (`pieces.js` `PAL`): Constantinopolis'in İznik paleti + sıcak ceviz tokmak #6E4128 + Tyros moru kalem #7A2E58. VIP tema `pal` vermez; tema yalnız kilitli taş, çerçeve, arayüz, zemin, menü, müzikle ayrışır. Yeni taş malzemesi bu 7 renkle karışmamalı.
- Parça **sembolleri** (oyuncu parçayı sembolden tanır); § her zaman dik kalır (13 Ara kararı), LEX dönmez
- **Altın parçalar her temada altın** (oynanış işareti) → temada sarı/safran parça rengi kullanma, altınla karışır
- LEX STACK logosu (şarap levha), Oyna düğmesi (bordo), menü altın sikke düğmeleri: her temada aynı. **v177:** menünün üst iki levhası ve sikkelerin altındaki yazı kutuları temanın şerit malzemesini (`--plate`) alır; levhadaki yuvarlak düğmeler temanın HUD düğmesi gibi (yeni temada `html.vip-<id>.ui-mix #menu .mm-ust .mm-gear` satırı; açık malzemede yazı rengi de) ("Oyna'yı değiştirirsek bütün düğmeleri düşünmek gerekir")
- Seviye geçiş sesi: ezgisiz timpani + zil (tonla çatışmasın)

## 2. Görseller (Gemini)

1. **Referans:** bir önceki temanın gündüz menü görselini ver (kürsü, iki heykel ve gök birebir aynı yerde kalsın diye). Gemini bu düzeni korursa kod hiç değişmez; Constantinopolis'in iki nesli de klasikle piksel hizalı çıktı.
2. **Gündüz tarifi (şablon):**
   > Same image, same composition and painting style. Replace the central building with **<YENİ YAPI>**. Keep exactly: the open sky in the upper third (empty, for a logo), the marble tribunal with <tema süsü> in the lower center, the Iustitia statue on the left and the magistrate statue on the right, the stone plaza. No people, no text, no frame.
   - **Dikkat (Efes'te fark edildi):** referans görselin tema süsleri (Ayasofya referansında kürsüdeki mavi İznik çini şeridi) Gemini'de kalır → tarifte açıkça kaldır: "Remove the blue Iznik tile band from the tribunal; …". Ya da klasik görseli (`img/menu-tapinak.webp`, çinisiz) referans ver.
3. **Gece tarifi:** aynı sohbette gündüzü referans ver:
   > Same scene at night, keep everything identical: deep navy sky with a soft Milky Way and a full moon in the upper left, warm light from the windows and the entrance. Two tall bronze torch stands flanking the main entrance with small flames. Keep the top quarter of the sky calm. No other fires or braziers.
4. **Seçim ölçütleri:** üst çeyrek gök sakin (logo + levhalar orada); ay logoya binmesin; duvarlarda boyalı ateş yok (canlı alev kodla çizilir, boyalı ateş kıpırdamaz); büyük dini sembollerden kaçın (Ayasofya'da büyük haçlı seçenek bu yüzden elendi); şehri tanıtan ikinci bir ipucu iyi (Boğaz).
5. **Hizalama kontrolü:** yeni görselde heykeller/kürsü eski görselle aynı yerde mi? (`/home/claude/test/vip` oturumunda kenar korelasyonuyla ±10 px tarandı; 0,0 çıktı.) Kayarsa `araclar/menu-bas-tasi.py`'deki S/OX/OY'yi gövde kaydıyla yeniden ölç.

## 3. Yüz ve dosyalar

- **Magistrat yüzü (kullanıcının yüzü):** Gemini her seferinde başka yüz çizer. `python3 -I araclar/menu-bas-tasi.py` klasik görseldeki başı (baş + boyun, yakaya kadar) yeni görsele taşır: yeni ≈ klasik × 1,338 + (3, −8); Gemini başı TELEA ile silinir; renk LAB histogram eşlemesiyle gövde tonuna uydurulur. Dosyanın sonundaki `isle(kaynak, hedef, ORNEK)` satırlarını yeni görsellere göre değiştir. Iustitia'ya genelde dokunma (Constantinopolis'te iki görselde de düzgündü).
- **Menü dosyaları:** yüz taşınmış görseli klasik çerçeveye (1080×1935) ters dönüşümle getir, `img/menu-<kod>.webp`, `-uzak` (180×322, Gauss 3), `-gece`, `-gece-uzak` üret (DEVIR v151'deki betik: `warpAffine(1/S, -OX/S, -OY/S)`, webp kalite 82). Böylece kürsü/aslan/yıldız/ay konumları klasik koordinatlarda kalır.
- Görseller `sw.js` CORE'a girmez (yalnız temayı alanlar indirir); `magaza.js onYukle` satın alınca indirir.

## 4. Kodda dokunulacak yerler (Constantinopolis'in hepsi)

| Dosya | Ne | Constantinopolis'teki adı |
|---|---|---|
| `js/00-android.js` | `window.__lsVipler` listesine kod | `'constantinopolis'` |
| `js/denarius.js` | `TEMALAR`'a `{ id, fiyat, vip: true }` | ◎300 |
| `js/pieces.js` | `VIP_TEMA[id]`: (`pal` yok, v170 sabit palet), `ramp`/`edge`/`plain` (kilitli taş), `veins`, `tint`, `ring` (düşen parça kenarı), `frame` (çerçeve) | İznik çinisi |
| `js/render.js` | `_paintFrame` içinde `F = VIP.frame` → `karo()` deseni (çini). Başka malzeme için yeni desen işlevi gerekir | karo/kobalt |
| `style.css` | `html.vip-<id>` bloğu (kartlar, levha `--plate`, yuvalar, sikkeler) + `.mm-img/.mm-far` ve `--gece-img/--gece-uzak` | lacivert/firuze |
| `js/theme.js` | `VIP_ZEMIN` (8 mekân dış zemini) | lacivert dizi |
| `js/menupisir.js` | menü pişirme görsel öneki | `'ays'` |
| `js/menucanli.js` | `AY` (ay konumu, yıldızlar ondan kaçar), `MANGAL.<kısa>` (meşale yeri, `stil: 'damla'`, `dumansiz`), | `MANGAL.cpl` |
| `js/music.js` | `VIP_MUZ` + dizi eşlemesi (`HIC_PC`, `HIC_CH`, `SEC_HICAZ`), süslemeler (`sus` kayma/titreşim, kanun tekrarı, darbuka, ison) | Re Hicaz |
| `js/magaza.js` | `KUCUK` küçük resim, `onYukle` dosya listesi, küçük resim konumu | kubbe |
| `js/main.js` | Deneme "Tema dene" adları (`AD`) | |
| `js/i18n.js` | `tema.<id>`, `mg.tema.<id>` (tr/en/es/pt) | |

**Temizlik yapıldı (v156):** sabitler tablolara çevrildi; yeni tema için satır eklenecek yerler: `theme.js` `ZEMINLER`, `menupisir.js` `GORSEL`, `menucanli.js` `GECE` (+ `MANGAL.<kısa>`), `magaza.js` `VIP_GORSEL`, `music.js` `MUZIK`, `pieces.js` `VIP_TEMA[id].frame.desen` (yeni desen = `render.js` `_paintFrame`'de yeni dal). `pieces.js`'teki kalem çizgi oyması (`cizgi`) ve LEX oyma ayarı (`KO/KE`) "VIP ise" diye genel; yeni malzemede yeniden bak.

## 5. Renk ve malzeme kuralları (deneyerek bulunanlar)

- 7 parça birbirinden açıkça ayrılmalı; ilk palet klasikle fazla benzerdi (kullanıcı: "bazıları aynı") → belirgin tonlara geçildi. Constantinopolis: tokmak mercan #B8322A, terazi firuze #2EA6A8, sütun sırlı beyaz, kanun seladon #AFC6B0 (yazı #2F4A3B), § İznik yeşili #1E6E3C, kılıç kobalt #1F3FA6, kalem manganez kahvesi #6A3B24.
- Kilitli taşta geniş dolu sembol (kalemin tüyü) koyu leke gibi durur → kenar çizgisiyle oy (`cizgi`). LEX'te küçük yazı yumuşatmada bulanır → LEX yalnız büyük "LEX" + iki oyma çizgi (düstur kaldırıldı).
- Tahta dışı zemin temanın ana rengiyle aynı ailede olmalı (klasik Senato/Kapitol kızılı çiniyle sıcak kaçtı).
- Her renk değişikliğinden sonra kontrol: `araclar/olcum/tema-tarama.py` (menü + 9 mekân gündüz/gece + kartlar + Hazine/Ayarlar/albüm, ~33 ekran).

## 6. Müzik

- Kullanıcı müzikten anlamadığını, tarif edemediğini söyledi → **kulak testi**: aynı yerden kısa kayıtlar, birer çalgı susturulmuş (`?sessiz=flut,harp,klavsen,isilti,davul,tef,zil,shaker,bas`) ya da A/B. Kayıt yöntemi: Playwright + `AudioNode.connect` kancası + `MediaRecorder` (`/home/claude/test/vip/kayit-muzik.py`, `kulak.py`), ffmpeg ile m4a, `volumedetect` ile seviye.
- Yalnız dizi değiştirmek fark ettirmiyor; fark ettiren çalış biçimi: alttan kayarak giriş + titreşim (ney), çarpma süsü, kanun tekrarı, darbuka. Oyunda (uzun dinlenir) süslemeler seyrek, ison yalnız ilk mekânlarda.
- Kullanıcı klasik müzikteki Frig-dominant (Hicaz'a yakın) geçişi sevmedi → klasikten çıkarıldı; Hicaz yalnız temada.
- Ücretli AI müzik araçları istenmedi ("yeni gider çıkmasın"). Not: ElevenLabs bireysel planları birden çok platformda para kazanan oyunları ("Studio Games") dışlıyor; Udio indirme vermiyor; AIVA Pro MIDI + telif verir; Suno ücretli planda ticari lisans (dava riski).

## 7. Satış ve önizleme

- Temalar **Vestiarium**'da (menü sağ levhası, tişört simgesi); Hazine yalnız aureus kazanma. Karakterler sekmesi "yakında".
- VIP tema sayfa açılırken okunur: seçim/önizleme sayfayı yeniler ("Tema uygulanıyor…"). 15 sn önizleme `sessionStorage lexstack.vipDene`; oyundayken süre işlemez.
- Deneme modunda Ayarlar > "Tema dene" anahtarı satın almayı atlar (test). Adres: `?vip=<id>` / `?vip=0`.
- Akış testi: `araclar/olcum/vestiarium-akis.py`.

## 8. Önerilen sıra (bir sonraki tema)

1. Kod tabloları genelleştir (§4 temizlik) → 2. konu + yapı + palet kararı (kullanıcıyla) → 3. Gemini gündüz/gece → 4. yüz + webp → 5. `VIP_TEMA` paleti, CSS, zemin → 6. çerçeve malzemesi (gerekirse yeni desen) → 7. ay/meşale konumları → 8. müzik (kulak testiyle) → 9. tarama + Vestiarium akışı → 10. web'e gönder, kullanıcı telefonda bakar → 11. APK.

## 8b. Atlantis'ten çıkanlar (13 Ara, v167–v177)
- Gemini'de iki orta yapı seçeneği ayrı sohbetlerde üret; referans olarak **klasik** görseli ver (`img/menu-tapinak.webp` jpg'e çevrilip gönderilir), tema süsü taşımaz. Gece tarifinde "No other fires"; canlı öğeleri (balık, kabarcık, denizanası) tarifte yasakla, kodla çiz.
- Hiza dört görselde de ±7 px çıktı; `hiza.py` (kenar korelasyonu) ile ölç, `menu-bas-tasi.py`'deki OX/OY'yi buna göre ayarla.
- Su altı gibi "gök yok" temalarda `menucanli.js`: `GUNDUZ[id].sualti` (yıldız/yıldız kayması kapalı), `GECE[id].ay: null`, `kus: 'balik'`; alevin rengi `MANGAL.<k>.renk` ('mavi').
- Yeni taş malzemesi ayarı: `VIP.yosun` (alt kenarda öbekler). Yeni çerçeve: `desen: 'mercan'` (dalga frizi, sütunda mercan, başlıkta kabuk).
- Arayüzde açık malzeme (sedef) mümkün: HUD yazıları ve levha yazıları koyu renge çekilir (`#hud b`, `.lbl`, menü `.mm-ust` içi).
- Müzik anahtarları: `menuDavul: false`, `menuFlut: false`, `su: true`, `yanki`, `tempo` (yalnız menü). Davulsuz menü yavaş hissettirir → ölçüde iki hafif vuruş yeterli (kullanıcı 4 vuruşu "seri ve sık" buldu).
- Kulak testi kaydı: `AudioNode.prototype.connect` kancasıyla `MediaStreamDestination` + `MediaRecorder`, ffmpeg m4a, `volumedetect`; dizi kontrolü FFT kroma ile.

## 8c. Petra'dan çıkanlar (13 Ara, v178–)
- Gemini gece görselinde canlı ışık kaynakları (kese mumları) **sönük** çizdirilir; sabit ışık (kese içi, yerde havuz, alttan yansıma) Python'la görsele işlenir, kod yalnız ucuz hale titretir (`GECE[id].mum`). Kese yerleri: gece görselinde mürekkep çizgisiyle kapalı iç bölgeler (adaptif eşik + bağlı bileşen).
- Yüz taşımada önce hizayı ölç: Gemini klasikle 0 px hizalıysa S = 1438/1080, OX = OY = 0 kullan.
- Yeni taş ayarı: `VIP.bant` (kumtaşı tabakaları, damar yerine). Yeni çerçeve: `desen: 'nebati'`.
- **v183:** maskot artık kürsünün sol önünde; görselin üst bölgesinde yalnız logo ve levhalar var, yapının tepesi bir çizgiye uymak zorunda değil (logonun altında kalsın yeter). Gece/gündüz görselde kürsünün sol önü (x≈230–400, y≈1950–2170, 1438×2576) sade kalsın, aslan orada.
- **Menü kompozisyonu (13 Ara, kullanıcı):** yapı klasik tapınak gibi **büyük ve yakın** olmalı: tepesi aslan balonunun hemen altında (~%27–32), telefonda görünen genişliğin çoğunu doldursun, iki yanında gök açık kalsın. Yapı küçük/uzaksa üstte boş gök şeridi "uyumsuz", arka plan iki yanı kapatırsa "ferah değil". Seçimi telefon oranında menüde (onizle.py) yan yana bakarak yap, tam görsele bakarak değil (telefon iki yanı keser).
- Taş testi için oyunu oynatma: `board.lock` ile parçaları doğrudan diz (tas-tara.py), yoksa oyun hemen biter.

## 8d. Segovia'dan çıkanlar (13 Ara, v194; son tema)
- Gemini'ye klasik görsel + "No cathedral, no castle" verildi; yine de ilk seçenekte su kemerinin gerçek nişindeki dini heykel çizildi → ikinci üretimde niş hiç çıkmadı. Dini ayrıntıyı tarifte adıyla yasakla ("no niche, no statue on the aqueduct").
- Gece tarifinde ayı bir kemerin İÇİNE koymak işe yaradı: logoya binmez, kenarda kesilmez, kompozisyona çerçeve olur.
- Kullanıcının telefondan gönderdiği görsel küçülmüş gelebilir (572×1024); tam boyutu dosya olarak iste.
- Yeni taş ayarı `VIP.benek` (granit); benekler s × 0,005–0,016, yoksa kirli/karlı görünür. Yeni çerçeve `desen: 'mudejar'`.
- Müzik: bölüme özgü eşleme `pcB`/`chB` (yalnız B bölümü); yeni çalgı sentezle (`gitar()`, Karplus-Strong + gövde tepeleri) mümkün, örnek dosya gerekmez.

## 9. Aday temalar (13 Ara 03:31 karar: **hepsi yapılacak**; sıra Efes → Atlantis → diğerleri; ayrıntılı ilk adımlar DEVIR.md "SIRADAKİ BÜYÜK İŞ")

Önceki plandan (DEVIR "İLK İŞ" 12 Ara): "Roma'nın izinde şehirler" (bugünkü ad + Roma adı) + evrensel temalar; uzak durulacaklar: neon, siberpunk, çizgi film.

**Tarihe uygun:**
- **Ephesus · Efes** — Celsus Kütüphanesi ortada; mermer + Ege turkuazı/zeytin; Türk oyuncuya yakın.
- **Alexandria · İskenderiye** — Pharos feneri + kütüphane; papirüs, lacivert, altın; Nil/Mısır havası.
- **Petra** — Hazine binası (Al-Khazneh), pembe kaya; çok güçlü siluet.
- **Pompeii** — Vezüv'lü dramatik gök (gece kızıl parıltı).
- **Barcino · Barselona / Olisipo · Lizbon** — es/pt dil pazarları için.
- **Londinium · Londra** — Thames, sis, kırmızı tuğla.
- **Lutetia · Paris** — Roma hamamı / Île de la Cité (Eyfel'in gece ışıklandırması telifli, kullanma).

**Fantastik:**
- **Atlantis / Sular altındaki Roma** — batık tapınak, ışık hüzmeleri, canlı balık/kabarcık; parçalar sedef/mercan; müzik su sesi + yumuşak arp.
- **Yıldızlı gök / Caelum** — gezegenler Roma tanrı adlarıyla; takımyıldız parçalar (Concilium'la çakışmamasına dikkat).
- **Sakura bahçesi** — Roma tapınağı Japon bahçesinde; Asya pazarı.
- **Hades / Yeraltı** — Styx, mor-kızıl; Cadılar Bayramı dönemi için.
- **Saturnalia** (mevsimsel, aralık) — mumlar, ziyafet, hediye; Yılbaşı temasının yerine düşünülebilir.

**Kilitli taş sembol tonu (v162–163):** `buildMarble` klasikte oyuklara altın ton katar; renkli malzemede (pembe mermer, kobalt çini) bu bazı sembolleri (tokmak başı, kılıç kabzası, §, kalem tüyü) ayrı renkte leke gibi gösterir. Yeni temada `oyma: { altin: false }` ile başla; `kenarIsik` (kenar parlak bandı) ve `golge` (düz taş gölgesi) malzemenin rengine çekilsin.

**Müzik hızı (v164, kullanıcı kuralı):** tema müziği oyundaki hız akışını (seviye başına tempo, gerilim itişi) değiştirmez; `MUZIK[id].tempo` yalnız menüyü yavaşlatır.
