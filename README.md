# Lex Stack

*Türkçe (varsayılan) · [English version below](#english)*

**▶ Oyna: https://lexstack.lexodak.com/**

Lex Stack, hukuk temalı, düşen bloklu bir bulmaca oyunudur. Tahta 9 sütun x 18 satırdır ve parçalar 3-6 hücreli evrensel hukuk sembolleridir: Sütun, Tokmak, Kanun, Terazi, Paragraf, Kılıç ve Kalem (Kalem iki kat, Kılıç üç torbada bir gelir). Düz HTML, CSS ve JavaScript (Canvas 2D) ile yazılmıştır; paket veya ağ bağımlılığı yoktur.

## Nasıl oynanır

- Parçaları sola/sağa kaydırın, döndürün, hızlı indirin veya düşürün.
- Tamamen dolan satırlar silinir ve "Hüküm!" yazısı çıkar.
- Her 8 satırda yeni bir Roma mekânına geçersiniz: Forum, Bazilika Iulia, Rostra, Tabularium, Curia Iulia (Senato), Capitolium, Palatium, Pantheon; ardından sonsuz mod (İmparatorluk) başlar: sahneler yeniden döner, hız artmaya devam eder. Her mekân 3 aşamadır (I, II, III; satır 0-2, 3-5, 6-7) ve her aşamada yerçekimi bir kademe hızlanır.
- Puan etiketi "İçtihat puanı"dır; sıradaki 3 parça "Sıradaki" kutusunda görünür (ilki büyük). Hız tablosu aşama başınadır: 1000 ms/satırdan başlar, 8. mekânın son aşamasında 180 ms'dir; sonsuzda her aşamada x0,96, en hızlı 110 ms.
- **Talik**: her parçada bir kez, geçerli parçayı beklemeye alır (boşsa sıradaki gelir, doluysa yer değiştirirler; altın parça altın kalır). Klavyede C veya Shift, dokunmatikte HUD'daki Talik kutusu ya da ⇄ düğmesi.
- **Altın** parçalar yalnızca **Sütun** ve **Kanun**'dan gelir: bu iki türden gelen parça %40 ihtimalle altındır; 6 parçadır altın gelmediyse sıradaki Sütun/Kanun garanti altın olur. Yerleştiğinde:
  - Sütun: altındaki boş hücreleri mermerle doldurur.
  - Kanun (LEX tableti, kanun hükmü): tahtadaki en alttaki 2 dolu satırı siler, +100 puan.
- **Günlük Dava**: herkes için aynı parça sırası (UTC gününe bağlı tohum), 2 dakikalık oyun, günlük seri takibi ve sonucu paylaşma. Açılış ekranındaki "Günlük Dava" düğmesinden başlar.
- **Titreşim** (Android): parça yerleşince çok kısa, satır silince biraz daha uzun (satır sayısıyla artan) ve hızlı düşürmede titreşim verilir. Duraklatma kartındaki "Titreşim" düğmesiyle kapatılır (varsayılan açık).

## Kontroller

- Klavye: ← → hareket, ↑ veya X döndür, ↓ yavaş in, Boşluk düşür, C veya Shift talik, P duraklat.
- Dokunmatik: tahtanın altındaki düğmeler (⇄ = Talik); tahtada sürükleme (hareket), dokunma (döndür), hızlı aşağı fiske (düşür).

## GitHub Pages ile yayınlama

1. Depoyu GitHub'a gönderin.
2. Settings → Pages → Build and deployment → Source: **Deploy from a branch**.
3. Branch: `main`, klasör: `/ (root)` seçip kaydedin.
4. Birkaç dakika sonra oyun `https://<kullanici>.github.io/<depo>/` adresinde açılır.

Tüm yollar göreceli olduğundan alt dizinde de çalışır. `.nojekyll` dosyası ve `manifest.webmanifest` ileride PWA/Capacitor paketlemesi için hazırdır.

## Yerelde çalıştırma

ES modülleri kullanıldığı için bir yerel sunucu gerekir: `python3 -m http.server` ve ardından `http://localhost:8000`.

## Dil / Language

Oyun dört dilde gelir: Türkçe, İngilizce, İspanyolca ve Brezilya Portekizcesi (TR, EN, ES, PT-BR). Dil tarayıcı dilinden seçilir; açılış ekranı ve duraklatma kartındaki açılır dil seçicisiyle anında değiştirilir; seçim `localStorage` (`lexstack.dil`) içinde saklanır. Yeni dil eklemek için `js/i18n.js` içindeki sözlüklere yeni bir dil eklemek yeterlidir.

## English

**Play: https://lexstack.lexodak.com/**

Lex Stack is a legal-themed falling-block puzzle. The board is 9 columns x 18 rows and the pieces are 3-6 cell legal symbols: Column, Gavel, Law book, Scales, Section (§), Sword and Pen (the Pen appears twice per bag, the Sword every third bag). It is plain HTML, CSS and JavaScript (Canvas 2D) with no packages or network dependencies.

### How to play

- Slide, rotate, soft-drop or hard-drop the pieces.
- Completed rows are cleared and "Verdict!" flashes.
- Every 8 rows you move to a new Roman place: Forum, Basilica Iulia, Rostra, Tabularium, Curia Iulia (Senate), Capitolium, Palatine Palace, Pantheon; then Endless Imperium begins (scenes cycle, speed keeps rising). Each place has 3 stages (I, II, III; rows 0-2, 3-5, 6-7) and gravity steps up at every stage.
- The score label is "Precedent"; the next 3 pieces show in the "Next" box (the first is large). Gravity follows a per-stage table: 1000 ms/row at the start, 180 ms in the last stage of the 8th place, then x0.96 per stage in endless down to 110 ms.
- **Hold** (once per piece): set the current piece aside (the next one comes if the slot is empty, otherwise they swap; a golden piece stays golden). Use C or Shift on a keyboard, the Hold box in the HUD or the ⇄ button on touch screens.
- **Golden** pieces come only from **Column** and **Law book**: a piece of either type is golden with a 40% chance, and after 6 pieces without a golden one the next Column/Law book is guaranteed golden. When it lands:
  - Column: fills the empty cells beneath it with marble.
  - Law book (LEX tablet, "statute"): clears the 2 lowest filled rows on the board, +100 points.
- **Daily Case**: everyone gets the same piece order (seeded by the UTC date), a 2-minute run, a daily streak and a share button. Start it from the "Daily Case" button on the start screen.
- **Vibration** (Android): a very short pulse when a piece locks, a slightly longer one (growing with the number of rows) on line clears, and one on hard drop. Turn it off with the "Vibration" button on the pause card (on by default).

### Controls

- Keyboard: ← → move, ↑ or X rotate, ↓ soft drop, Space drop, C or Shift hold, P pause.
- Touch: buttons under the board (⇄ = Hold); drag on the board to move, tap to rotate, flick down to drop.

### Language

The game ships in four languages: Turkish, English, Spanish and Brazilian Portuguese (TR, EN, ES, PT-BR). The initial language follows the browser; use the dropdown selector on the start screen or the pause card to change it live. The choice is stored in `localStorage` (`lexstack.dil`; old `lawris.*` keys are migrated automatically on first launch). To add a language, add a dictionary to `js/i18n.js`. The privacy policy is available as `privacy.html` (Turkish) and `privacy-en.html` (English).

## Müzik ve kaynaklar / Music credits

Arka plan müziği, `audio/` klasöründeki gerçek çalgı kayıtlarını (folk harp, konser harbi, blok flüt, psaltery, çerçeve davulu, darbuka, tef, shaker, parmak zilleri) uyarlamalı bir diziciyle çalar; örnekler yüklenene kadar eski prosedürel sesler devrede kalır. Örnekler [Versilian Community Sample Library](https://github.com/sgossner/VCSL) kütüphanesinden alınmıştır (CC0 1.0, kamu malı; atıf zorunlu değildir, teşekkürle belirtilir). Ayrıntı: `audio/LICENSE.txt`.

Background music is played by an adaptive sequencer using the real instrument recordings in `audio/` (folk harp, concert harp, recorders, psaltery, frame drum, darbuka, tambourine, shaker, finger cymbals); the old synthesized voices stay as a fallback until the samples are decoded. Samples come from the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) (CC0 1.0 public domain; attribution not required, credited with thanks). See `audio/LICENSE.txt`.

## Android derleme

Android uygulaması Capacitor ile paketlenir; derleme GitHub Actions'ta yapılır (`.github/workflows/android.yml`). Yerelde bir şey kurmanız gerekmez.

- **Test APK'sı:** commit mesajına `[apk]` yazın (ör. `git commit -m "yeni ses [apk]"`) ya da Actions sekmesinden "Android APK" iş akışını elle başlatın (her gece de otomatik derlenir). Bitince **Releases › Android test sürümü** (`android-test`) altında `lex-stack-test.apk` çıkar; telefona indirip kurun. Sabit test imzası kullanıldığı için yeni sürüm eskisinin üzerine kurulur.
- **Play Store (AAB):** bir kez yükleme anahtarı üretin: `keytool -genkeypair -v -keystore lexstack-upload.jks -alias lexstack -keyalg RSA -keysize 2048 -validity 10000`. Ardından Settings › Secrets and variables › Actions bölümüne şu 4 gizli değeri ekleyin: `LS_UPLOAD_KEYSTORE_B64` (`base64 -w0 lexstack-upload.jks` çıktısı), `LS_UPLOAD_STORE_PASSWORD`, `LS_UPLOAD_KEY_ALIAS`, `LS_UPLOAD_KEY_PASSWORD`. Her derlemede imzalı `lex-stack.aab` iş akışı çıktısında (Artifacts › `lex-stack-aab-play`) saklanır; Play Console'a bu dosyayı yükleyin. Gizli değerler yoksa AAB geçici anahtarla imzalanır (`lex-stack-aab-deneme`) ve Play'e yüklenemez.
- **Sürüm:** `versionName` kök dizindeki `VERSION` dosyasından, `versionCode` iş akışı çalışma numarasından gelir.
- Gerekli depo ayarı: Settings › Actions › General › Workflow permissions › **Read and write permissions**.

## Telif / Copyright

© 2026 Mustafa Gökdemir. Tüm hakları saklıdır; bu depo açık kaynak değildir. All rights reserved; this repository is not open source. Bkz. / See [LICENSE](LICENSE).
