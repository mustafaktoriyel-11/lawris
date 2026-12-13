// Lex Stack maskotu: aslan. v192: kedinin (stajyer) görevleri de aslanda; 'kedi' adlı işlevler ve sınıflar konum/rol adı olarak kaldı.
// Taberna'da seçilen adsessor (00-android.js __lsAslan) #mf-aslan sembolünün içeriğini değiştirir; her yer aynı sembolü kullanır.
import { t } from './i18n.js';
const $ = (id) => document.getElementById(id);
if (window.__lsAslan) window.__lsAslan();
const reduce = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let overIdx = -1;

const queue = [];
let busy = false, timer = 0, cur = null;

function build(who, text, cls, head) {
  const el = document.createElement('div');
  el.className = 'pop ' + cls;
  // v96: balon yerine menüdeki aslanın tomarı gibi parşömen (iki bronz makara); açılır, süre sonunda sarılır (CSS .tomar)
  el.innerHTML = '<div class="mascot-badge"><svg viewBox="0 0 120 120"><use href="#mf-aslan"/></svg></div>'
    + '<div class="bubble tomar"><span class="tm-k"></span><i class="tm-r tm-r1" aria-hidden="true"><b></b></i><i class="tm-r tm-r2" aria-hidden="true"><b></b></i></div>';
  const bb = el.querySelector('.bubble'), kg = bb.querySelector('.tm-k');
  if (head) {   // tam ad (kalın) + kısa bilgi
    const b = document.createElement('b'); b.textContent = head; b.style.cssText = 'display:block;margin-bottom:2px';
    kg.appendChild(b); kg.appendChild(document.createTextNode(text));
    bb.style.fontSize = '.78em'; bb.style.maxWidth = '236px'; bb.style.lineHeight = '1.25';
  } else kg.textContent = text;
  return el;
}

function enqueue(item) {
  if (window.__lsOlay) window.__lsOlay('maskot');   // v149: Deneme raporunda uzun kare nedeni
  // Birikme olursa eski çoklu-satır pop-in'lerini at; altın/seviye olaylarını koru.
  if (item.kind === 'hukum') {
    for (let i = queue.length - 1; i >= 0; i--) if (queue[i].kind === 'hukum') queue.splice(i, 1);
    if (queue.length >= 2) return;
  }
  queue.push(item);
  if (queue.length > 4) {
    const i = queue.findIndex((q) => q.kind === 'hukum');
    queue.splice(i >= 0 ? i : 0, 1);
  }
  if (!busy) next();
}

function next() {
  const item = queue.shift();
  const layer = $('mascotLayer');
  if (!item || !layer) { busy = false; return; }
  busy = true;
  const el = build(item.who, item.text, item.cls, item.head);
  el.style.setProperty('--dur', item.ms + 'ms');
  if (item.head) el.style.setProperty('--ms', '92px');   // yeni mekân balonu: rozet küçük, metin geniş
  if (reduce()) el.classList.add('rm');
  layer.appendChild(el);
  cur = el;
  timer = setTimeout(() => { el.remove(); cur = null; next(); }, item.ms);
}

export function aslanHukum(n) {
  const text = t('lion.' + Math.min(Math.max(n, 2), 4));
  enqueue({ kind: 'hukum', who: 'aslan', text, cls: 'aslan-side', ms: 1500 });
}
export function aslanSeviye(head, body) {
  enqueue({ kind: 'seviye', who: 'aslan', text: body, head, cls: 'aslan-big', ms: 3800 });
}
export function aslanSoyle(text, ms = 3000) {
  enqueue({ kind: 'seviye', who: 'aslan', text, cls: 'aslan-side', ms });
}
export function kediSoyle(text, ms = 4200) {
  enqueue({ kind: 'kedi', who: 'kedi', text, cls: 'kedi-corner', ms: Math.min(ms, 5000) });
}
export function kediMenu() {
  const b = $('menuBubble');
  if (b) b.textContent = t('menu.bubble');
}
// keep: dil değişiminde aynı teselli cümlesini çevirir
export function kediOver(keep) {
  const b = $('overBubble');
  if (!keep || overIdx < 0) overIdx = Math.floor(Math.random() * 4);
  if (b) b.textContent = t('over.consol.' + overIdx);
}
export function maskotReset() {
  queue.length = 0; clearTimeout(timer); busy = false;
  if (cur) { cur.remove(); cur = null; }
}
