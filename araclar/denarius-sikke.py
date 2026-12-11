# Altın aureus sikkesi (v71; eskiden gümüş denarius): elle dövülmüş kenar, boncuklu çember, defne, ortada sekiz kollu yıldız (sidus)
import math, random
random.seed(7)
C = 24
# elle dövülmüş kenar
pts = []
for k in range(72):
    a = 2*math.pi*k/72
    r = 22.2 + 0.45*math.sin(3*a+0.7) + 0.3*math.sin(7*a) + random.uniform(-0.12, 0.12)
    pts.append((C + r*math.cos(a), C + r*math.sin(a)))
edge = 'M' + ' L'.join(f'{x:.2f} {y:.2f}' for x, y in pts) + 'Z'
# defne: iki dal, alttan (90°) yukarı (~ -60° / 240°)
leaves = []
for side in (-1, 1):
    for j in range(7):
        ang = math.radians(90 + side * (22 + j * 19))   # alt ortadan yukarı
        r = 14.6
        x, y = C + r*math.cos(ang), C + r*math.sin(ang)
        tang = math.degrees(ang) + 90 * side        # dal yönü
        for off in (-1, 1):
            rot = tang + off * 38 + 180
            leaves.append(f'<path d="M0 0Q1.9-1.45 4.1 0Q1.9 1.45 0 0z" transform="translate({x:.2f} {y:.2f}) rotate({rot:.1f})"/>')
stem = ' '.join(f'M{C+14.6*math.cos(math.radians(90+sd*18)):.2f} {C+14.6*math.sin(math.radians(90+sd*18)):.2f} A14.6 14.6 0 0 {1 if sd>0 else 0} {C+14.6*math.cos(math.radians(90+sd*140)):.2f} {C+14.6*math.sin(math.radians(90+sd*140)):.2f}' for sd in (-1,1))
import math as _m
st='M'+' L'.join(f'{(7.6 if k%2==0 else 2.6)*_m.cos(_m.pi*k/8-_m.pi/2):.2f} {(7.6 if k%2==0 else 2.6)*_m.sin(_m.pi*k/8-_m.pi/2):.2f}' for k in range(16))+'Z'
svg = f'''<svg class="dn-ic" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="dnG" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#FFF4C8"/><stop offset=".45" stop-color="#E9BD45"/><stop offset="1" stop-color="#9C6A12"/></radialGradient></defs><path d="{edge}" fill="url(#dnG)" stroke="#5A3C06" stroke-width="1.1"/><circle cx="24" cy="24" r="19.3" fill="none" stroke="#8A5E0E" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="0 2.53"/><path d="{stem}" fill="none" stroke="#8A5E0E" stroke-width=".7"/><g fill="#C9962C" stroke="#6E4A08" stroke-width=".35">{''.join(leaves)}</g><g transform="translate(24 24)"><path d="{st}" fill="#FFF1B8" transform="translate(.5 .55)"/><path d="{st}" fill="#A8740F" stroke="#6E4A08" stroke-width=".5"/><circle r="1.9" fill="#FFE68A" stroke="#6E4A08" stroke-width=".5"/></g><ellipse cx="17" cy="13.5" rx="7" ry="3.2" fill="#fff" opacity=".32" transform="rotate(-28 17 13.5)"/></svg>'''
print(svg)
