# Lex Stack — Haftalık Bölümler / Günlük Kurtarma (tasarım taslağı)

Durum: **taslak, 10 Aralık 2026.** Henüz kod yok. Kararlar konuşuldukça bu dosya güncellenir.
Bölüm metinleri: `gorevler/bolum-NN.md`.

## Aşama 0 — Günlük kurtarma (karar, 10 Ara; ÖNCE BU)
**Durum:** v56–v59'da kodlandı, oyundaki adı **Liberati** (ayrıntı DEVIR.md). Aşağıdaki taslaktan farklar: süre sınırı yok, her oyunun puanı birikimli olarak borçtan düşer (günün en iyisi değil), borç oyun içinde kapanınca oyun durur ve azat kartı açılır, tek mekân Satürn Tapınağı. Kalan: borç ortalaması (Deneme raporu), es/pt çevirisi, Android bildirimi.
Haftalık bölümler bir solo proje için ağır (her hafta 6 hikâye + portre + 4 dil). Önce hafif sürüm:
- **Günlük Dava'nın yerine geçer** (ayrı mod yok): aynı tohum, 2 dakika, günlük skor. Üstüne mağdur kartı, kalan borç, zincir, tazminat.
- **Kişisel sıra**, 30 kişilik sabit havuz (`gorevler/havuz.md`), herkes 1. kişiden başlar.
- **Çok günlük:** günde bir oyun sayılır (günün en iyi skoru borçtan düşer); kişi başı 2–5 gün, havuz ≈ 3,5 ay.
- Portreler (Gemini, 30 adet), basit Liberti albümü, sonra Android bildirimi.
- Diller: önce tr + en.
- Sıra: Deneme raporu + zorluk ayarı → günlük kurtarma → Play'e çıkış. Takvimi 10:00'a taşımak Play Games'e kadar bekleyebilir.
- Aşağıdaki haftalık bölüm tasarımı **yol haritası** olarak kalır (veriler albüm/bildirimin tuttuğunu gösterirse "sezon" olarak).

## Fikir
Günlük Dava (aynı tohum, iki dakika, skor yarışı) kalıyor. Yanına hikâyeli bir mod geliyor:
her hafta bir **bölüm**. Kötü niyetli biri bir düzen kurmuş, insanlar borç yüzünden zincire vurulmuş.
Oyuncu her gün bir mağduru kurtarıyor, hafta sonunda düzeni kuranı yargılıyor.

Tarihsel dayanak: Roma'da borcunu ödeyemeyen kişi praetor kararıyla alacaklısına teslim edilebilirdi
(*addictus*). Eski borç köleliği (*nexum*) MÖ 326'da Lex Poetelia Papiria ile kaldırılmıştı ama
mahkeme kararıyla borç karşılığı alıkoyma imparatorluk döneminde de sürdü. Sahnelerimizin dönemiyle uyumlu.

## Takvim (karar, 10 Ara)
Oyunun günü ve haftası **Google Play Games liste sıfırlamalarına uydurulur**:
- Play Games günlük listeleri her gün UTC-7 gece yarısı (yıl boyu sabit) sıfırlar → **gün değişimi 07:00 UTC = Türkiye 10:00.**
- Haftalık listeler Cumartesiyi Pazara bağlayan gece yarısı (UTC-7) sıfırlanır → **bölüm Pazar 10:00'da (TR) başlar.**
- **Günlük Dava da 10:00'a taşınır** (şu an 00:00 UTC = TR 03:00; `gunluk.js` → `dayKey` 7 saat kaydırılmış UTC'ye göre).
  Göç: geçiş günü aynı dava iki kez görünmesin / seri kırılmasın diye bir defalık kontrol gerekir.
- Hikâye gerekçesi: Roma'da mahkemeler sabah açılırdı.

## Haftanın akışı
| Gün | İçerik | Skor |
|---|---|---|
| Pazar–Cuma | Günün mağduru (6 kişi) | **Geriye akar:** borç sıfıra inince kurtarılır, sonrası tazminat |
| Cumartesi | Duruşma: kötü kişi kürsüde | **İleri akar:** hedef puana ulaşınca mahkûm edilir |

- Mekân bölüme göre seçilir (her günün sahnesi bölüm dosyasında yazılı), Günlük Dava'nın dönüşümünden bağımsız.

### Kurtarma günü
- Başlangıçta ekranda mağdurun kartı: portre, ad, 2–3 cümlelik hikâye, borç tutarı (sestertius).
- Silinen her satırın puanı borçtan düşer. HUD'da skor yerine **kalan borç** ve zincir simgesi.
- Borç sıfır → zincir kırılır, kısa kurtuluş animasyonu, **ipucu** kartı açılır, kişi albüme girer.
- **Tazminat:** zincir kırıldıktan sonra oyun sürer; yığın tepeye ulaşana kadar kazanılan puan mağdura tazminat olur.
  Bitiş: "Marcus'a 1.850 sestertius tazminat kazandırdın." Sıralamanın ölçüsü budur (borç herkes için aynı, tazminat değil).
- Yığın borç bitmeden tepeye ulaşırsa: "Bugün yetmedi." Aynı gün sınırsız yeniden deneme (kaç denemede kurtarıldığı saklanır).
  Günün en iyi tazminatı saklanır.
- Tohum: günün anahtarı + bölüm no → herkes aynı parça dizisini görür (Günlük Dava'daki `mulberry32` yeniden kullanılır).
- Süre sınırı yok (Günlük Dava'dan farkı). Zorluk borç tutarıyla ayarlanır: hafta ilerledikçe artar.

### Duruşma günü (Cumartesi)
- Kötü kişi kürsüde, kısa savunma cümlesi. Skor ileri akar; hedef: "hüküm puanı".
- Toplanan her ipucu bir **delil**: oyunda bir avantaj olarak kullanılır (taslak: her delil 1 altın parça hakkı;
  oyuncu istediği an kullanır). 6 delil = rahat dava; 0 delil = zor ama kazanılabilir.
- Kazanınca: hüküm metni + mağdurların "sonra ne oldu" cümleleri toplu gösterilir.
- Ceza puana göre ağırlaşır (taslak: hüküm puanını aşan her dilim → 3 kattan 6 kata kadar tazminat cezası).

## Esneklik
- Kaçırılan gün **aynı hafta içinde, Pazar 10:00'a kadar** oynanabilir (bölüm ekranında günler sırayla, açık olanlar seçilebilir).
- Gelecek günler kilitli (ertesi günün mağduru gölge siluet + "Yarın" yazısıyla görünür → merak).
- Pazar 10:00'da bölüm kapanır. Kurtarılamayanlar albümde soluk portre: "Bu dava zamanaşımına uğradı."
- İleride: eski bölümler arşivi (ücretsiz ya da ödüllü reklamla açılan — reklam notu DEVIR.md'de).

## Liberti albümü
- Menüde yeni düğme. Bölüm bölüm sayfalar: 6 mağdur + kötü kişi (mahkûm edildiyse mühürlü portre).
- Kart arkası: hikâye, kurtarma tarihi ve mekânı, deneme sayısı, "sonra ne oldu" cümlesi.
- Tamamlanan bölüme defne mührü.

## Bildirimler (yalnız Android uygulaması)
- `@capacitor/local-notifications` (Capacitor 8 uyumlu sürüm). Cihazda zamanlanır, sunucu yok.
- İzin: açılışta değil, ilk kurtarıştan sonra: "Yarınki mağduru haber vereyim mi?" (Android 13+ `POST_NOTIFICATIONS`).
- Günde en çok 1. Saat ayarlardan seçilir (varsayılan 18:00). O gün oynandıysa gönderilmez
  (her oyun sonunda bir sonraki bildirim yeniden zamanlanır). Ayarlardan kapatılır.
- Metinler bölüm dosyasında, hikâyenin sesiyle. Duruşma günü ayrı metin (delil sayısıyla).
- PWA: bildirim yok (sunucu gerekir). Menüdeki düğmede "bugünün mağduru bekliyor" işareti.

## Sıralama
### Listeler (sabit, Play Games'in 70 liste sınırına takılmaz)
| Liste | Değer | Kullanılan dönem |
|---|---|---|
| Günün tazminatı | o günkü en iyi tazminat | günlük |
| Haftanın bölümü | haftanın birikmiş toplamı (tazminatlar + hüküm puanı) | haftalık |
| Duruşma | Cumartesi hüküm puanı | haftalık |
| Günlük Dava | mevcut mod | günlük |

- Play Games her dönemde **yalnız en iyi skoru** tutar, toplamaz → haftalık toplamı oyun hesaplar, her oyundan sonra
  birikmiş değeri gönderir (hafta içinde hep artar, en iyi = son).
- Bölüm numarası skor etiketine (scoreTag) yazılır. Skorlar tam sayı (sestertius).
- **Unvanlar** (hafta sonunda, sıradaki yüzdelik dilime göre): Tiro → Advocatus → Patronus → Iurisconsultus (ilk sıra/ilk %1).
  Albümde bölüm sayfasında kalır. Sıralama yokken (sunucusuz ilk sürüm) unvan oyuncunun kendi eşiklerine göre verilir.
- Topluluk sayacı ("Bu hafta 3.412 avukat Marcus'u kurtardı") Play Games'te yok → ileride Cloudflare Worker.

### Arayüz ve sahte katman
`js/sirala.js` tek arayüz: `skorGonder(liste, puan, etiket)`, `ilkler(liste, donem, n)`, `benimSiram(liste, donem)`, `gosterilebilir()`.
Arkasında üç uygulama:
1. **Sahte (şimdi):** localStorage. Belirlenimci tohumla 50–100 sanal Romalı avukat (gün/hafta anahtarından türetilir,
   puanları oyuncunun düzeyine yakın dağılır). Play Games kurallarını birebir taklit eder: dönem başına en iyi skor,
   10:00 (TR) günlük / Pazar 10:00 haftalık sıfırlama, tam sayı, etiket ≤ 64 karakter. Seçim: `?sirala=sahte`
   (Deneme modunda varsayılan).
2. **Play Games (Console açılınca):** Android Java köprüsü (`MainActivity.java`) ya da Capacitor 8 uyumlu eklenti.
   Listeler yayından önce taslak kurulup test hesaplarıyla denenir; taslak listeler sıfırlanabilir.
3. **Cloudflare (sonra):** web oyuncuları + topluluk sayacı. Ücretsiz katman (100 bin istek/gün) ~20 bin günlük oyuncuya yeter;
   takma ad denetimi, gizlilik metni ve veri güvenliği formu güncellemesi gerekir.

Sıralama ekranı oyunun kendi tasarımıyla çizilir (Google'ın standart ekranı yalnız "tümünü gör" düğmesinde).

## Uygulama sırası
1. Takvimi 10:00'a taşı (Günlük Dava dahil, göç kontrolüyle).
2. `js/sirala.js` + sahte katman + sıralama ekranı (Günlük Dava'ya bağlanarak denenir).
3. Bölüm modu: kurtarma/duruşma oyunu, tazminat, bölüm ekranı, Bölüm 1 verisi (tr).
4. Liberti albümü.
5. Yerel bildirimler (Android).
6. Portreler (Gemini), çeviriler.
7. Play Games bağlantısı (Console açılınca).

## Teknik taslak
- Yeni modüller: `js/bolum.js` (takvim, ilerleme kaydı `lexstack.bolum`), `js/bolumler/NN.js` (veri),
  `js/album.js` (albüm ekranı), `js/bildirim.js` (Capacitor yoksa sessizce hiçbir şey yapmaz).
- Oyun döngüsü: yeni mod `rescue` / `trial`; skor hesabı aynı, yalnız HUD ve bitiş koşulu farklı.
- Sürüm kuralı: yeni modüller importmap'e ve `sw.js` CORE listesine; portreler CORE'a.
- Dil: metinler 4 dilde (tr/en/es/pt). Önce tr yazılır, onaylanınca çevrilir. Bölüm başı ~1.500 kelime.
- Portreler: Gemini, menü görselinin tarzıyla, büst/yarım boy, sade arka plan. Bölüm başı 7 portre.

## Açık sorular
- Borç tutarları ve zorluk eğrisi → Deneme modu raporuyla birlikte ayarlanacak.
- Delil avantajı ne olsun: altın parça mı, "bir satırı sil" mi, yavaşlatma mı?
- Bölüm üretim hızı: haftada bir bölüm sürdürülebilir mi? Yoksa 4–6 bölümlük bir havuz döngüye mi girsin
  (sezonlar halinde yenilenen)?
- Sezon finali (ayın son haftası tüm kötülerin arkasındaki isim) → ilk 3–4 bölümden sonra karar.
