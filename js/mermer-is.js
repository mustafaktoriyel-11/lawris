// Lex Stack - mermer oyma işçisi (v199): kilitli taş görüntüsünün piksel hesabı ana iş parçacığının dışında (J8: 'ısıtma' 683 ms donma).
// Sürüm adresten gelir (js/mermer-is.js?v=N → ./mermer-oy.js?v=N), importmap işçide geçerli değil.
let oy = null;
const hazir = import('./mermer-oy.js' + self.location.search).then((m) => { oy = m.oy; });
self.onmessage = async (e) => {
  const d = e.data;
  try { await hazir; const a = new Uint8ClampedArray(d.buf); oy(a, d.w, d.h, d.s, d.type, d.seed, d.V); self.postMessage({ id: d.id, buf: d.buf }, [d.buf]); }
  catch (err) { self.postMessage({ id: d.id, hata: String(err) }); }
};
