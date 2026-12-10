import sys, cv2, numpy as np
from PIL import Image
src, dst, dbg = sys.argv[1], sys.argv[2], sys.argv[3]
im = np.array(Image.open(src).convert('RGB'))
h, w = im.shape[:2]
g = cv2.cvtColor(im, cv2.COLOR_RGB2GRAY).astype(np.int16)
med = cv2.medianBlur(g.astype(np.uint8), 21).astype(np.int16)
diff = g - med
# region: corners (C px square) + edge bands (B px)
C, B = 150, 40
reg = np.zeros((h, w), bool)
reg[:B, :] = reg[-B:, :] = True
reg[:520, :34] = reg[:520, -34:] = True
reg[-280:, :34] = reg[-280:, -34:] = True
reg[:C, :C] = reg[:C, -C:] = reg[-C:, :C] = reg[-C:, -C:] = True
# straight frame lines: top y~18-20, bottom y~h-24..h-17, sides x~14
lines = np.zeros((h, w), bool)
lines[13:27, :] = True; lines[h-30:h-8, :] = True
lines[:520, 8:22] = lines[:520, w-22:w-8] = True
lines[h-280:, 8:22] = lines[h-280:, w-22:w-8] = True
reg |= lines
# corner boxes: also catch dim ornament parts
cb = np.zeros((h, w), bool)
cb[:140, :140] = cb[:140, -140:] = cb[-120:, :140] = cb[-120:, -140:] = True
# exclude top-centre scroll banner
reg[:110, 330:750] = False
m = ((diff > 18) & reg) | ((diff > 8) & lines) | ((np.abs(diff) > 12) & cb)
m[:110, 330:750] = False
m = cv2.dilate(m.astype(np.uint8)*255, np.ones((7,7), np.uint8))
# golden flower ornaments at bottom corners: catch saturated warm blobs near corners too
hsv = cv2.cvtColor(im, cv2.COLOR_RGB2HSV)
warm = ((hsv[...,0] < 30) & (hsv[...,1] > 45) & (hsv[...,2] > 100)).astype(np.uint8)*255
cm = np.zeros((h, w), np.uint8); cm[-90:, :110] = cm[-90:, -110:] = 255
m = cv2.bitwise_or(m, cv2.dilate(cv2.bitwise_and(warm, cm), np.ones((9,9), np.uint8)))
out = cv2.inpaint(cv2.cvtColor(im, cv2.COLOR_RGB2BGR), m, 9, cv2.INPAINT_TELEA)
out = cv2.cvtColor(out, cv2.COLOR_BGR2RGB)
Image.fromarray(out).save(dst, 'WEBP', quality=90, method=6)
vis = im.copy(); vis[m > 0] = [255, 0, 0]
Image.fromarray(vis).save(dbg)
