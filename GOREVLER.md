# Lex Stack — Haftalık Bölümler / Günlük Kurtarma (tasarım taslağı)

Durum: **taslak, 10 Aralık 2026.** Henüz kod yok. Kararlar konuşuldukça bu dosya güncellenir.
Bölüm metinleri: `gorevler/bolum-NN.md`.

## Fikir
Günlük Dava (aynı tohum, iki dakika, skor yarışı) kalıyor. Yanına hikâyeli bir mod geliyor:
her hafta bir **bölüm**. Kötü niyetli biri bir düzen kurmuş, insanlar borç yüzünden zincire vurulmuş.
Oyuncu her gün bir mağduru kurtarıyor, hafta sonunda düzeni kuranı yargılıyor.

Tarihsel dayanak: Roma'da borcunu ödeyemeyen kişi praetor kararıyla alacaklısına teslim edilebilirdi
(*addictus*). Eski borç köleliği (*nexum*) MÖ 326'da Lex Poetelia Papiria ile kaldırılmıştı ama
mahkeme kararıyla borç karşılığı alıkoyma imparatorluk döneminde de sürdü. Sahnelerimizin dönemiyle uyumlu.

## Haftanın akışı
| Gün | İçerik | Skor |
|---|---|---|
| Pazartesi–Cumartesi | Günün mağduru (6 kişi) | **Geriye akar:** borç sıfıra inince kurtarılır |
| Pazar | Duruşma: kötü kişi kürsüde | **İleri akar:** hedef puana ulaşınca mahkûm edilir |

- Hafta sınırı: oyunun günü değiştirdiği saat (şu an Günlük Dava UTC'ye bağlı → Türkiye'de 03:00). Hafta Pazartesi başlar.
- Mekân bölüme göre seçilir (her günün sahnesi bölüm dosyasında yazılı), Günlük Dava'nın dönüşümünden bağımsız.

### Kurtarma günü
- Başlangıçta ekranda mağdurun kartı: portre, ad, 2–3 cümlelik hikâye, borç tutarı (sestertius).
- Silinen her satırın puanı borçtan düşer. HUD'da skor yerine **kalan borç** ve zincir simgesi.
- Borç sıfır → zincir kırılır, kısa kurtuluş animasyonu, **ipucu** kartı açılır, kişi albüme girer.
- Yığın tepeye ulaşırsa: "Bugün yetmedi." Aynı gün sınırsız yeniden deneme (kaç denemede kurtarıldığı saklanır).
- Tohum: günün anahtarı + bölüm no → herkes aynı parça dizisini görür (Günlük Dava'daki `mulberry32` yeniden kullanılır).
- Süre sınırı yok (Günlük Dava'dan farkı). Zorluk borç tutarıyla ayarlanır: hafta ilerledikçe artar.

### Duruşma günü (Pazar)
- Kötü kişi kürsüde, kısa savunma cümlesi. Skor ileri akar; hedef: "hüküm puanı".
- Toplanan her ipucu bir **delil**: oyunda bir avantaj olarak kullanılır (taslak: her delil 1 altın parça hakkı;
  oyuncu istediği an kullanır). 6 delil = rahat dava; 0 delil = zor ama kazanılabilir.
- Kazanınca: hüküm metni + mağdurların "sonra ne oldu" cümleleri toplu gösterilir.

## Esneklik
- Kaçırılan gün **aynı hafta içinde, duruşma bitene kadar** oynanabilir (bölüm ekranında günler sırayla, açık olanlar seçilebilir).
- Gelecek günler kilitli (ertesi günün mağduru gölge siluet + "Yarın" yazısıyla görünür → merak).
- Pazar biter, bölüm kapanır. Kurtarılamayanlar albümde soluk portre: "Bu dava zamanaşımına uğradı."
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
