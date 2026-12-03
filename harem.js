// Kuyumcu Defteri — Harem Altın fiyat aracısı (Vercel sunucusuz fonksiyonu, ücretsiz).
// Harem, fiyatları sitesinde socket.io canlı yayını ile gösteriyor (wss://hrmsocketonly.haremaltin.com).
// Bu fonksiyon birkaç saniyeliğine o yayına bağlanır, ilk fiyat paketinden HAS ALTIN ve USD/TRY'yi
// ayıklar ve bağlantıyı kapatır. Resmi bir API değildir; çalışmazsa uygulama yedek kaynağa geçer.
//
// /api/harem          → {alis, satis, usdAlis, usdSatis}
// /api/harem?tara=1   → Sorun giderme: yayından gelen ilk mesajları gösterir.
const WebSocket = require('ws');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

function sayi(v) {
  if (v == null) return null;
  let s = String(v).trim();
  if (s.indexOf(',') > -1) s = s.replace(/\./g, '').replace(',', '.');
  const n = parseFloat(s);
  return isNaN(n) ? null : n;
}
// Harem'in canli yayininda ayrica kendi fiyati bulunan sarrafiye urunleri.
// (ESKI/YENI basim var olanlarda YENI kullaniliyor; RESAT icin ayri kod yok.)
const URUN_KODLARI = {
  gramAltin: 'KULCEALTIN', // Harem'de "Gram Altın" — Has/ALTIN'dan ayrı, gerçek bir üründür (satışta ~20 TL daha yüksek)
  ayar22: 'AYAR22', gumus: 'GUMUSTRY',
  ceyrek: 'CEYREK_YENI', yarim: 'YARIM_YENI', tam: 'TEK_YENI', ata: 'ATA_YENI',
  ceyrek_eski: 'CEYREK_ESKI', yarim_eski: 'YARIM_ESKI', tam_eski: 'TEK_ESKI', ata_eski: 'ATA_ESKI'
};
function hasBul(p) {
  if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { return null; } }
  const d = (p && (p.data || p)) || {};
  const bul = (array, kodFn, kod) => Array.isArray(array) ? array.find(x => kodFn(x).toUpperCase() === kod) : array[kod];
  if (Array.isArray(d)) {
    const kod = x => String(x.code || x.kod || x.symbol || '');
    const h = d.find(x => /^ALTIN$/i.test(kod(x)));
    if (!h) return null;
    const urunler = {};
    for (const k in URUN_KODLARI) urunler[k] = bul(d, kod, URUN_KODLARI[k]) || null;
    return {
      has: h,
      usd: d.find(x => /^USDTRY$/i.test(kod(x))) || null,
      eur: d.find(x => /^EURTRY$/i.test(kod(x))) || null,
      urunler, tumVeri: d
    };
  }
  const h = d.ALTIN;
  if (!(h && (h.alis != null || h.satis != null))) return null;
  const urunler = {};
  for (const k in URUN_KODLARI) urunler[k] = d[URUN_KODLARI[k]] || null;
  return { has: h, usd: d.USDTRY || null, eur: d.EURTRY || null, urunler, tumVeri: d };
}
function dinle(eio, sureMs) {
  return new Promise((resolve) => {
    const log = [];
    let bitti = false;
    const url = `wss://hrmsocketonly.haremaltin.com/socket.io/?EIO=${eio}&transport=websocket`;
    let ws;
    const bitir = (sonuc, neden) => {
      if (bitti) return; bitti = true; clearTimeout(t);
      if (neden) log.push(neden);
      try { ws && ws.terminate(); } catch (e) {}
      resolve({ sonuc, log });
    };
    const t = setTimeout(() => bitir(null, 'ZAMAN AŞIMI (' + sureMs + ' ms)'), sureMs);
    try {
      ws = new WebSocket(url, { headers: { 'Origin': 'https://www.haremaltin.com', 'User-Agent': UA } });
    } catch (e) { return bitir(null, 'BAĞLANTI KURULAMADI: ' + e.message); }
    ws.on('message', (buf) => {
      const m = buf.toString();
      if (log.length < 6) log.push(m.slice(0, 400));
      if (m[0] === '0') { if (eio === 4) ws.send('40'); return; }   // açılış → namespace'e bağlan
      if (m === '2') { ws.send('3'); return; }                        // ping → pong
      if (m.startsWith('42')) {
        try {
          const arr = JSON.parse(m.slice(2).replace(/^\/[^,\[]*,/, ''));
          const bul = hasBul(arr[1]);
          if (bul) bitir(Object.assign(bul, { olay: arr[0] }));
        } catch (e) {}
      }
    });
    ws.on('unexpected-response', (req, res) => bitir(null, 'HTTP ' + res.statusCode));
    ws.on('error', (e) => bitir(null, 'HATA: ' + e.message));
    ws.on('close', (c) => bitir(null, 'KAPANDI: ' + c));
  });
}
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const denemeler = [];
  let bulundu = null;
  for (const eio of [4, 3]) {
    const r = await dinle(eio, 7000);
    denemeler.push({ EIO: eio, mesajlar: r.log });
    if (r.sonuc) { bulundu = r.sonuc; break; }
  }
  if (req.query && req.query.tara) {
    let tumSemboller = null;
    if (bulundu && bulundu.tumVeri) {
      const d = bulundu.tumVeri;
      if (Array.isArray(d)) {
        tumSemboller = d.map(x => ({ kod: x.code || x.kod || x.symbol || '?', alis: x.alis, satis: x.satis }));
      } else if (d && typeof d === 'object') {
        tumSemboller = Object.keys(d).map(k => ({ kod: k, alis: d[k] && d[k].alis, satis: d[k] && d[k].satis }));
      }
    }
    return res.status(200).json({ bulundu: !!bulundu, olay: bulundu && bulundu.olay, ornekHas: bulundu && bulundu.has, tumSemboller, denemeler });
  }
  if (!bulundu) return res.status(502).json({ hata: 'Harem canlı yayınından fiyat alınamadı', denemeler });
  res.setHeader('Cache-Control', 's-maxage=20, stale-while-revalidate=40');
  const urunler = {};
  for (const k in (bulundu.urunler || {})) {
    const u = bulundu.urunler[k];
    urunler[k] = u ? { alis: sayi(u.alis), satis: sayi(u.satis) } : null;
  }
  return res.status(200).json({
    alis: sayi(bulundu.has.alis),
    satis: sayi(bulundu.has.satis),
    usdAlis: bulundu.usd ? sayi(bulundu.usd.alis) : null,
    usdSatis: bulundu.usd ? sayi(bulundu.usd.satis) : null,
    eurAlis: bulundu.eur ? sayi(bulundu.eur.alis) : null,
    eurSatis: bulundu.eur ? sayi(bulundu.eur.satis) : null,
    urunler
  });
};
