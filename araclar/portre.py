"""Portreleri kırp, zemin tonunu eşitle, 512x512 webp kaydet.

Kullanım:
  python3 -I portre.py <cikti_klasoru> NN:ust:cene:merkezx[:kenar]=<girdi> ...
  ust/cene/merkezx: 2048 kaynakta baş üstü y, çene y, baş merkezi x (elle ölçülür).
  kenar (isteğe bağlı): kare kenarı; eşya alçakta kalıyorsa büyütülür.
Zemin tonu sabit hedefe (TARGET, 01–05 grubunun ortalaması) çekilir.

Kullanılan ölçüler:
  01:140:1070:960:2048  02:190:935:1000  03:165:1110:960  04:135:1140:980  05:140:915:960:2048
  06:135:790:960:1900  07:150:850:930  08:135:860:960  09:190:1100:900:2048  10:140:830:950
  11:150:800:965:2048  12:165:960:990  13:140:1000:960  14:140:920:990  15:140:960:965
  16:180:975:980:2048  17:240:1110:960:2048  18:165:1020:990:2048  19:180:960:980  20:180:1020:950:2048
  21:140:1000:960:2048  22:135:960:960:2048  23:130:920:960:2048  24:190:950:980:2048  25:150:1040:970:2048
  26:180:1075:950:2048  27:130:775:960:2048  28:145:790:980:2048  29:125:800:960:1900  30:140:880:960:2048
"""
import sys, os
import numpy as np
import cv2
from PIL import Image

RATIO = 0.40      # baş yüksekliği / kare kenarı
TOP = 0.06        # baş üstü boşluğu / kare kenarı
STRENGTH = 0.7    # zemin tonu eşitleme gücü
TARGET = np.array([152.8, 191.1, 216.7], dtype=np.float32)  # BGR


def bg_mean(im):
    s = np.concatenate([im[20:260, 20:260].reshape(-1, 3), im[20:260, -260:-20].reshape(-1, 3)])
    return s.astype(np.float32).mean(0)


def main():
    out = sys.argv[1]
    os.makedirs(out, exist_ok=True)
    for arg in sys.argv[2:]:
        spec, path = arg.split("=", 1)
        parts = spec.split(":")
        num, top, chin, cx = parts[0], *map(int, parts[1:4])
        im = cv2.imread(path)
        h, w = im.shape[:2]
        S = int(parts[4]) if len(parts) > 4 else int((chin - top) / RATIO)
        S = min(S, w, h)
        y0 = max(0, min(h - S, int(top - TOP * S)))
        x0 = max(0, min(w - S, int(cx - S / 2)))
        crop = im[y0:y0 + S, x0:x0 + S].astype(np.float32)
        gain = 1 + STRENGTH * (TARGET / bg_mean(im) - 1)
        crop = np.clip(crop * gain, 0, 255).astype(np.uint8)
        small = cv2.resize(crop, (512, 512), interpolation=cv2.INTER_AREA)
        rgb = Image.fromarray(cv2.cvtColor(small, cv2.COLOR_BGR2RGB))
        dst = os.path.join(out, f"{num}.webp")
        q = 82
        while True:
            rgb.save(dst, "WEBP", quality=q, method=6)
            if os.path.getsize(dst) <= 45000 or q <= 60:
                break
            q -= 4
        print(num, f"S={S} y0={y0} x0={x0} q={q}", os.path.getsize(dst) // 1024, "KB")


if __name__ == "__main__":
    main()
