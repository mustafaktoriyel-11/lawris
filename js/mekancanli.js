// Lex Stack - rehberde büyütülen mekân görsellerini canlandırma. Yeni çizim eklenmez: görselin kendi boyası (su, yansıma, fıskiye) ekran kartında
// küçük kaydırmalarla oynatılır (WebGL, tek dörtgen). Yalnız görsel açıkken çalışır; 30 kare; WebGL yoksa ya da hareket azaltma açıksa görsel sabit kalır.
// Koordinatlar 1080×1920 kaynak görsel pikselidir.
const AZ = !!window.__lsAzBellek;
const azHareket = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// maske tuvali: R = su (yansıma dalgalanır), G = akan su (fıskiye, dökülen ipler)
function maskePalatium(x, y0, M) {
  const yol = (p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b - y0) : x.moveTo(a, b - y0))); x.closePath(); x.fill(); };
  x.globalCompositeOperation = 'lighter';
  x.filter = `blur(${5 * M}px)`; x.fillStyle = '#f00'; yol([[330, 1110], [752, 1110], [1066, 1478], [1094, 1512], [1094, 1500], [-14, 1500], [-14, 1512], [8, 1482]]);
  x.globalCompositeOperation = 'source-over';   // çanak, ayak ve dökülen ipler yerinde kalsın
  x.filter = `blur(${3 * M}px)`; x.fillStyle = '#000';
  x.beginPath(); x.ellipse(540, 1146 - y0, 68, 20, 0, 0, 7); x.fill(); yol([[478, 1146], [604, 1146], [574, 1180], [564, 1216], [572, 1246], [508, 1246], [518, 1216], [506, 1180]]);
  x.globalCompositeOperation = 'lighter'; x.fillStyle = '#0f0';
  x.filter = `blur(${4 * M}px)`; yol([[541, 956], [556, 985], [566, 1080], [570, 1136], [512, 1136], [518, 1080], [526, 985]]);   // fışkıran su
  x.beginPath(); x.ellipse(540, 1142 - y0, 48, 8, 0, 0, 7); x.fill();                                                       // çanağın içi
  yol([[482, 1150], [514, 1156], [514, 1250], [474, 1250]]); yol([[568, 1156], [600, 1150], [610, 1246], [570, 1250]]); yol([[532, 1158], [542, 1158], [540, 1250], [528, 1250]]);   // kenardan dökülen ipler
  x.filter = 'none';
}
const SAHNE = {
  '7-palatium': { y0: 940, y1: 1520, maske: maskePalatium, merkez: [540, 1240], ufuk: 1100, dip: 1508, tepe: [541, 962], canak: [540, 1142, 46, 8], taban: [540, 1240, 66, 12] },
};

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;varying vec2 v;uniform sampler2D g,m;uniform vec2 b;uniform float y0,t;uniform vec2 mer;uniform vec2 uf;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  vec2 q=v*b;vec4 k=texture2D(m,v);float su=k.r,ak=k.g;
  float d=clamp((q.y+y0-uf.x)/(uf.y-uf.x),0.,1.);            // 0 uzak, 1 yakın: dalga boyu ve genliği yakında büyür
  float u=log(1.+5.*d)*11.;                                   // perspektifte eşit aralıklı dalga sıraları
  float gx=mix(1.3,6.5,d),a=n(vec2(q.x*.011/(.35+d)+t*.10,u*1.5-t*.55)),c=n(vec2(q.x*.02/(.35+d)-t*.16,u*2.6+t*.4));
  vec2 s=vec2((sin(u*3.1-t*1.7+a*5.)*.6+(c-.5)*1.5)*gx,(a-.5)*gx*.55);
  vec2 r=vec2(q.x-mer.x,(q.y+y0-mer.y)/.30);float R=length(r);   // fıskiyeden yayılan halkalar (yatık elips)
  float w=sin(R*.115-t*3.1)*exp(-R*.0062)*smoothstep(48.,90.,R);
  s+=r/max(R,1.)*vec2(1.,.30)*w*4.6;
  vec3 o=texture2D(g,(q+s*su)/b).rgb;
  float L=dot(o,vec3(.3,.59,.11));
  o+=su*w*.055*vec3(1.,.95,.86);                              // halkanın ışık alan yüzü
  float p=n(vec2(q.x*.055/(.3+d),u*7.-t*.9))*n(vec2(q.x*.03+t*.35,u*4.));
  o+=su*smoothstep(.50,.72,p)*smoothstep(.42,.8,L)*.34*vec3(1.,.9,.74);   // yalnız zaten parlak yerlerde oynayan pırıltı
  float orta=1.-smoothstep(3.,8.,abs(q.x-541.)),yon=q.y+y0<1128.?mix(1.,-1.6,orta):1.;     // orta sütun yukarı, yanlar aşağı
  float f=n(vec2(q.x*.42,q.y*.075-t*yon*5.2))*.65+n(vec2(q.x*.9,q.y*.16-t*yon*9.))*.35;
  vec3 ao=texture2D(g,(q+vec2((n(vec2(q.y*.05-t*yon*4.,q.x*.2))-.5)*2.6,0.))/b).rgb;float aL=dot(ao,vec3(.3,.59,.11));
  ao*=mix(1.,.62+f*.82,smoothstep(.42,.72,aL));
  o=mix(o,ao,ak);float al=max(su,ak);gl_FragColor=vec4(o*al,al);}`;
const VD = 'attribute vec3 d;uniform vec2 b;uniform float y0,o;varying float a;void main(){a=d.z;gl_Position=vec4(d.x/b.x*2.-1.,1.-(d.y-y0)/b.y*2.,0.,1.);gl_PointSize=o;}';
const FD = 'precision mediump float;varying float a;void main(){float r=length(gl_PointCoord-.5);float k=smoothstep(.5,.12,r)*a;gl_FragColor=vec4(vec3(1.,.985,.95)*k,k);}';

export function createMekanCanli(kap, img) {
  let cv = null, gl = null, P = null, D = null, buf = null, dbuf = null, S = null, raf = 0, t0 = 0, son = 0, dam = [], veri = null, sira = 0;
  const prog = (a, b, ad) => { const p = gl.createProgram(); for (const [t, k] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const h = gl.createShader(t); gl.shaderSource(h, k); gl.compileShader(h); gl.attachShader(p, h); } gl.bindAttribLocation(p, 0, ad); gl.linkProgram(p); return p; };
  const doku = (n, k) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + n); gl.bindTexture(gl.TEXTURE_2D, x); for (const [a, b] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, b); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k); };
  // görsel object-fit: cover, 50% 40% ile aynı yerleşim (style.css #rhGor img)
  const yerles = () => {
    const W = kap.clientWidth, H = kap.clientHeight, o = Math.max(W / 1080, H / 1920), x = (W - 1080 * o) * 0.5, y = (H - 1920 * o) * 0.4;
    cv.style.left = x + 'px'; cv.style.top = y + S.y0 * o + 'px'; cv.style.width = 1080 * o + 'px'; cv.style.height = (S.y1 - S.y0) * o + 'px';
    const z = Math.min(1, o * Math.min(devicePixelRatio || 1, AZ ? 1.25 : 2)); cv.width = Math.round(1080 * z); cv.height = Math.round((S.y1 - S.y0) * z); cv._z = z;
  };
  // damlalar: tepeden çanağa yay çizenler + çanaktan havuza düşerken sıçrayanlar
  const damla = (d, ilk) => {
    const r = Math.random;
    if (d.tur) { const s = r() < 0.5 ? -1 : 1; d.x = S.taban[0] + s * (34 + r() * 32); d.y = S.taban[1] + (r() - 0.5) * 12; d.vx = (r() - 0.5) * 34; d.vy = -(30 + r() * 46); d.son = d.y + 3; d.g = 190; }
    else { const s = r() < 0.5 ? -1 : 1; d.x = S.tepe[0] + s * r() * 4; d.y = S.tepe[1] + r() * 8; d.vx = s * (6 + r() * 18); d.vy = -(8 + r() * 26); d.son = S.canak[1] + (r() - 0.5) * 8; d.g = 235; }
    d.bek = ilk ? r() * 1.6 : r() * 0.5; d.t = 0; return d;
  };
  function ciz(T, dt) {
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.disable(gl.BLEND); gl.useProgram(P); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1f(P.t, T); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    let n = 0;
    for (const d of dam) {
      if (d.bek > 0) { d.bek -= dt; continue; }
      d.t += dt; d.vy += d.g * dt; d.x += d.vx * dt; d.y += d.vy * dt;
      if (d.y > d.son && d.vy > 0) { damla(d); continue; }
      veri[n++] = d.x; veri[n++] = d.y; veri[n++] = Math.min(1, d.t * 8) * (d.tur ? 0.6 : 0.75);
    }
    if (n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(D); gl.bindBuffer(gl.ARRAY_BUFFER, dbuf); gl.bufferData(gl.ARRAY_BUFFER, veri.subarray(0, n), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.uniform1f(D.o, Math.max(2, 4.2 * cv._z)); gl.drawArrays(gl.POINTS, 0, n / 3); }
  }
  const dongu = (now) => { raf = requestAnimationFrame(dongu); if (document.hidden || now - son < 31) return; const dt = Math.min(0.1, (now - son) / 1000); son = now; ciz((now - t0) / 1000, dt); };
  function kapat() {
    sira++; cancelAnimationFrame(raf); raf = 0;
    if (gl) { const e = gl.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }   // ekran kartı belleği hemen geri verilsin
    if (cv) cv.remove(); cv = gl = P = D = null; dam = [];
  }
  async function ac(ad) {
    kapat(); S = SAHNE[ad]; if (!S || azHareket()) return false;
    // hazırlık küçük adımlara bölünür, her adım arasında ekran bir kare çizer: görsel takılmadan açılır, su az sonra akmaya başlar
    const no = sira, ara = (ms) => new Promise((c) => setTimeout(() => requestAnimationFrame(() => setTimeout(c, 0)), ms || 0)), gecti = () => no !== sira;
    try { await img.decode(); } catch (_) { return false; } await ara(320); if (gecti()) return false;
    try {
      const w = 1080, h = S.y1 - S.y0;
      cv = document.createElement('canvas'); cv.className = 'rg-canli'; cv.setAttribute('aria-hidden', 'true');
      gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' }); if (!gl) throw new Error('webgl');
      const pc = gl.getExtension('KHR_parallel_shader_compile');
      P = prog(VS, FS, 'p'); D = prog(VD, FD, 'd'); await ara(); if (gecti()) return false;   // derleme arkada sürerken maske hazırlanır
      const M = 0.5, m = Object.assign(document.createElement('canvas'), { width: w * M, height: Math.round(h * M) }), mx = m.getContext('2d');   // maske yumuşak: yarım boy yeter
      mx.fillStyle = '#000'; mx.fillRect(0, 0, m.width, m.height); mx.scale(M, M); S.maske(mx, S.y0, M); await ara(); if (gecti()) return false;
      doku(1, m); await ara(); if (gecti()) return false;
      const bm = await createImageBitmap(img, 0, S.y0, w, h); if (gecti()) { bm.close(); return false; }
      doku(0, bm); bm.close(); await ara(); if (gecti()) return false;
      for (let i = 0; pc && i < 60 && !(gl.getProgramParameter(P, pc.COMPLETION_STATUS_KHR) && gl.getProgramParameter(D, pc.COMPLETION_STATUS_KHR)); i++) { await ara(30); if (gecti()) return false; }
      for (const p of [P, D]) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('shader');
      const U = (p, a) => gl.getUniformLocation(p, a);
      gl.useProgram(P); gl.uniform1i(U(P, 'g'), 0); gl.uniform1i(U(P, 'm'), 1); gl.uniform2f(U(P, 'b'), w, h); gl.uniform1f(U(P, 'y0'), S.y0); gl.uniform2f(U(P, 'mer'), ...S.merkez); gl.uniform2f(U(P, 'uf'), S.ufuk, S.dip); P.t = U(P, 't');
      gl.useProgram(D); gl.uniform2f(U(D, 'b'), w, h); gl.uniform1f(U(D, 'y0'), S.y0); D.o = U(D, 'o');
      buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); dbuf = gl.createBuffer();
      dam = Array.from({ length: AZ ? 26 : 40 }, (_, i) => damla({ tur: i % 5 < 2 }, true)); veri = new Float32Array(dam.length * 3);
      yerles(); img.after(cv); t0 = son = performance.now(); ciz(0, 0); raf = requestAnimationFrame(dongu); return true;
    } catch (_) { if (!gecti()) kapat(); return false; }
  }
  addEventListener('resize', () => { if (cv && gl) yerles(); });
  return { ac, kapat, get acik() { return !!gl; }, ciz: (T, dt) => ciz(T, dt), dur() { cancelAnimationFrame(raf); raf = 0; } };
}
