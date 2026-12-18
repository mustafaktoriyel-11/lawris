// Lex Stack - "Nasıl oynanır" rehberi (4 kaydırmalı kart)
import { getSprite, sizeOf } from './pieces.js';
import { createDemo } from './demo.js';
import { t, onLang } from './i18n.js';
import { createMekanCanli } from './mekancanli.js';

const KEY = 'lexstack.rehber';
const $ = (id) => document.getElementById(id);

export function initRehber({ onStart }) {
  const root = $('rehber'), track = $('rehberTrack');
  const cards = [...track.querySelectorAll('.rh-card')];
  const dots = [...$('rehberDots').children];
  const ileri = $('rehberIleri'), geri = $('rehberGeri');
  let idx = 0, opener = null;

  const isOpen = () => !root.hidden;
  const demo = createDemo($('demoCv'), $('demoName'), $('demoText'));
  const demoSync = () => demo.setActive(isOpen() && idx === 2);
  $('rhGold').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { demo.goto(b.dataset.p); demoSync(); } });

  function drawSprites() {
    const d = Math.min(2, window.devicePixelRatio || 1);   // v279: en çok 2x
    track.querySelectorAll('canvas[data-t]').forEach((cv) => {
      const t = cv.dataset.t, g = cv.dataset.g === '1';
      const box = cv.getBoundingClientRect();
      const bw = cv.offsetWidth || box.width, bh = cv.offsetHeight || box.height;
      if (!bw || !bh) return;
      const sz = sizeOf(t, 0);
      const k = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      const cell = Math.min((g ? 13 : 12) * k, bw / sz.w, bh / sz.h);
      const s = Math.max(4, Math.round(cell * d));
      const sp = getSprite(t, 0, g, s);
      cv.width = Math.round(bw * d); cv.height = Math.round(bh * d);
      const c = cv.getContext('2d');
      c.imageSmoothingQuality = 'high';
      const w = sp.width * (cell * d / s), h = sp.height * (cell * d / s);
      c.drawImage(sp, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
    });
  }

  // altın parça düğmelerinin erişilebilir adı; dil değişince yenilenir
  function labels() {
    $('rhGold').querySelectorAll('[data-p]').forEach((b) => b.setAttribute('aria-label', b.dataset.n + ': ' + b.dataset.d));
  }
  labels();
  onLang(() => { labels(); sync(); demo.relabel(); });

  function show(i, smooth) {
    idx = Math.max(0, Math.min(cards.length - 1, i));
    track.scrollTo({ left: idx * track.clientWidth, behavior: smooth ? 'smooth' : 'auto' });
    sync();
  }
  function sync() {
    dots.forEach((d, k) => d.classList.toggle('on', k === idx));
    cards.forEach((c, k) => c.setAttribute('aria-hidden', String(k !== idx)));
    $('rehberBubble').textContent = t('rh.l' + idx);
    ileri.textContent = t(idx === cards.length - 1 ? 'rh.start' : 'rh.next');
    geri.style.visibility = idx === 0 ? 'hidden' : 'visible';
    demoSync();
  }

  let tm = 0;
  track.addEventListener('scroll', () => {
    clearTimeout(tm);
    tm = setTimeout(() => {
      const i = Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
      if (i !== idx) { idx = i; sync(); }
    }, 60);
  }, { passive: true });
  // kart içi kaydırmalar tahtaya ulaşmasın
  ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'touchmove'].forEach((ev) => root.addEventListener(ev, (e) => e.stopPropagation(), { passive: true }));

  function open(from) {
    opener = from || null;
    root.hidden = false;
    drawSprites();
    show(0, false);
    ileri.focus({ preventScroll: true });
  }
  function close(start) {
    if (root.hidden) return;
    root.hidden = true; demoSync();
    try { localStorage.setItem(KEY, '1'); } catch (_) { /* yoksay */ }
    if (start) { onStart(); return; }
    if (opener && !opener.closest('[hidden]')) opener.focus({ preventScroll: true });
    opener = null;
  }

  ileri.addEventListener('click', () => { if (idx === cards.length - 1) close(true); else show(idx + 1, true); });
  geri.addEventListener('click', () => show(idx - 1, true));
  $('rehberX').addEventListener('click', () => close(false));
  window.addEventListener('keydown', (e) => {
    if (!isOpen()) return;
    if (e.key === 'Escape') { e.preventDefault(); close(false); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(idx + 1, true); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(idx - 1, true); }
  });
  window.addEventListener('resize', () => { if (isOpen()) { drawSprites(); show(idx, false); demo.resize(); } });

  $('rehberBtn').addEventListener('click', (e) => open(e.currentTarget));

  // v204: mekân kartına dokununca görsel tam ekran açılır, adı ve açıklaması altta ince bir şeritte; 9. (gizli) mekân bulanık ve sırrı vermeden
  const GORSEL = ['1-forum', '2-bazilika', '3-rostra', '4-tabularium', '5-curia', '6-vesta', '7-palatium', '8-pantheon'];
  const gor = document.createElement('div');
  gor.id = 'rhGor'; gor.hidden = true; gor.setAttribute('role', 'dialog'); gor.setAttribute('aria-modal', 'true');
  gor.innerHTML = '<img alt=""><div class="rg-alt"><b></b><span></span></div><button type="button" class="rg-x">&times;</button>';
  document.body.appendChild(gor);
  const gImg = gor.querySelector('img'), gAd = gor.querySelector('b'), gMetin = gor.querySelector('span'), gX = gor.querySelector('.rg-x');
  let gOnce = null, gTm = 0;
  const canli = createMekanCanli(gor, gImg); window.__mekanCanli = canli;
  // tam ekran görsel açıkken arkadaki menü ve rehber çizilmez (yalnız görselin kendisi çalışır)
  const arka = (gizle) => { clearTimeout(gTm); const c = document.documentElement.classList; if (gizle) gTm = setTimeout(() => c.add('gor-acik'), 280); else c.remove('gor-acik'); };
  const gorKapat = () => { if (gor.hidden) return; gor.hidden = true; canli.kapat(); arka(false); gImg.removeAttribute('src'); if (gOnce) gOnce.focus({ preventScroll: true }); };
  const gorAc = (li) => {
    const lis = [...li.parentElement.children], i = lis.indexOf(li), gizli = li.classList.contains('rh-gizli');
    gImg.src = 'img/sahne/' + (gizli ? '11-concilium' : GORSEL[i]) + '.webp';
    gor.classList.toggle('gizli', gizli);
    gAd.textContent = gizli ? '?' : t('court.' + i + '.full');
    gMetin.textContent = gizli ? t('rh.c3.p2') : t('court.' + i + '.fact');
    gX.setAttribute('aria-label', t('aria.close'));
    gOnce = li; gor.hidden = false; arka(true); canli.ac(gizli ? '' : GORSEL[i]); gX.focus({ preventScroll: true });
  };
  const liler = [...root.querySelectorAll('.rh-courts li')];
  for (const li of liler) {
    li.tabIndex = 0; li.setAttribute('role', 'button');
    li.addEventListener('click', () => gorAc(li));
    li.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); gorAc(li); } });
  }
  gor.addEventListener('click', gorKapat);
  window.addEventListener('keydown', (e) => { if (!gor.hidden && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); gorKapat(); } }, true);
  new MutationObserver(() => { if (root.hidden) gorKapat(); }).observe(root, { attributes: true, attributeFilter: ['hidden'] });

  // v202 (kullanıcı kararı): ilk açılışta rehber kendiliğinden açılmaz; menüdeki düğmeden açılır
  return { open, close, isOpen };
}
