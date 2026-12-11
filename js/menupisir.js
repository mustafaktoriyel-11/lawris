// Lex Stack - menü görselini "pişir" (v82): günün saati renklendirmesi (CSS filter + soft-light/multiply katmanları) ve kenar maskesi
// bir kez tuvale uygulanır; menü artık her karede tam ekran filtre/karışım hesaplamaz. Tablet kaydında menü ~20-24 fps'te kalıyordu.
// Görünüm style.css'teki değerlerle birebir (SAAT tablosu oradan kopya; değiştirirsen ikisini birlikte değiştir).
// ctx.filter yoksa (eski Safari) hiçbir şey yapmaz, CSS yolu sürer. Saat/tema değişince yeniden pişirir.
const root = document.documentElement;
const img = document.querySelector('#menu .mm-img:not(.mm-nimg)');
const far = document.querySelector('#menu .mm-far:not(.mm-nfar)');
const destek = (() => { try { const c = document.createElement('canvas').getContext('2d'); return c && 'filter' in c; } catch (_) { return false; } })();

// style.css "Günün saati" ile aynı değerler: [img filtresi, soft-light rengi, multiply rengi, far filtresi]
const SAAT = {
  sabah: ['brightness(1.1) saturate(.88) hue-rotate(-4deg)', 'rgba(150,205,255,.5)', 'rgba(238,246,255,1)', 'brightness(.9) saturate(.9) hue-rotate(-4deg)'],
  gun: ['brightness(1.14) saturate(.9) hue-rotate(-8deg)', 'rgba(110,190,255,.6)', 'rgba(255,250,240,1)', 'brightness(.95) saturate(.92) hue-rotate(-8deg)'],
  aksam: ['none', null, null, 'brightness(.82) saturate(1.05)'],
  gece: ['brightness(1) saturate(.8) hue-rotate(2deg)', null, null, 'brightness(.66) saturate(.7) hue-rotate(8deg)'],   // gece: elle boyanmış gece görseli; CSS'te .mm-img gece filtresi ona da uygulanıyor (özgüllük)
};
const yukle = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
const saatAl = () => (['sabah', 'gun', 'aksam', 'gece'].find((k) => root.classList.contains('saat-' + k)) || 'aksam');

let anahtar = '', cv = null, cvFar = null, sira = 0;
async function pisir() {
  if (!destek || !img) return;
  const saat = saatAl(), kis = root.classList.contains('kis'), k = saat + (kis ? '-kis' : '');
  if (k === anahtar) return;
  const no = ++sira;
  const ad = 'img/menu-tapinak' + (kis ? '-kis' : '') + (saat === 'gece' ? '-gece' : '');
  let a, b;
  try { [a, b] = await Promise.all([yukle(ad + '.webp'), yukle(ad + '-uzak.webp')]); } catch (_) { return; }
  if (no !== sira) return;
  const [fi, soft, mult, ff] = SAAT[saat];
  // ana görsel: filtre + iki renk katmanı (yalnız görselin olduğu yere: source-atop) + kenar maskesi (yanlarda %5 saydamlaşma)
  // CSS'te filtre .mm-img'in tamamına (renk katmanları dahil) uygulanır: önce katmanlar, sonra filtre
  const t = document.createElement('canvas'); t.width = a.naturalWidth; t.height = a.naturalHeight;
  const tx = t.getContext('2d'); tx.drawImage(a, 0, 0);
  if (soft) { tx.globalCompositeOperation = 'soft-light'; tx.fillStyle = soft; tx.fillRect(0, 0, t.width, t.height); }
  if (mult) { tx.globalCompositeOperation = 'multiply'; tx.fillStyle = mult; tx.fillRect(0, 0, t.width, t.height); }
  const c = document.createElement('canvas'); c.width = t.width; c.height = t.height; c.className = 'mm-pis';
  const x = c.getContext('2d');
  x.filter = fi; x.drawImage(t, 0, 0); x.filter = 'none';
  x.globalCompositeOperation = 'destination-in';
  const g = x.createLinearGradient(0, 0, c.width, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.05, '#000'); g.addColorStop(0.95, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
  // yan bulanık zemin (küçük görsel; filtre pişmiş)
  const d = document.createElement('canvas'); d.width = b.naturalWidth; d.height = b.naturalHeight; d.className = 'mm-pis';
  const y = d.getContext('2d'); y.filter = ff; y.drawImage(b, 0, 0);
  if (no !== sira) return;
  if (cv) cv.remove(); if (cvFar) cvFar.remove();
  cv = c; cvFar = d;
  img.appendChild(c); if (far) far.appendChild(d);
  anahtar = k;
  root.classList.add('pis');
}
// Saat/tema sınıfı değişince yeniden pişir (menucanli dakikada bir __lsSaat() çağırır)
let tm = 0;
new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(pisir, 60); }).observe(root, { attributes: true, attributeFilter: ['class'] });
// İlk pişirme açılış animasyonunu takıltmasın: açılış bitince ya da boş anda
if (root.classList.contains('acilis')) addEventListener('lex-acilis', () => setTimeout(pisir, 50), { once: true });
else pisir();
window.__menuPisir = { pisir, get anahtar() { return anahtar; } };
