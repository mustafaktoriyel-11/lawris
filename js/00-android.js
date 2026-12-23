/* v110: düşük bellekli cihaz (navigator.deviceMemory <= 2 GB; ör. Galaxy J8). Menü tuvalleri oyunda bırakılır, ses bağlamı 24 kHz.
   Test: ?azbellek=1 zorla aç, ?azbellek=0 kapat (kalıcı değil). html.az-bellek sınıfı ve window.__lsAzBellek. */
(function(){
  try{var m=/[?&]azbellek=([01])(&|$)/.exec(location.search);window.__lsAzBellek=m?m[1]==='1':(navigator.deviceMemory>0&&navigator.deviceMemory<=2);
    if(window.__lsAzBellek)document.documentElement.classList.add('az-bellek');}catch(e){window.__lsAzBellek=false;}
})();
/* v117: grafik ayarı (Ayarlar > Grafik): 'oto' (varsayılan) / 'yuksek' / 'dusuk' → window.__lsGrafikDusuk (canlı okunur).
   Oto: düşük bellekli cihazda ya da oyun ilk oyunlarda sürekli takıldıysa (main.js, kayıt lexstack.grafikOto) Düşük.
   Bellek korumaları (24 kHz ses, oyunda menü tuvallerini bırakma) bu ayara bağlı DEĞİL: hep __lsAzBellek.
   Test: ?grafik=dusuk|yuksek (kalıcı değil). Değişince 'lex-grafik' olayı. */
(function(){
  var ls=null;try{ls=window.localStorage}catch(e){}
  var get=function(k){try{return ls?ls.getItem(k):null}catch(e){return null}};
  var q=null;try{var m=/[?&]grafik=(dusuk|yuksek|oto)(&|$)/.exec(location.search);if(m)q=m[1]}catch(e){}
  window.__lsGrafikHesap=function(){
    var sec=q||get('lexstack.grafik')||'oto';if(sec!=='yuksek'&&sec!=='dusuk')sec='oto';
    var oto=!!window.__lsAzBellek||get('lexstack.grafikOto')==='dusuk';
    window.__lsGrafikSecim=sec;window.__lsGrafikOtoDusuk=oto;
    window.__lsGrafikDusuk=sec==='dusuk'||(sec==='oto'&&oto);
    try{document.documentElement.classList.toggle('grafik-dusuk',window.__lsGrafikDusuk)}catch(e){}
  };
  window.__lsGrafikAyarla=function(sec,otoKayit){
    try{if(sec)ls.setItem('lexstack.grafik',sec);if(otoKayit)ls.setItem('lexstack.grafikOto',otoKayit)}catch(e){}
    q=null;var eski=window.__lsGrafikDusuk;window.__lsGrafikHesap();
    try{window.dispatchEvent(new CustomEvent('lex-grafik',{detail:{degisti:eski!==window.__lsGrafikDusuk}}))}catch(e){}
  };
  window.__lsGrafikHesap();
})();
/* Tek seferlik depolama göçü: eski 'lawris.*' anahtarlarını 'lexstack.*' adına taşır (modüllerden önce çalışır). */
(function(){
  try{
    var ls=window.localStorage,ks=[],i,k;
    for(i=0;i<ls.length;i++){k=ls.key(i);if(k&&k.indexOf('lawris.')===0)ks.push(k);}
    ks.forEach(function(o){
      var n='lexstack.'+o.slice(7);
      try{if(ls.getItem(n)===null){var v=ls.getItem(o);if(v!==null)ls.setItem(n,v);}ls.removeItem(o);}catch(e){}
    });
  }catch(e){}
})();
/* Android uygulaması (Capacitor) köprüsü. Web'de (tarayıcı/PWA) window.Capacitor yoktur: hiçbir şey yapmaz.
   - Sistem açılış ekranı, web sayfasının ilk karesi çizilince kapanır.
   - Donanım/hareket geri tuşu: açık kart varsa kapatır, oyundaysa duraklatır, duraklatmadaysa ana menüye döner;
     ana menüdeyken uygulamadan çıkar. (Oyunun kendi düğmelerine tıklayarak çalışır; main.js'e dokunmaz.) */
(function(){
  var CAP=window.Capacitor;if(!CAP)return;
  var P=CAP.Plugins||{},APP=P.App,SS=P.SplashScreen;
  try{document.documentElement.classList.add('ls-uygulama');}catch(e){}
  /* v325 Android otomatik yedeği: oyun kaydı localStorage'a ek olarak Capacitor Preferences'a (CapacitorStorage.xml) yazılır; Google yedeği yalnız o dosyayı
     alır (android-ayar/res/xml). Yazma: uygulama arka plana geçince ve satın almadan sonra (oyun sırasında iş yok).
     Geri okuma: yalnız kayıt hiç yokken (ilk açılış / yeniden kurulum); yedek varsa localStorage'a konur ve sayfa bir kez yenilenir.
     Listede OLMAYANLAR bilerek dışarıda: sahip kipi, deneme/test kayıtları, reklam izni, cihaza bağlı grafik ölçümü. */
  (function(){
    var PR=P.Preferences,AD='lexstack.yedek',DEN='lexstack.denarius',ls=null,hazir=false,son=null;
    var K=[DEN,'lexstack.liberti','lexstack.gunluk','lexstack.best','lexstack.skorlar','lexstack.ad','lexstack.tema','lexstack.adsessor','lexstack.rehber',
      'lexstack.istinafHediye','lexstack.dil','lexstack.music','lexstack.sfx','lexstack.vib','lexstack.grafik'];
    try{ls=window.localStorage;}catch(e){}
    if(!PR||!ls)return;
    function topla(){
      var o={},i,v,t=null;
      for(i=0;i<K.length;i++){v=ls.getItem(K[i]);if(v!==null)o[K[i]]=v;}
      v=ls.getItem('lexstack.testYedek');   /* test cüzdanı açık: gerçek kayıt yedeklenir */
      if(v!==null){try{t=JSON.parse(v);}catch(e){}
        if(!t)return null;
        if(t.den)o[DEN]=t.den;else delete o[DEN];
        if(t.lib)o['lexstack.liberti']=t.lib;else delete o['lexstack.liberti'];}
      return o[DEN]?JSON.stringify({v:1,k:o}):null;
    }
    window.__lsYedekYaz=function(){
      if(!hazir)return;   /* geri okuma bitmeden yazma: yeni kurulumun boş kaydı yedeğin üstüne geçmesin */
      try{var y=topla();if(!y||y===son)return;son=y;PR.set({key:AD,value:y}).catch(function(){son=null;});}catch(e){}
    };
    document.addEventListener('visibilitychange',function(){if(document.hidden)window.__lsYedekYaz();});
    var kayitVar=true;try{kayitVar=ls.getItem(DEN)!==null;}catch(e){}
    if(kayitVar){hazir=true;return;}
    try{PR.get({key:AD}).then(function(r){
      var y=null,i,v;try{y=JSON.parse((r&&r.value)||'null');}catch(e){}
      if(y&&y.k&&typeof y.k[DEN]==='string'){
        for(i=0;i<K.length;i++){v=y.k[K[i]];if(typeof v==='string')try{ls.setItem(K[i],v);}catch(e){}}
        if(ls.getItem(DEN)===y.k[DEN]){location.reload();return;}
      }
      hazir=true;
    }).catch(function(){});}catch(e){}   /* okunamadı: bu oturumda yedeğe dokunulmaz */
  })();
  /* Açılış ekranı ilk karede kapanır (altında aynı bordo açılış zemini var); kapanması bitince window.__lsSplash çözülür,
     açılış animasyonu (js/acilis.js) ancak o zaman başlar ki A'nın düşüşü perdenin arkasında kalmasın. */
  window.__lsSplash=new Promise(function(res){
    if(!SS){res();return;}
    try{requestAnimationFrame(function(){requestAnimationFrame(function(){
      var p=null;try{p=SS.hide({fadeOutDuration:180});}catch(e){}
      if(p&&p.then)p.then(function(){setTimeout(res,140);},function(){res();});else setTimeout(res,330);
    });});}catch(e){res();}
    setTimeout(res,2500);
  });

  function acik(id){var e=document.getElementById(id);return !!e&&!e.hidden;}
  function tikla(id){var e=document.getElementById(id);if(e)e.click();}
  if(APP&&APP.addListener)try{
    APP.addListener('backButton',function(){
      if(acik('gizlilik'))tikla('gizlilikX');   // v319
      else if(acik('rehber'))tikla('rehberX');
      else if(acik('kursu'))tikla('kursuKapat');
      else if(acik('magaza'))tikla('magazaKapat');
      else if(acik('deneBar')&&!document.getElementById('deneVaz').hidden)tikla('deneVaz');
      else if(acik('mmSettings'))tikla('mmSetX');
      else if(acik('temyiz'))tikla('tmVazgec');
      else if(acik('pause'))tikla('pauseMenu');
      else if(acik('over'))tikla('overMenu');
      else if(acik('menu'))APP.exitApp();
      else tikla('pauseBtn');   // oyun sürüyor: duraklat
    });
  }catch(e){}
})();

/* Ana menü teması (v71): 'klasik' (ücretsiz, varsayılan) | 'yilbasi' (Yılbaşı 2027: karlı görsel + süsler, aureus ile alınır).
   Sahiplik lexstack.denarius .tema (eski 'kis' = 'yilbasi'), seçim lexstack.tema. Mağazadaki önizleme window.__lsDene ile geçici tema verir.
   <html class="kis yilbasi"> ilk boyamadan önce konur; CSS arka planı seçer. Test: ?mevsim=kis / ?mevsim=yaz.
   window.__lsMevsim() yeniden değerlendirir (menüye dönüş, tema değişimi), karlı mı döner. */
(function(){
  function tema(){
    try{var q=/[?&]mevsim=(kis|yaz)/.exec(location.search);if(q)return 'klasik';}catch(e){}
    if(window.__lsDene)return window.__lsDene;
    var t='klasik',sahip=false;
    try{t=localStorage.getItem('lexstack.tema')||'klasik';if(t==='kis'||t==='mevsim')t='yilbasi';
      var d=JSON.parse(localStorage.getItem('lexstack.denarius')||'null');
      sahip=!!(d&&Array.isArray(d.tema)&&(d.tema.indexOf(t)>=0||(t==='yilbasi'&&d.tema.indexOf('kis')>=0)));}catch(e){}
    if(t==='yilbasi')return 'klasik';   /* v253: kış (Yılbaşı) teması kaldırıldı */
    try{if(localStorage.getItem('lexstack.sahip')==='1')sahip=true;}catch(e){}   /* v321: temalar ücretli; sahip kipi (sahip.js) hepsini açar */
    return t!=='klasik'&&sahip?t:'klasik';
  }
  window.__lsTema=tema;
  window.__lsMevsim=function(){
    var t=tema(),k=t==='yilbasi',cl=document.documentElement.classList;
    try{cl.toggle('kis',k);cl.toggle('yilbasi',t==='yilbasi');}catch(e){}
    return k;
  };
  window.__lsMevsim();
})();
/* VIP tema (taslak, 12 Ara): arayüz + parça renkleri + çerçeve malzemesi. Satın alma/Hazine bağlantısı onaydan sonra.
   Deneme: Ayarlar > "Tema dene" anahtarı (yalnız Deneme modu açıkken geçerli; v131) ya da adres ?vip=constantinopolis (?vip=0 kapatır).
   <html class="vip vip-<id>">; pieces.js ve render.js window.__lsVip okur (sayfa yüklenirken; değişince sayfa yenilenir). */
/* v322 yayın ayarı: test araçları (test cüzdanı, Tema dene, ?vip=) yalnız test APK'sında (derleme index.html'e window.__lsTest=1 ekler)
   ya da sahip kipinde. Web ve Play sürümünde kapalı. <html class="test-izin"> */
window.__lsTestIzin=(function(){var t=!!window.__lsTest;try{if(localStorage.getItem('lexstack.sahip')==='1')t=true;}catch(e){}return t;})();
if(window.__lsTestIzin){try{document.documentElement.classList.add('test-izin');}catch(e){}}
window.__lsVipler=['constantinopolis','ephesus','atlantis','petra','segovia','stonehenge','alexandria','colosseum','babylon','chichen','gugong'];
(function(){
  /* v150 sıra: adres ?vip= (test) > Deneme modundaki "Tema dene" (vipTest: 'klasik' ya da tema adı) > Vestiarium'daki 15 sn önizleme (sessionStorage)
     > satın alınmış ve seçilmiş tema (lexstack.tema + sahiplik, __lsTema) */
  var V=window.__lsVipler,v='',test=null;
  try{var q=/[?&]vip=([a-z0-9]+)/.exec(location.search);
    var TI=window.__lsTestIzin,dn=localStorage.getItem('lexstack.deneme')==='1';
    var acik=TI&&(dn||localStorage.getItem('lexstack.sahip')==='1');   /* v321: ?vip= yalnız Deneme ya da sahip kipinde; v322: ayrıca test izni (test APK'sı ya da sahip) */
    if(q&&acik){test=V.indexOf(q[1])>=0?q[1]:'klasik';localStorage.setItem('lexstack.vipTest',test);}
    else if(TI&&dn){test=localStorage.getItem('lexstack.vipTest')||null;}
    if(test!==null)v=test==='klasik'?'':test;
    else{var d=null;try{d=JSON.parse(sessionStorage.getItem('lexstack.vipDene')||'null');}catch(e){d=null;}
      if(d&&V.indexOf(d.id)>=0&&Date.now()-d.t<120000)v=d.id;
      else{var tm=window.__lsTema?window.__lsTema():'';if(V.indexOf(tm)>=0)v=tm;}}
    if(V.indexOf(v)<0)v='';}catch(e){}
  window.__lsVip=v;
  if(v){try{document.documentElement.classList.add('vip','vip-'+v);}catch(e){}}
})();

/* Günün saati: ana menü resminin ışığı cihazın yerel saatine uyar (html.saat-sabah|gun|aksam|gece).
   06:00-10:00 sabah, 10:00-16:30 gün, 16:30-19:30 akşam (resmin kendi gün batımı), 19:30-06:00 gece; kışın (html.kis) 07-10 / 10-16 / 16-18 / 18-07. Test: ?saat=sabah|gun|aksam|gece.
   window.__lsSaat() yeniden değerlendirir, "sabah|gun|aksam|gece" döner. */
(function(){
  var L=['sabah','gun','aksam','gece'];
  function bul(){
    try{var q=/[?&]saat=(sabah|gun|aksam|gece)/.exec(location.search);if(q)return q[1];
      if(localStorage.getItem('lexstack.deneme')==='1'){var z=localStorage.getItem('lexstack.saatTest');if(z==='gun'||z==='gece')return z;}}catch(e){}   // v237: Deneme modundaki Gündüz/Gece düğmesi
    var d=new Date(),t=d.getHours()*60+d.getMinutes();
    var mo=d.getMonth(),w=mo===11||mo===0||mo===1;   // gün ışığı saatleri temaya değil gerçek mevsime bağlı
    if(w)return t>=420&&t<600?'sabah':t>=600&&t<960?'gun':t>=960&&t<1080?'aksam':'gece';   // kış: 07-10 sabah, 10-16 gün, 16-18 akşam, 18-07 gece
    return t>=360&&t<600?'sabah':t>=600&&t<990?'gun':t>=990&&t<1170?'aksam':'gece';
  }
  window.__lsSaat=function(){
    var k=bul(),cl=document.documentElement.classList;
    try{for(var i=0;i<L.length;i++)cl.toggle('saat-'+L[i],L[i]===k);}catch(e){}
    /* v279: gece görselleri yalnız gece CSS'te istenir; akşam saatinde arka planda önceden yüklenir ki akşam->gece geçişinde solma boşa düşmesin */
    if(k==='aksam'&&!window.__lsGeceOn){window.__lsGeceOn=1;setTimeout(function(){try{var cs=getComputedStyle(document.documentElement);
      ['--gece-img','--gece-uzak'].forEach(function(v){var m=/url\(["']?([^"')]+)/.exec(cs.getPropertyValue(v));if(m){var im=new Image();im.src=m[1];}});}catch(e){}},4000);}
    return k;
  };
  window.__lsSaat();
})();

/* v192 Adsessores: seçilen aslan görünümü. #mf-aslan sembolünün içeriği satın alınıp seçilmiş görünümle değiştirilir
   (menü, oyun içi ve sonuç kartı aynı sembolü <use> ile çizer; menucanli.js katmanları bundan sonra kopyalar).
   Özgün Sacerdos çizimi #mf-aslan-sacerdos olarak saklanır (Taberna kartı). Seçim değişince sayfa yenilenir. */
window.__lsAslan=function(){
  if(window.__lsAslan.ok)return;var s=document.getElementById('mf-aslan');if(!s)return;window.__lsAslan.ok=1;
  try{var k=s.cloneNode(true);k.id='mf-aslan-sacerdos';s.parentNode.appendChild(k);
    var sec=localStorage.getItem('lexstack.adsessor')||'',o=null;try{o=JSON.parse(localStorage.getItem('lexstack.denarius')||'null');}catch(e){o=null;}
    var sahip=o&&Array.isArray(o.yrd)&&o.yrd.indexOf(sec)>=0;
    if(sec==='liberator'){var L=null;try{L=JSON.parse(localStorage.getItem('lexstack.liberti')||'null');}catch(e){L=null;}sahip=!!(L&&L.i>=30);}   /* v193: satılmaz, Liberati 30/30 ile kazanılır */
    var T={iudex:'mf-aslan-cubbe',liberator:'mf-aslan-liberator'},y=sahip&&T[sec]&&document.getElementById(T[sec]);
    if(y){s.innerHTML=y.innerHTML;document.documentElement.classList.add('aslan-'+sec);}}catch(e){}
};
