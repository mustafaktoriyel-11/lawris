# Klasik menü görselindeki magistrat başını (kullanıcının yüzü) yeni tema görseline taşır.
# Yeni görsel ≈ klasik × S + (OX, OY) (Gemini kompozisyonu korudu; gövde kaydıyla ölçüldü).
import sys, numpy as np, cv2
from PIL import Image
S, OX, OY = 1.338, 3, -8
kl = cv2.cvtColor(np.asarray(Image.open('/home/claude/lawris/img/menu-tapinak.webp').convert('RGB')), cv2.COLOR_RGB2BGR)
def bas_maskesi(img, poly):
    L = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    m = np.zeros(L.shape, np.uint8); cv2.fillPoly(m, [np.array(poly, np.int32)], 255)
    acik = ((L > 118) * 255).astype(np.uint8)
    acik = cv2.morphologyEx(acik, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    acik = cv2.dilate(acik, np.ones((5, 5), np.uint8))   # mürekkep dış hattı da dahil
    r = cv2.bitwise_and(m, acik)
    # delikleri doldur
    cs, _ = cv2.findContours(r, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    f = np.zeros_like(r); cv2.drawContours(f, cs, -1, 255, -1)
    return f
def isle(src, dst, ornek):
    yeni = cv2.cvtColor(np.asarray(Image.open(src).convert('RGB')), cv2.COLOR_RGB2BGR)
    H, W = yeni.shape[:2]
    # klasik görseli yeni ölçeğe getir
    M = np.float32([[S, 0, OX], [0, S, OY]])
    kb = cv2.warpAffine(kl, M, (W, H), flags=cv2.INTER_CUBIC)
    # klasik baş + boyun (yakaya kadar) çokgeni, klasik koordinatta -> yeni
    pk = [(931, 1150), (980, 1150), (988, 1185), (982, 1206), (970, 1212), (940, 1212), (926, 1200), (922, 1178)]
    pn = [(x * S + OX, y * S + OY) for x, y in pk]
    mb = bas_maskesi(kb, pn)
    # yeni görselin kendi başı (Gemini): daha geniş kıvırcık saç, omza kadar
    pyeni = [(1238, 1528), (1322, 1528), (1326, 1600), (1308, 1616), (1252, 1616), (1234, 1600)]
    my = bas_maskesi(yeni, pyeni)
    sil = cv2.dilate(cv2.bitwise_and(my, cv2.bitwise_not(mb)), np.ones((3, 3), np.uint8))
    # yakanın altına (gövde) dokunma
    sil[1612:, :] = 0
    temiz = cv2.inpaint(yeni, sil, 6, cv2.INPAINT_TELEA)
    # renk: başın tonunu yeni heykelin gövde tonuna histogram eşlemesiyle uydur (kanal başına, LAB)
    lab_k = cv2.cvtColor(kb, cv2.COLOR_BGR2LAB); lab_y = cv2.cvtColor(yeni, cv2.COLOR_BGR2LAB)
    x0, y0, x1, y1 = ornek
    ref = lab_y[y0:y1, x0:x1].reshape(-1, 3)
    # klasikteki aynı gövde bölgesi (ters dönüşüm)
    kx0, ky0, kx1, ky1 = [int((v - o) / S) for v, o in zip((x0, y0, x1, y1), (OX, OY, OX, OY))]
    kref = cv2.cvtColor(kl, cv2.COLOR_BGR2LAB)[ky0:ky1, kx0:kx1].reshape(-1, 3)
    out = lab_k.copy().astype(np.float32)
    for ch in range(3):
        a = np.sort(kref[:, ch].astype(np.float32)); b = np.sort(ref[:, ch].astype(np.float32))
        q = np.linspace(0, 1, 256)
        xa = np.quantile(a, q); xb = np.quantile(b, q)
        out[..., ch] = np.interp(out[..., ch], xa, xb)
    renk = cv2.cvtColor(np.clip(out, 0, 255).astype(np.uint8), cv2.COLOR_LAB2BGR)
    # hafif keskinleştirme (büyütme yumuşaklığı)
    bl = cv2.GaussianBlur(renk, (0, 0), 1.0); renk = cv2.addWeighted(renk, 1.4, bl, -0.4, 0)
    a = cv2.GaussianBlur(mb.astype(np.float32) / 255, (0, 0), 0.9)[..., None]
    sonuc = (renk * a + temiz * (1 - a)).astype(np.uint8)
    Image.fromarray(cv2.cvtColor(sonuc, cv2.COLOR_BGR2RGB)).save(dst, quality=95)
    cv2.imwrite(dst.replace('.jpg', '-maske.png'), np.dstack([mb, my, sil]))
# gövde örnek bölgesi (yeni koordinat): tunik göğüs kısmı
ORNEK = (1250, 1625, 1320, 1700)
isle('kaynak/cpl-gunduz.jpg', 'cpl-gunduz-yuz.jpg', ORNEK)
isle('kaynak/cpl-gece-samanyolu.jpg', 'cpl-gece-yuz.jpg', ORNEK)
