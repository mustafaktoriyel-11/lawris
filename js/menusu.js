// Lex Stack - menü denizi (v302, Alexandria): pişmiş menü zemininin (menupisir.js .mm-tek) yalnız su şeridi ekran kartında küçük kaydırmalarla dalgalandırılır.
// Renk kaynağı pişmiş tuvalin kendisi: gündüz/gece kendiliğinden uyar. Maske (img/menu-alx-su.png): su beyaz; ada, kale ve heykeller siyah.
// Kendi döngüsü yok: menucanli.js her karesinde ciz() çağırır (menü gizliyken, pencere arkadayken o döngü zaten durur). WebGL yoksa hiçbir şey yapmaz.
const SU = { alexandria: { maske: 'img/menu-alx-su.png', y0: 1500, y1: 1708, ufuk: 1506, kiyi: 1704, ates: 719 },
  colosseum: { maske: 'img/menu-kol-bez.png', y0: 730, y1: 900, ufuk: 730, kiyi: 900, bez: true },
  babylon: { maske: 'img/menu-bbl-palm.png', y0: 1020, y1: 1330, ufuk: 1020, kiyi: 1330, fs: 'palm' },
  chichen: { maske: 'img/menu-chi-orman.png', y0: 1180, y1: 1500, ufuk: 1180, kiyi: 1500, fs: 'palm' },
  gugong: { maske: 'img/menu-gug-fener.png', y0: 1330, y1: 1430, ufuk: 1330, kiyi: 1430, fs: 'fener' } };   // v308: kırmızı fenerler
    // v307: ağaç tepeleri   // 1438x2576 görsel pikseli. v305 bez: Kolezyum'un gölgelik bezleri (maske R: kabarma ağırlığı, G: sınır, B: göz sırası)
const S = (() => { try { return SU[window.__lsVip] || null; } catch (_) { return null; } })();
const AZ = !!window.__lsAzBellek;
const azHareket = matchMedia('(prefers-reduced-motion: reduce)').matches;
const menu = document.getElementById('menu'), bg = document.querySelector('#menu .mm-bg');
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D g,m;uniform vec4 k;uniform vec4 s;uniform float t,f,gc;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(h(i),h(i+vec2(1,0)),q.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),q.x),q.y);}
void main(){
  vec2 q=vec2(k.x+v.x*k.z,k.y+v.y*k.w);                          // görsel pikseli (1438x2576)
  float a=texture2D(m,vec2(q.x/1438.,(q.y-s.x)/(s.y-s.x))).r;if(a<.01){gl_FragColor=vec4(0.);return;}
  float d=clamp((q.y-s.z)/(s.w-s.z),0.,1.),u=log(1.+6.*d)*10.;    // d: 0 ufuk, 1 rıhtım; u: perspektifte eşit aralıklı dalga sıraları
  float gx=mix(.8,6.6,d),b=n(vec2(q.x*.012/(.3+d)+t*.11,u*1.5-t*.50)),c=n(vec2(q.x*.023/(.3+d)-t*.17,u*2.6+t*.36));
  vec2 z=vec2((sin(u*3.+t*1.5+b*5.)*.62+(c-.5)*1.5)*gx,(b-.5)*gx*.55)*a;
  vec3 o=texture2D(g,clamp(v+z/k.zw,0.,1.)).rgb;
  float L=dot(o,vec3(.3,.59,.11)),w=n(vec2(q.x*.030/(.3+d)+t*.22,u*3.4-t*.75))-.5;
  o*=1.+w*mix(.05,.15,d);                                         // sırtı aydınlık, çukuru koyu dalgalar
  float y=exp(-pow((q.x-719.)/(34.+60.*d),2.))*smoothstep(.45,.6,d);   // gece ateşin yansıma yolu
  o+=gc*y*smoothstep(.18,.6,L)*(f-.45)*.42*vec3(1.,.74,.34);
  gl_FragColor=vec4(o*a,a);}`;
// v305 gölgelik: her göz iki direğe bağlı; esinti soldan sağa geçer, bezin üst kenarı kabarıp iner, yüzünden ışık-gölge kayar
const FSB = `precision highp float;varying vec2 v;uniform sampler2D g,m;uniform vec4 k;uniform vec4 s;uniform float t,f,gc;
void main(){
  vec2 q=vec2(k.x+v.x*k.z,k.y+v.y*k.w);vec3 a=texture2D(m,vec2(q.x/1438.,(q.y-s.x)/(s.y-s.x))).rgb;if(a.g<.01){gl_FragColor=vec4(0.);return;}
  float e=.55+.45*sin(t*.42-q.x*.0042)*sin(t*.27+1.3),p=t*(1.5+a.b*.5)+a.b*6.283-q.x*.010;
  float y=(sin(p)*.72+sin(p*1.9+1.7)*.28)*e,x=sin(p*.8+2.1)*e;
  vec3 o=texture2D(g,clamp(v+vec2(x*2.6,y*8.5)*a.r/k.zw,0.,1.)).rgb;
  float n=o.r-o.b,bz=smoothstep(-.02,.1,n+gc*.08);                 // yalnız bez (sıcak renk) gölgelenir, gök değil
  o*=1.+a.r*bz*(sin(p*1.15+(q.y-s.x)*.05)*.10+y*.06);
  gl_FragColor=vec4(o*a.g,a.g);}`;
// v306 Babylon palmiyeleri: yapraklar uçlara doğru artan genlikle salınır (maske R: ağırlık, G: sınır, B: ağacın evresi); gövde, duvar ve kule sabit
const FSP = `precision highp float;varying vec2 v;uniform sampler2D g,m;uniform vec4 k;uniform vec4 s;uniform float t,f,gc;
void main(){
  vec2 q=vec2(k.x+v.x*k.z,k.y+v.y*k.w);vec3 a=texture2D(m,vec2(q.x/1438.,(q.y-s.x)/(s.y-s.x))).rgb;if(a.g<.01){gl_FragColor=vec4(0.);return;}
  float e=.6+.4*sin(t*.31+q.x*.002),p=a.b*6.283;
  vec2 z=vec2(sin(t*.95+p)*4.2+sin(t*2.5+q.y*.07+p)*1.5,sin(t*1.3+q.x*.045+p)*2.6+sin(t*3.1+q.x*.09)*.8)*e*a.r;
  gl_FragColor=vec4(texture2D(g,clamp(v+z/k.zw,0.,1.)).rgb*a.g,a.g);}`;
// v308 Yasak Şehir fenerleri: asıldığı yerden sarkaç gibi sallanır. Maske R: fenerin biçimi, B: evresi. Yalnız fener kayar; açılan ince boşluk yandaki kafes deseninden dolar, arkası kımıldamaz
const FSF = `precision highp float;varying vec2 v;uniform sampler2D g,m;uniform vec4 k;uniform vec4 s;uniform float t,f,gc;
vec4 M(vec2 q){return texture2D(m,vec2(q.x/1438.,(q.y-s.x)/(s.y-s.x)));}
void main(){
  vec2 q=vec2(k.x+v.x*k.z,k.y+v.y*k.w);vec4 a=M(q);if(a.b<.005){gl_FragColor=vec4(0.);return;}
  float p=a.b*6.283,e=.5+.5*sin(t*.37-q.x*.003),x=(sin(t*1.35+p)*5.2+sin(t*2.2+p*2.)*1.1)*e*clamp((q.y-1347.)/46.,0.,1.);
  float l=M(q+vec2(x,0.)).r,u=max(l,a.r);if(u<.01){gl_FragColor=vec4(0.);return;}
  vec3 o=mix(texture2D(g,v).rgb,texture2D(g,v+vec2((x>0.?15.:-15.)/k.z,0.)).rgb,a.r);
  o=mix(o,texture2D(g,v+vec2(x/k.z,0.)).rgb,l);gl_FragColor=vec4(o*u,u);}`;
let cv = null, gl = null, U = null, mask = null, dk = null, sonAnahtar = '', pis = null, kirli = true;
function birak() { if (gl) { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); } if (cv) cv.remove(); cv = gl = U = dk = null; }
function kur() {
  cv = document.createElement('canvas'); cv.className = 'mm-su'; cv.setAttribute('aria-hidden', 'true');
  gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) throw new Error('webgl');
  const p = gl.createProgram(); for (const [t, c] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, S.fs === 'fener' ? FSF : S.fs === 'palm' ? FSP : S.bez ? FSB : FS]]) { const x = gl.createShader(t); gl.shaderSource(x, c); gl.compileShader(x); gl.attachShader(p, x); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader');
  gl.useProgram(p); U = {}; for (const a of ['g', 'm', 'k', 's', 't', 'f', 'gc']) U[a] = gl.getUniformLocation(p, a);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const doku = (n, im) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); if (im) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); };
  doku(0); doku(1, mask); gl.uniform1i(U.g, 0); gl.uniform1i(U.m, 1); gl.uniform4f(U.s, S.y0, S.y1, S.ufuk, S.kiyi);
}
// pişmiş zeminin su şeridini dokuya al ve tuvali tam üstüne yerleştir
function yenile() {
  kirli = false;
  const z = window.__menuPisir && window.__menuPisir.tuval; pis = z && z.width ? z : null; if (!pis) { birak(); return; }
  try {
    if (!gl) kur();
    const W = menu.clientWidth, H = menu.clientHeight, q = H / 2576, ix = (W - 1438 * q) / 2, o = pis.width / W;
    const sy = Math.floor(S.y0 * q * o), sh = Math.ceil(S.y1 * q * o) - sy, x = document.createElement('canvas'); x.width = pis.width; x.height = sh;
    x.getContext('2d').drawImage(pis, 0, sy, pis.width, sh, 0, 0, pis.width, sh);
    gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, x);
    const c = AZ ? Math.min(1, 1.25 / o) : 1; cv.width = Math.round(pis.width * c); cv.height = Math.round(sh * c);
    cv.style.cssText = `position:absolute;left:0;top:${sy / o}px;width:${W}px;height:${sh / o}px;pointer-events:none`;
    gl.viewport(0, 0, cv.width, cv.height); gl.uniform4f(U.k, -ix / q, sy / o / q, W / q, sh / o / q);
    if (cv.previousSibling !== pis || !cv.parentNode) pis.after(cv);
  } catch (_) { birak(); pis = null; }
}
function ciz(T, ates, gece) {
  if (!mask) return; if (kirli) yenile(); if (!gl || !pis) return;
  gl.uniform1f(U.t, T % 3600); gl.uniform1f(U.f, ates); gl.uniform1f(U.gc, gece); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
}
if (S && menu && bg && !azHareket) {
  const i = new Image(); i.onload = () => { mask = i; kirli = true; }; i.src = S.maske;
  addEventListener('lex-pis', () => { kirli = true; });
  if (AZ) new MutationObserver(() => { if (menu.hidden) { birak(); pis = null; } else kirli = true; }).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  window.__menuSu = { ciz, get acik() { return !!gl; } };
}
