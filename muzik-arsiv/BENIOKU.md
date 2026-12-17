# Müzik arşivi (17 Aralık 2026)

Gladyatör havasında, telife takılmayan özgün müzik denemesi. Beğenildi ama Lex Stack'in ruhuna uymadığı için oyunda kullanılmadı; ileride başka bir iş için saklanıyor.

## Bu dalda neler var

### Kayıtlar (`kayitlar/`)
- `lex-stack-tema-taslak1..6.m4a`: menü teması taslakları. Taslak 5 karakteriyle beğenildi; taslak 6 oyunun kancasını kullanır (duduk soruyor, arp cevaplıyor, ardından ağıt ve kadın sesi), 46 sn.
- `lex-stack-oyun-taslak1.m4a`: daha ağır ve epik oyun müziği denemesi (104 BPM, korno ve çello kanca, timpani), 46 sn.
- `lex-stack-gecis-denemesi.m4a`: oyunun ses motorundan kayıt. Menüde taslak 6, 27. saniyede Oyna, ardından eski oyun müziği.

### Oyuna bağlı hâli (kod)
- `js/music.js`
  - `?muzik=yeni`: yeni oyun müziği (`yeniStep`) ve menüde tema kaydı.
  - `?menu=tema`: yalnız menü teması, oyun müziği eski.
- `audio/y*.mp3`: VSCO-2 CE çalgıları (CC0) ve VCSL çerçeve davulu (CC0). Yaklaşık 900 KB.
- `audio/tema.mp3`: taslak 6 (112 kbps).
- `js/sfx.js` `oyna()` ve `js/main.js`: Oyna'ya basınca tokmak vuruşu. Ses düzeyi 0.42 olarak ayarlandı ama dinlenmedi.

### Üretim betikleri (`betikler/`)
- `render.py` .. `render6.py`: menü teması taslakları.
- `render7.py`: oyun müziği denemesi.
- `kur.py`, `harita.json`: örnek yükleme ve VSCO-2 CE nota haritası.
- `cevir.py`: oyun için mp3 örneklerini üretir.
- `test.py`: tarayıcıda ses düzeyi ölçümü.
- `kayit.py`: oyunun ses motorundan kayıt alır.

Betikler `/tmp/muz`, `/tmp/vokal`, `/tmp/duduk-zip` ve `/home/claude/sgossner/...` yollarını bekler. Yeniden çalıştırmak için kaynakları oraya koymak gerekir.

## Kaynaklar ve lisanslar
- **Duduk:** Darro 2017 Duduk sample kütüphanesi.
  - Ücretsiz kullanılabilir, ama örnekler örnek/kütüphane olarak dağıtılamaz ve satılamaz. Bu yüzden ham duduk örnekleri bu depoda yok, yalnız işlenmiş kayıtlarda duyulur.
  - Kullanılırsa künye: "Duduk: Darro 2017". Kaynak zip kullanıcıda.
- **Kadın sesi:** Freesound CC0 kayıtları: 213259 (laa), 211961 (ahohe), 211629 (uuuhh), 329500 (duuu, kullanılmadı).
- **Orkestra:** VSCO-2 Community Edition (CC0).
- **Arp, psaltery, davul:** VCSL (CC0).
- **Telif notu:**
  - Üslup korunmaz, ezgi korunur.
  - "Now We Are Free" ezgisinden ve "Mars" (Holst) tarzı 5/4 savaş ostinatosundan uzak duruldu.
  - Bu not hukuki görüş değildir.
