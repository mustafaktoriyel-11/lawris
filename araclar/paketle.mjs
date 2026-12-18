// Lex Stack - paketleme: js/main.js ve bütün modülleri -> js/oyun.js, style.css -> stil.css (küçültülmüş, tek dosya).
// Kaynaklar (js/*.js, style.css) düzenlenir, SONRA bu betik çalıştırılır; oyun.js ve stil.css elle DÜZENLENMEZ.
//   node araclar/paketle.mjs            -> paketle
//   node araclar/paketle.mjs --surum 282 -> index.html ?v= ve sw.js CACHE sürümünü de değiştir
//   node araclar/paketle.mjs --kontrol  -> paket kaynakla aynı mı (değilse çıkış kodu 1)
// esbuild: 'npm i -g esbuild' ya da ESBUILD=/yol/node_modules/esbuild
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
const kok = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const f = (a) => path.join(kok, a);
// Kaynakların özeti paketin başına yazılır; --kontrol yalnız bunu karşılaştırır (esbuild gerekmez, APK derlemesi de çalıştırır)
const URETILEN = 'oyun.js';
const ozet = () => {
  const h = createHash('sha256');
  for (const a of [...fs.readdirSync(f('js')).filter((x) => x.endsWith('.js') && x !== URETILEN).sort().map((x) => 'js/' + x), 'style.css']) h.update(a + '\n').update(fs.readFileSync(f(a), 'utf8').replace(/\r\n/g, '\n'));
  return h.digest('hex').slice(0, 16);
};
const OZ = ozet();
// sw.js OZET: img/ audio/ fonts/ icons/ dosyalarının içerik özeti (değişmeyen dosya yeni sürümde yeniden inmez). Portreler (img/liberti) ayrı yoldan taşınır.
const varliklar = () => {
  const o = {}, gez = (d) => { for (const e of fs.readdirSync(f(d), { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const a = d + '/' + e.name; if (e.isDirectory()) { if (a !== 'img/liberti') gez(a); } else if (/\.(webp|png|jpg|svg|mp3|woff2)$/.test(a)) o[a] = createHash('sha256').update(fs.readFileSync(f(a))).digest('base64url').slice(0, 8); } };
  ['audio', 'fonts', 'icons', 'img'].forEach(gez); return o;
};
const swYaz = (t) => t.replace(/(\/\/ OZET-BAS[^\n]*\n)[^\n]*(\n\/\/ OZET-SON)/, (_, a, b) => a + 'const OZET = ' + JSON.stringify(varliklar()) + ';' + b);
const swMetin = () => fs.readFileSync(f('sw.js'), 'utf8');
if (process.argv.includes('--kontrol')) {
  const eski = ['js/oyun.js', 'stil.css'].filter((a) => !fs.existsSync(f(a)) || !fs.readFileSync(f(a), 'utf8').slice(0, 300).includes(OZ));
  if (swYaz(swMetin()) !== swMetin()) eski.push('sw.js (görsel/ses özeti)');
  if (eski.length) { console.error('Paket kaynağın gerisinde: ' + eski.join(', ') + ' -> node araclar/paketle.mjs'); process.exit(1); }
  console.log('Paket güncel'); process.exit(0);
}
const req = createRequire(import.meta.url);
let es = null;
for (const y of [process.env.ESBUILD, 'esbuild', '/opt/npm-tools/node_modules/esbuild'].filter(Boolean)) { try { es = req(y); break; } catch (_) { /* sıradaki */ } }
if (!es) { console.error('esbuild bulunamadı (npm i -g esbuild ya da ESBUILD=yol)'); process.exit(2); }
const hedef = ['chrome89', 'safari16.4', 'firefox108'];   // importmap'in eskiden istediği sürümler: destek daralmıyor
const uyari = '/* Üretilmiş dosya: kaynak js/*.js ve style.css, üreten araclar/paketle.mjs; özet ' + OZ + ' */';
// Dinamik import'lar (otobot, olcum) da aynı dosyaya girer: modül durumu tek kopya kalır. import.meta.url çalışsın diye çıktı js/ içinde.
const js = await es.build({ entryPoints: [f('js/main.js')], bundle: true, minify: true, format: 'esm', target: hedef, charset: 'utf8', legalComments: 'none', banner: { js: uyari }, write: false });
const css = await es.build({ entryPoints: [f('style.css')], bundle: true, external: ['*.webp', '*.png', '*.svg', '*.woff2', '*.jpg'], minify: true, target: hedef, charset: 'utf8', legalComments: 'none', write: false });
const cikti = [['js/oyun.js', js.outputFiles[0].text], ['stil.css', uyari + css.outputFiles[0].text]];

for (const [a, t] of cikti) { fs.writeFileSync(f(a), t); console.log(a, Math.round(Buffer.byteLength(t) / 1024) + ' KB'); }
fs.writeFileSync(f('sw.js'), swYaz(swMetin()));
const i = process.argv.indexOf('--surum');
if (i > 0) {
  const v = process.argv[i + 1]; if (!/^\d+$/.test(v || '')) { console.error('--surum sayı ister'); process.exit(2); }
  fs.writeFileSync(f('index.html'), fs.readFileSync(f('index.html'), 'utf8').replace(/\?v=\d+/g, '?v=' + v));
  fs.writeFileSync(f('sw.js'), fs.readFileSync(f('sw.js'), 'utf8').replace(/lexstack-v\d+/, 'lexstack-v' + v));
  console.log('sürüm v' + v);
}
