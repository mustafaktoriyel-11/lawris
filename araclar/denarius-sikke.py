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
svg = f'''<svg class="dn-ic" viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="dnG" cx="36%" cy="30%" r="78%"><stop offset="0" stop-color="#FBFCFC"/><stop offset=".45" stop-color="#CDD2D6"/><stop offset="1" stop-color="#7E858C"/></radialGradient></defs><path d="{edge}" fill="url(#dnG)" stroke="#4E545A" stroke-width="1.1"/><circle cx="24" cy="24" r="19.3" fill="none" stroke="#6F767D" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="0 2.53"/><path d="{stem}" fill="none" stroke="#6A7178" stroke-width=".7"/><g fill="#8A9198" stroke="#5A6067" stroke-width=".35">{''.join(leaves)}</g><g stroke-linecap="square" fill="none"><path d="M18.2 17.6l11.6 12.8M29.8 17.6L18.2 30.4" stroke="#F4F6F7" stroke-width="2.9" transform="translate(.55 .6)"/><path d="M18.2 17.6l11.6 12.8M29.8 17.6L18.2 30.4" stroke="#575D64" stroke-width="2.6"/></g><ellipse cx="17" cy="13.5" rx="7" ry="3.2" fill="#fff" opacity=".28" transform="rotate(-28 17 13.5)"/></svg>'''
print(svg)
