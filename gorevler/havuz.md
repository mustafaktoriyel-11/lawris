# Günlük kurtarma — mağdur havuzu (taslak, tr)

Durum: **kesinleşti, 10 Aralık 2026; 11 Aralık'ta (v64) kadınlar her üç kişide bire (2, 5, … 29) dağıtıldı, Gün değerleri sıradaki yere göre (1–5: 2, 6–15: 3, 16–25: 4, 26–30: 5).** Portre dosyaları yeni sıraya göre yeniden adlandırıldı (`araclar` dışı tek seferlik betik). Oyundaki veri: `js/liberti-veri.js` (metin değişirse orada da güncelle). Haftalık bölümlerden ayrı. Bölüm 1'deki adlar
(Marcus, Lucius, Prima, Felix, Tertia, Demetrios, Rapax) ileride kullanılmak üzere ayrıldı.

## Kurallar (karar)
- Günlük Dava'nın yerine geçer: aynı tohum, aynı 2 dakika, aynı günlük skor. Üstüne hikâye katmanı biner.
- **Kişisel sıra:** herkes 1. kişiden başlar, kendi hızıyla ilerler.
- **Günde bir oyun sayılır:** o günün en iyi skoru borçtan düşer. Sonraki denemeler yalnız en iyi skoru yükseltirse farkı düşer.
- Borç kapandığı gün artan puan **tazminat** olur, sonuç kartında gösterilir. Ertesi gün sıradaki kişi gelir.
- **Gün** sütunu tahmini kurtarma süresi. Borç = gün × günlük ortalama skor; ortalama Deneme raporundan çıkacak.
  Toplam ≈ 105 gün (yaklaşık 3,5 ay).
- **Mekân** sahnelerden biri (0 Forum, 1 Bazilika Iulia, 2 Rostra, 3 Tabularium, 4 Curia, 5 Capitolium, 6 Palatium, 7 Pantheon).
  O kişinin günlerinde Günlük Dava bu sahnede oynanır (şu anki tarihe göre dönüşüm yerine).
- Dönem: yaklaşık MS 2. yüzyıl Roma'sı (Pantheon Hadrianus yapısı). Borçlu, mahkeme kararıyla alacaklısına teslim edilmiş (*addictus*).

## Portre tarifi (Gemini, ortak)
Menü görselini referans olarak ekle. **Her 5'li grup için yeni sohbet** (aynı sohbette Gemini yüzleri birbirine yaklaştırıyor).
> Bust portrait of a person from ancient Rome, 2nd century AD. Hand-painted digital illustration with clean ink outlines,
> warm soft lighting, same painting style as the reference image. Head and shoulders, simple warm travertine-colored
> background with soft vignette. Realistic individual face, not idealized; follow the described face shape, features
> and expression exactly. Loose wide Roman clothing, not a modern t-shirt. Square 1:1. No text, no frame, no chains.
> Person: [kişiye özel satır]

Kişi satırı kuralı: yüz biçimi, burun/kaş/göz gibi ayırt edici hatlar, ten ve saç, kendine özgü ifade, bakış yönü,
baskın kıyafet rengi ve eşya. İfade ortak tarifte yok; herkes hikâyesine göre ayrı.

**Çizim durumu (10 Ara):** 01–30 tamam (`img/liberti/`; 01, 03, 05, 08, 09, 10 yeni tarifle yeniden çizildi). Eleme sonrası numara değişirse dosyalar yeniden adlandırılır.
Kırpma ve ton eşitleme: `araclar/portre.py` (ölçüler betiğin başında).

Çıktı: 512×512 webp, ~40 KB, `img/liberti/NN.webp`. Önbelleğe toplu alınmaz, sırası gelince indirilir.

---

## 1–5 · Isınma (2'şer gün)

### 1. Berber Sabinus
- **Mekân:** 0 Forum · **Gün:** 2
- **Hikâye:** Sabinus otuz yıldır Forum'un köşesinde tıraş eder. Ev sahibi dükkânın kirasını bir gecede ikiye katladı. Kirayı ödemek için aldığı borç faiziyle büyüdü, usturasını bile rehin verdi.
- **Sonra:** Taburesine geri döndü. Zincirden yeni kurtulanları bedava tıraş ediyor.
- **Portre:** barber in his fifties, narrow bony face, long hooked nose, neatly trimmed short grey beard, combed-back grey hair, kind tired eyes with deep crow's feet, gentle closed-mouth smile, faded sky-blue tunic with a white linen towel over his shoulder, a small crescent-shaped Roman bronze razor (novacula) in his hand.

### 2. Çelenkçi Glycera
- **Mekân:** 5 Capitolium · **Gün:** 2
- **Hikâye:** Glycera bayram için zengin bir aileden yüzlerce çelenk siparişi aldı. Çelenkler teslim edildi, aile parayı ödemeden şehirden ayrıldı. Gülleri aldığı bahçıvana borçlu kaldı.
- **Sonra:** Capitolium merdivenlerinde yine çelenk satıyor. Artık yarısı peşin.
- **Portre:** young Greek freedwoman, wreath of roses in her dark hair, holding a small basket of flowers.

### 3. Sucu Atticus
- **Mekân:** 2 Rostra · **Gün:** 2
- **Hikâye:** Atticus su kemerinin çeşmesinden üst katlara su taşır. Katırı ölünce yenisini borçla aldı. Yeni katır ilk hafta topalladı, borç kaldı, iş gitti.
- **Sonra:** Yeni katırının adını Fortuna koydu. Hiç topallamıyor.
- **Portre:** wiry water-carrier around twenty, narrow long face, big ears, crooked broken nose, gap-toothed grin, sun-bleached messy light-brown hair, sunburnt skin, faded ochre-yellow tunic, rope coiled over his shoulder, clay water jar on his other shoulder. Looking up to the left, cheerful.

### 4. Balıkçı Titus
- **Mekân:** 0 Forum · **Gün:** 2
- **Hikâye:** Tiber bir bahar gecesi taştı. Titus'un teknesi ağlarıyla birlikte denize sürüklendi. Yeni tekne için aldığı borcu tek bir mevsimde ödeyemedi.
- **Sonra:** Torunu artık teknede kürek çekiyor, Titus dümende oturup şarkı söylüyor.
- **Portre:** old fisherman, weathered face, white stubble, woollen cap, fishing net over one shoulder.

### 5. Ebe Sosipatra
- **Mekân:** 6 Palatium · **Gün:** 2
- **Hikâye:** Sosipatra mahallenin yarısını doğurttu. Kocası öldüğünde geride saklı bir kumar borcu bıraktı ve alacaklı onu dul karısından istedi. Sosipatra o borcu ilk kez mahkemede duydu.
- **Sonra:** Doğurttuğu çocuklardan biri borcu öğrenince mahallede para topladı. Fazlası ebelerin sandığına gitti.
- **Portre:** Greek midwife in her fifties, grey hair tied back, linen headscarf, strong gentle hands folded.

## 6–15 · Ilık (3'er gün)

### 6. Ayakkabıcı Quintus
- **Mekân:** 1 Bazilika Iulia · **Gün:** 3
- **Hikâye:** Hispanyalı Quintus bir lejyon subayı için kırk çift asker sandaleti dikti. Birlik bir sabah Germania'ya gönderildi, ödeme hiç gelmedi. Deri tüccarı bekleyemedi.
- **Sonra:** Dükkânının kapısında bir levha var: "Lejyona veresiye yok."
- **Portre:** stocky Hispanic shoemaker in his late thirties, very broad square face, heavy straight eyebrows almost meeting, thick neck, short cropped black hair, full bushy black beard, small deep-set eyes, proud frown, dark blue-grey tunic, leather apron, holding up a hobnailed legionary sandal toward the viewer. Head turned to the right.

### 7. Demirci Cobnertus
- **Mekân:** 1 Bazilika Iulia · **Gün:** 3
- **Hikâye:** Galyalı Cobnertus'un demirhanesi komşu fırından sıçrayan bir yangında yandı. Örsünü bile kurtaramadı. Yeni örsü veren tüccar, borç ödenmeyince demircinin kendisini istedi.
- **Sonra:** Demirhanesini yeniden kurdu. Fırıncı komşusuyla barıştı, şimdi ona kürek dövüyor.
- **Portre:** big Gaulish blacksmith, long reddish moustache, soot on his cheeks, leather apron, burn scars on forearms.

### 8. Mim oyuncusu Ampelisca
- **Mekân:** 2 Rostra · **Gün:** 3
- **Hikâye:** Ampelisca'nın topluluğu yeni bir oyun için kostüm ve maske yaptırdı. Oyunu finanse edecek zengin hami son gün vazgeçti. Kostümcüye imzayı Ampelisca atmıştı.
- **Sonra:** Oyun sonunda sahnelendi. Seyirciler, haminin rolünü oynayan maskeye çok güldü.
- **Portre:** lively mime actress in her thirties, long expressive face, wide mouth caught mid-laugh, prominent arched nose, thick eyebrows raised theatrically, short tousled black curls, kohl around her eyes, striped saffron-and-teal shawl, holding a comic theatre mask beside her face. Mischievous sideways glance.

### 9. Papirüsçü Heraklides
- **Mekân:** 3 Tabularium · **Gün:** 3
- **Hikâye:** İskenderiyeli Heraklides Tabularium'un kâtiplerine papirüs satar. Mısır'dan gelen yükü gemide ıslandı ve küflendi. Yükün borcunu verdiği tüccar, ıslak papirüsü kabul etmedi.
- **Sonra:** Artık her yükü balmumu sürülmüş sandıklarda getiriyor. Kâtipler ona "Kuru Heraklides" diyor.
- **Portre:** Egyptian Greek papyrus merchant in his late forties, gaunt long face, high cheekbones, prominent hooked nose, dark olive-brown skin, receding short greying hair, clean-shaven, heavy-lidded shrewd eyes, wry sideways smile, pale blue linen tunic, a thick roll of papyrus under his arm. Looking down at the papyrus.

### 10. Eski gladyatör Dizas
- **Mekân:** 6 Palatium · **Gün:** 3
- **Hikâye:** Trakyalı Dizas arenada tahta kılıcını, yani özgürlüğünü kazandı. Birikimiyle bir meyhane açtı. Meyhane, müşterilerin ondan korkup uğramaması yüzünden battı.
- **Sonra:** Şimdi çocuklara güreş öğretiyor. Kimse ondan korkmuyor.
- **Portre:** huge muscular Thracian ex-gladiator in his forties, shaved head, broad flat boxer's nose, thick neck, cauliflower ear, deep scar through his left eyebrow, surprisingly gentle shy smile, dark green tunic, a wooden sword (rudis) held across his chest. Facing the viewer straight on.

### 11. Zeytinyağcı Lucretia
- **Mekân:** 0 Forum · **Gün:** 3
- **Hikâye:** Baeticalı Lucretia bir dostunun borcuna kefil oldu. Dostu bir gece ailesiyle birlikte kayboldu. Senette Lucretia'nın adı kaldı.
- **Sonra:** Bir yıl sonra dostundan bir mektup ve borcun yarısı geldi. Lucretia mektubu yaktı, parayı sakladı.
- **Portre:** wealthy Hispanic olive-oil trader in her late forties, broad face with a strong square jaw, wide mouth, strong Roman nose, dark hair with grey streaks in a tight braided crown, heavy gold earrings, deep red palla over her shoulders, small amphora of olive oil. Chin raised, looking down at the viewer, proud and unsmiling.

### 12. Yazı hocası Eutychus
- **Mekân:** 3 Tabularium · **Gün:** 3
- **Hikâye:** Eutychus revak altında çocuklara okuma yazma öğretir. Aileler aylarca ücret ödemedi, kendisi kirayı ödemek için borç aldı. Öğrencileri her sabah onu boş tahtanın başında bekledi.
- **Sonra:** Okuldan mezun olan çocuklar artık yazıyı okuyabildiği için senet imzalarken dolandırılmıyor.
- **Portre:** thin elderly teacher in his seventies, bald with a white fringe, very long narrow face, big ears, small round eyes, white stubble, patient amused smile, faded brown tunic with a grey cloak, wax tablet and stylus in hand. Head tilted, looking at the tablet.

### 13. Kervancı Malchus
- **Mekân:** 6 Palatium · **Gün:** 3
- **Hikâye:** Nabatî Malchus Petra'dan buhur ve tarçın getirir. Kervanı çölde soyuldu, yükün sahibi zararı ondan istedi. Malchus develerinin biri dışında her şeyini kaybetti.
- **Sonra:** Kalan devesiyle yeniden yola çıktı. Bu kez yanında kiralık okçular var.
- **Portre:** Nabataean caravan trader in his thirties, deep sun-darkened brown skin, lean hawk-like face, sharp hooked nose, trimmed pointed black beard, kohl-lined dark eyes, white-and-indigo headcloth wrapped around his head, saffron-orange robe, small bag of spices on a cord. Serious and watchful, looking off to the side.

### 14. Dokumacı Aelia
- **Mekân:** 4 Curia · **Gün:** 3
- **Hikâye:** Aelia'nın kocası Danube sınırında ölen bir lejyonerdi. Ödenmesi gereken birikimi aylarca gecikti. İki çocuğunu doyurmak için aldığı borç tezgâhını yuttu.
- **Sonra:** Birikim sonunda geldi. Aelia lejyon dullarına tezgâhında iş veriyor.
- **Portre:** young widow in her mid-twenties, pale skin, oval face with a high forehead, light brown hair, thin lips pressed together, red-rimmed determined grey eyes, dark charcoal palla over her head, spindle and wool in her hands. Looking straight at the viewer, unsmiling.

### 15. Taş ustası Vitalis
- **Mekân:** 7 Pantheon · **Gün:** 3
- **Hikâye:** Vitalis Pantheon'un kubbesinde çalışan ustalardandı. İskele çöktü, bacağı kırıldı. Çalışamadığı aylarda borç aldı, faiz bacağından hızlı iyileşti.
- **Sonra:** Topallıyor ama artık çırak yetiştiriyor. Her yeni iskeleyi kendisi kontrol ediyor.
- **Portre:** heavy-set stonemason in his forties, round fleshy face, flattened broken nose, stone dust in his greying hair and eyebrows, three-day stubble, weary but stubborn look, dusty grey-brown tunic, chisel and mallet in hand, leaning on a walking stick. Head turned to the left.

## 16–25 · Sıcak (4'er gün)

### 16. Tahıl tüccarı Himilco
- **Mekân:** 2 Rostra · **Gün:** 4
- **Hikâye:** Kartacalı Himilco'nun tahıl gemisi fırtına yüzünden üç hafta gecikti. Geldiğinde fiyatlar düşmüştü. Gemiyi kiralamak için aldığı ödünç, tahılın değerini aştı.
- **Sonra:** Şimdi gemileri ortaklaşa kiralıyor. Kartacalı tüccarlar ona "temkinli Himilco" diyor.
- **Portre:** Carthaginian grain merchant in his fifties, dark brown skin, broad round face with full cheeks, short grey-flecked beard, large dark eyes, gold ring in one ear, fine white tunic with red-purple stripes, a handful of wheat ears. Cautious half-smile.

### 17. Ekmekçi Cypria
- **Mekân:** 0 Forum · **Gün:** 4
- **Hikâye:** Kıbrıslı Cypria'nın değirmenini döndüren eşek bir sabah kaçtı ve bir senatörün bahçesini yedi. Senatör zarar davası açtı. Bir eşeğin bir gecelik ziyafeti dört günlük borç oldu.
- **Sonra:** Eşek geri bulundu. Cypria ona "Senatör" adını verdi.
- **Portre:** Cypriot baker woman in her forties, very round plump face, rosy cheeks, small upturned nose, double chin, frizzy auburn hair tied up in a scarf, flour on her cheeks and apron, big open laugh, holding a round loaf with marked sections.

### 18. Cam ustası Zenon
- **Mekân:** 0 Forum · **Gün:** 4
- **Hikâye:** Sidonlu Zenon cam üfler. Bir senatörün düğünü için yüz kadeh sipariş aldı. Fırını son gece çatladı, kadehlerin yarısı bitmedi. Senatör ceza şartını işletti.
- **Sonra:** Senatörün torunu yıllar sonra aynı dükkândan kadeh aldı. Zenon onlara ücret istemedi.
- **Portre:** Phoenician glassblower in his thirties, wide face, thick curly black beard, bushy eyebrows, flushed red cheeks and forehead from the furnace heat, singed sleeve, deep teal tunic, holding a delicate blue glass cup up to the light and admiring it.

### 19. Göz hekimi Hermogenes
- **Mekân:** 7 Pantheon · **Gün:** 4
- **Hikâye:** Hermogenes zengin bir tüccarın gözündeki perdeyi aldı. Tüccar zaten yarı kördü, ameliyat da kurtaramadı. Hekime dava açıp kazandı.
- **Sonra:** Hermogenes yoksulların gözlerine bedava bakıyor. Hastalarından biri tüccarın kâhyası çıktı.
- **Portre:** Greek eye physician in his sixties, long oval face, neat pointed white beard, thin aquiline nose, high forehead, bright intelligent slightly squinting eyes, dark blue himation over a white tunic, small bronze eye-salve stamp in his hand. Thoughtful, looking at the viewer.

### 20. Mozaikçi Felicitas
- **Mekân:** 6 Palatium · **Gün:** 4
- **Hikâye:** Felicitas sarayın bir salonu için deniz mozaiği yaptı. Saray kâhyası, sipariş ettiği renk taşlarının parasını ödemeden işi teslim aldı. Taş tüccarına borç Felicitas'ın üstüne kaldı.
- **Sonra:** Mozaik bugün de salonda duruyor. Köşesine, küçük bir zincir kıran balık işlendi.
- **Portre:** woman mosaicist in her thirties, angular thin face, sharp cheekbones, straight dark eyebrows, short black hair tied back with a cloth, small scar on her chin, mustard-yellow work tunic, small hammer, coloured tesserae in her palm. Focused, looking down at the tesserae.

### 21. Marangoz Saturninus
- **Mekân:** 2 Rostra · **Gün:** 4
- **Hikâye:** Saturninus Ostia limanında gemi tamir eder. Onardığı bir gemi ilk seferinde batınca sahibi suçu ona yükledi. Oysa gemi aşırı yüklenmişti ve bunu bilen tayfa susturulmuştu.
- **Sonra:** Bir tayfa sonunda konuştu. Saturninus artık her tamirden önce yük kaydını istiyor.
- **Portre:** broad-shouldered shipwright in his thirties, wide square jaw, sun-weathered tanned skin, sandy-blond curly hair and short beard, squinting light eyes with crow's feet, faded red tunic with wood shavings on it, adze resting on his shoulder. Confident grin.

### 22. Senet yazıcısı Faustus
- **Mekân:** 3 Tabularium · **Gün:** 4
- **Hikâye:** Faustus para karşılığı başkalarının senetlerini yazar. Bir gün yazdığı bir senette tek bir rakamı yanlış koydu, borçlu iflas etti. Kendi hatasını tazmin etmek için borca girdi.
- **Sonra:** Her senedi artık iki kez okuyor ve borçluya yüksek sesle okutuyor.
- **Portre:** nervous young scribe in his early twenties, pale skinny face, long thin nose, wispy first beard, worried raised eyebrows, ink-stained fingers, reed pen behind his ear, light grey tunic, bundle of wax tablets clutched to his chest. Glancing sideways anxiously.

### 23. Flütçü Iucunda
- **Mekân:** 5 Capitolium · **Gün:** 4
- **Hikâye:** Iucunda kurban törenlerinde çifte flüt çalar. Tören dernekleri sözleşmesini yenilemedi, yerine bir yeğeni getirdiler. Kendi flütlerini yaptırmak için aldığı borç ödenmeden kaldı.
- **Sonra:** Yeğen ilk törende yanlış ezgiyi çaldı. Iucunda ertesi hafta görevine döndü.
- **Portre:** woman musician in her twenties, freckled heart-shaped face, wide smile with dimples, wild curly red-brown hair with an ivy wreath, green-and-white tunic, holding a Roman double pipe (tibiae). Cheerful, head tilted.

### 24. Bekçi Crescens
- **Mekân:** 4 Curia · **Gün:** 4
- **Hikâye:** Crescens gece bekçisi ve itfaiyecidir. Bir yangında bir aileyi kurtardı ama evlerini kurtaramadı. Ev sahibi, söndürmede kırılan kapı ve duvarların bedelini ondan istedi.
- **Sonra:** Kurtardığı ailenin oğlu da artık itfaiyeci.
- **Portre:** night watchman (vigil) in his forties, stocky and barrel-chested, round bald head, thick neck, short black beard, chipped front tooth, soot mark on his forehead, dark brown tunic, bucket and axe. Steady and kind, looking at the viewer.

### 25. Genç Gnaeus
- **Mekân:** 4 Curia · **Gün:** 4
- **Hikâye:** Gnaeus soylu bir ailenin oğlu. Babası iflas edince borcu kendi omzuna aldı. Kimse ona acımıyor: soylu çocuğu diye. Gnaeus yine de her alacaklıya tek tek ödemeye çalıştı.
- **Sonra:** Senatoya hiç giremedi. Ama borcunu ödediği esnaf, düğününde en ön sırada oturdu.
- **Portre:** young Roman aristocrat around twenty, pale thin face, straight fine nose, short neatly combed light-brown hair, clean-shaven, dark circles under earnest grey eyes, worn but fine white toga with a narrow purple stripe, a pale band on his finger where a signet ring used to be. Melancholic, looking down.

## 26–30 · Ağır (5'er gün)

### 26. Aşçı Restituta
- **Mekân:** 6 Palatium · **Gün:** 5
- **Hikâye:** Restituta yıllarca saray mutfağında çalıştı, azat edilince kendi aşevini açtı. Bir ziyafet için yemek hazırladı. Ev sahibi, yemekte zehir olduğunu iddia edip ödemeyi reddetti. Oysa yalnızca çok fazla şarap içilmişti.
- **Sonra:** Aşevinin menüsünde artık "Zehirsiz kuzu" diye bir yemek var.
- **Portre:** old freedwoman cook in her sixties, very plump, round wrinkled face, laughing squinting eyes, a missing tooth, flushed cheeks, white linen cap over grey hair, rust-orange tunic with a stained apron, wooden spoon in hand.

### 27. Kitapçı Dorotheus
- **Mekân:** 3 Tabularium · **Gün:** 5
- **Hikâye:** Dorotheus yeni bir şiir kitabının haklarını yazarından pahalıya satın aldı. Daha kendi kopyaları satışa çıkmadan, başka bir dükkân korsan kopyaları yarı fiyata sattı. Yazara olan borcu kaldı.
- **Sonra:** Yazar borcu yarıya indirdi ve bir sonraki kitabını yalnız Dorotheus'a verdi.
- **Portre:** bookseller in his fifties, plump soft face, round cheeks, balding with long thin grey hair, squinting tired short-sighted eyes, ink on his sleeve, mustard-brown tunic, scroll case under his arm. Absent-minded smile.

### 28. Parfümcü Seleukos
- **Mekân:** 6 Palatium · **Gün:** 5
- **Hikâye:** Antakyalı Seleukos sarayın hanımlarına parfüm yapar. Değerli bir nardin yağı yükünü emanet ettiği kâhya, yükü satıp kayboldu. Tüccar parasını Seleukos'tan istedi.
- **Sonra:** Saray hanımlarından biri kâhyanın izini buldu. Seleukos ona adını taşıyan bir parfüm yaptı.
- **Portre:** elegant Syrian perfumer in his thirties, olive skin, slim oval face, oiled black ringlets, thin groomed moustache and goatee, kohl-lined eyes, gold earring, purple-and-gold embroidered tunic, small glass and alabaster bottles in his hands. Faint knowing smile.

### 29. Hancı Pomponia
- **Mekân:** 0 Forum · **Gün:** 5
- **Hikâye:** Pomponia'nın hanında kalan bir yabancı, gece başka bir müşterinin kesesini çaldı. Roma hukukunda hancı, misafirlerinin eşyasından sorumludur. Kese kalın, Pomponia'nın kasası inceydi.
- **Sonra:** Hırsız Ostia'da yakalandı. Pomponia hanının kapısına bekçi köpeği bağladı, adı Praetor.
- **Portre:** tall sturdy innkeeper woman in her forties, long face with a strong chin, hooked nose, sharp narrowed eyes, one raised eyebrow, black hair streaked with grey pulled back tight, dark wine-red tunic, ring of iron keys on her belt, wine jug in hand. Skeptical smirk.

### 30. Eski liktor Rufus
- **Mekân:** 1 Bazilika Iulia · **Gün:** 5
- **Hikâye:** Rufus yirmi yıl boyunca praetor'un önünde fasces taşıyan liktordu. Borçluları zincire kendi elleriyle götürdü. Emekli olunca kızının çeyizi için borç aldı ve bir gün kendisi o merdivenden zincirle indirildi.
- **Sonra:** Rufus artık Bazilika'nın merdiveninde oturuyor. Zincire götürülen herkese adını sorup kurtarıcısını bulmasına yardım ediyor.
- **Portre:** grizzled former lictor in his sixties, tall and gaunt, long hard face with deep lines, heavy brow, close-cropped white hair, white stubble, old scar on his cheek, stern but sad eyes, dull red cloak, a bundle of rods (fasces) leaning beside him. Looking straight at the viewer.

---

## Notlar
- Hukuki dayanaklar (doğruluk için): hancının misafir eşyasından sorumluluğu (*receptum cauponum*), kefalet, ceza şartı (*stipulatio poenae*),
  borçlunun alacaklıya teslimi (*addictio*). Hikâyeler bunlara dokunuyor ama ders vermiyor.
- Adlar uydurma; tarihî kişilerle örtüşmemesine dikkat edildi.
- Sıra kolaydan zora ama hikâyeler bağımsız: sıra elemeden sonra değişebilir.
- Ses tonu: hüzün var, umut ağır basar. "Sonra" cümleleri kısa ve hafif esprili.
