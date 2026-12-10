"""Menü görselindeki parşömen başlık şeridini siler (gök ile doldurur).
Kullanım: python3 -I araclar/menu-serit-sil.py <kaynak> <hedef>
Her satır şeridin solundaki ve sağındaki gök renkleri arasında doğrusal geçişle doldurulur,
üstüne şeridin hemen altındaki göğün ince dokusu (yüksek geçiren) eklenir, kenarlar yumuşak harmanlanır."""
import sys
import cv2
import numpy as np

X0, X1, Y1 = 320, 765, 130   # şerit + gölgesi (1080x1935 görselde)
F = 14                        # kenar yumuşatma

src, dst = sys.argv[1], sys.argv[2]
im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
assert im.shape[1] == 1080, im.shape
f = im[:, :, :3].astype(np.float32)
fill = f.copy()
w = X1 - X0
t = np.linspace(0, 1, w)[None, :, None]
for y in range(Y1):
    L = f[y, X0 - 12:X0].mean(0)
    R = f[y, X1:X1 + 12].mean(0)
    fill[y, X0:X1] = L * (1 - t[0]) + R * t[0]
# doku: göğün ince grenine yakın, hafif bulanık rastgele gren (alttan doku kopyalamak gece görsellerinde iz bırakıyordu)
rng = np.random.default_rng(7)
bl6 = cv2.GaussianBlur(f, (0, 0), 6)
std = float((f[:Y1, 60:X0 - 20] - bl6[:Y1, 60:X0 - 20]).std())   # şeridin solundaki düz gökten
nz = cv2.GaussianBlur(rng.normal(0, 1, (Y1, w)).astype(np.float32), (0, 0), 0.8)
nz *= std / (nz.std() + 1e-6)
print(src, 'gren', round(std, 2))
fill[:Y1, X0:X1] += nz[..., None]
# yumuşak maske
m = np.zeros(f.shape[:2], np.float32)
m[:Y1, X0:X1] = 1
m = cv2.GaussianBlur(cv2.dilate(m, np.ones((5, 5), np.uint8)), (0, 0), F / 3)
out = f * (1 - m[..., None]) + fill * m[..., None]
im[:, :, :3] = np.clip(out, 0, 255).astype(np.uint8)
cv2.imwrite(dst, im, [cv2.IMWRITE_WEBP_QUALITY, 90])
