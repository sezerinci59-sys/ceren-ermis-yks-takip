/**
 * Ceren Ermiş YKS Takip — Google Apps Script sunucusu
 *
 * Bu dosyanın tamamını script.google.com'daki projeye yapıştır.
 * PIN'ler burada YAZMAZ. Script Properties'te saklanır:
 *   OGRENCI_PIN, KOC_PIN
 * İlk kurulumda "kurulum" fonksiyonunu bir kez çalıştır.
 */

var OTURUM_GUN = 14; // giriş anahtarının geçerlilik süresi (gün)

// Her sekme ve sütunları. Sıra önemli: Sheets'teki başlık satırı buna göre kurulur.
var SEMA = {
  Konular: ['id', 'sinav', 'ders', 'konu', 'sira', 'ortalama_soru', 'durum', 'baslama_tarihi', 'bitis_tarihi', 'oncelik_puani', 'koc_agirlik_carpani', 'varsayilan_kapali', 'tekrar_asamasi', 'sonraki_tekrar', 'seviye', 'baslangic_basari'],
  Calismalar: ['id', 'tarih', 'konu_id', 'plan_id', 'tip', 'sure_dk', 'cozulen', 'dogru', 'yanlis', 'bos', 'not'],
  Yanlislar: ['id', 'tarih', 'konu_id', 'kaynak', 'kaynak_adi', 'sebep', 'dosyalar', 'not', 'koc_yorumu', 'cozuldu', 'tekrar_asamasi', 'sonraki_tekrar'],
  Denemeler: ['id', 'tarih', 'tur', 'yayin', 'dersler', 'toplam_net', 'sure_dk', 'yanlis_konular', 'not'],
  Plan: ['id', 'tarih', 'baslangic_saati', 'bitis_saati', 'konu_id', 'serbest_gorev', 'tip', 'hedef_soru', 'durum', 'yayinlandi', 'sira', 'yayin_tarihi'],
  Kaynaklar: ['id', 'konu_id', 'tip', 'dosya_id', 'url', 'baslik', 'ekleyen', 'tarih'],
  KocNotlari: ['id', 'tarih', 'hedef_tip', 'hedef', 'metin', 'okundu_tarihi'],
  Hedefler: ['id', 'sinav', 'ders', 'hedef_net', 'bolum_net'],
  DonemHedefleri: ['id', 'tarih', 'metin', 'tamam'],
  Cezalar: ['id', 'tarih', 'plan_id', 'dk', 'puan', 'aciklama'],
  Istekler: ['id', 'tarih', 'metin', 'durum', 'cevap'],
  Ayarlar: ['anahtar', 'deger']
};

// Öğrencinin yazabileceği sekmeler. Koç hepsine yazabilir.
var OGRENCI_YAZMA = ['Konular', 'Calismalar', 'Yanlislar', 'Denemeler', 'Plan', 'Kaynaklar', 'KocNotlari', 'Cezalar', 'Istekler', 'Ayarlar'];
// Öğrencinin Ayarlar'da yazabileceği anahtarlar (diğer ayarlar koçta)
var OGRENCI_AYAR = ['tanisma_tamam', 'ogrenci_profili', 'konu_surumu'];

var KLASORLER = ['yanlislar', 'kaynaklar', 'denemeler'];

/* ---------- Kurulum ---------- */

function kurulum() {
  var props = PropertiesService.getScriptProperties();
  var ss;
  var ssId = props.getProperty('SHEET_ID');
  if (ssId) {
    ss = SpreadsheetApp.openById(ssId);
  } else {
    ss = SpreadsheetApp.create('YKS-Takip Veri');
    props.setProperty('SHEET_ID', ss.getId());
  }
  Object.keys(SEMA).forEach(function (ad) {
    var sh = ss.getSheetByName(ad) || ss.insertSheet(ad);
    sh.getRange(1, 1, 1, SEMA[ad].length).setValues([SEMA[ad]]).setFontWeight('bold');
    sh.setFrozenRows(1);
    // Tüm hücreleri düz metin yap: tarih/sayı otomatik dönüşmesin.
    sh.getRange(1, 1, sh.getMaxRows(), SEMA[ad].length).setNumberFormat('@');
  });
  var ilk = ss.getSheetByName('Sayfa1') || ss.getSheetByName('Sheet1');
  if (ilk && ss.getSheets().length > 1) ss.deleteSheet(ilk);

  // Drive klasörleri
  var anaId = props.getProperty('KLASOR_ANA');
  var ana = anaId ? DriveApp.getFolderById(anaId) : DriveApp.createFolder('YKS-Takip');
  props.setProperty('KLASOR_ANA', ana.getId());
  DriveApp.getFileById(ss.getId()).moveTo(ana);
  KLASORLER.forEach(function (k) {
    var key = 'KLASOR_' + k.toUpperCase();
    if (!props.getProperty(key)) {
      var it = ana.getFoldersByName(k);
      var f = it.hasNext() ? it.next() : ana.createFolder(k);
      props.setProperty(key, f.getId());
    }
  });

  if (!props.getProperty('OGRENCI_PIN')) props.setProperty('OGRENCI_PIN', 'DEGISTIR-1');
  if (!props.getProperty('KOC_PIN')) props.setProperty('KOC_PIN', 'DEGISTIR-2');

  Logger.log('Kurulum tamam. Tablo: ' + ss.getUrl());
  Logger.log('Şimdi Proje Ayarları > Script Properties bölümünden OGRENCI_PIN ve KOC_PIN değerlerini değiştir.');
}

/* ---------- Giriş noktaları ---------- */

function doGet(e) {
  return cevap({ ok: true, ad: 'YKS-Takip', zaman: new Date().toISOString() });
}

function doPost(e) {
  try {
    var istek = JSON.parse(e.postData.contents);
    var islem = istek.islem;
    if (islem === 'giris') return cevap(giris(istek.pin));

    var rol = oturumRol(istek.anahtar);
    if (!rol) return cevap({ ok: false, hata: 'oturum' });

    switch (islem) {
      case 'hepsi': return cevap({ ok: true, rol: rol, veri: hepsiniOku() });
      case 'yaz': return cevap(yaz(rol, istek.degisiklikler || []));
      case 'yukle': return cevap(yukle(istek));
      case 'cikis': return cevap(cikis(istek.anahtar));
      default: return cevap({ ok: false, hata: 'bilinmeyen islem' });
    }
  } catch (err) {
    return cevap({ ok: false, hata: String(err && err.message || err) });
  }
}

function cevap(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------- Oturum ---------- */

function giris(pin) {
  var props = PropertiesService.getScriptProperties();
  // Kaba kuvvete karşı: 10 dakikada en fazla 10 YANLIŞ deneme (başarılı girişler sayılmaz)
  var cache = CacheService.getScriptCache();
  var deneme = Number(cache.get('deneme') || 0);
  if (deneme >= 10) return { ok: false, hata: 'cok_deneme' };

  var rol = null;
  if (pin && pin === props.getProperty('OGRENCI_PIN')) rol = 'ogrenci';
  else if (pin && pin === props.getProperty('KOC_PIN')) rol = 'koc';
  if (!rol) {
    cache.put('deneme', String(deneme + 1), 600);
    return { ok: false, hata: 'pin' };
  }

  var anahtar = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  var bitis = Date.now() + OTURUM_GUN * 86400000;
  props.setProperty('OTURUM_' + anahtar, JSON.stringify({ rol: rol, bitis: bitis }));
  return { ok: true, rol: rol, anahtar: anahtar, bitis: bitis };
}

function oturumRol(anahtar) {
  if (!anahtar) return null;
  var props = PropertiesService.getScriptProperties();
  var kayit = props.getProperty('OTURUM_' + anahtar);
  if (!kayit) return null;
  var o = JSON.parse(kayit);
  if (o.bitis < Date.now()) { props.deleteProperty('OTURUM_' + anahtar); return null; }
  return o.rol;
}

function cikis(anahtar) {
  PropertiesService.getScriptProperties().deleteProperty('OTURUM_' + anahtar);
  return { ok: true };
}

/** PIN değiştirince eski oturumları kapatmak için elle çalıştır. */
function tumOturumlariKapat() {
  var props = PropertiesService.getScriptProperties();
  Object.keys(props.getProperties()).forEach(function (k) {
    if (k.indexOf('OTURUM_') === 0) props.deleteProperty(k);
  });
}

/* ---------- Veri ---------- */

function tablo() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
}

function hepsiniOku() {
  var ss = tablo();
  var sonuc = {};
  Object.keys(SEMA).forEach(function (ad) {
    var sh = ss.getSheetByName(ad);
    var son = sh.getLastRow();
    if (son < 2) { sonuc[ad] = []; return; }
    var degerler = sh.getRange(2, 1, son - 1, SEMA[ad].length).getValues();
    sonuc[ad] = degerler.filter(function (r) { return r[0] !== ''; }).map(function (r) {
      var o = {};
      SEMA[ad].forEach(function (s, i) { o[s] = r[i]; });
      return o;
    });
  });
  return sonuc;
}

/**
 * degisiklikler: [{ tip: 'kaydet'|'sil', sekme, satir }]
 * 'kaydet' id'ye göre günceller, yoksa ekler. Ayarlar sekmesinde anahtar 'anahtar' sütunudur.
 */
function yaz(rol, degisiklikler) {
  var kilit = LockService.getScriptLock();
  kilit.waitLock(20000);
  try {
    var ss = tablo();
    var gruplar = {};
    degisiklikler.forEach(function (d) {
      if (!SEMA[d.sekme]) throw new Error('bilinmeyen sekme: ' + d.sekme);
      if (rol !== 'koc' && OGRENCI_YAZMA.indexOf(d.sekme) < 0) throw new Error('yetki yok: ' + d.sekme);
      if (rol !== 'koc' && d.sekme === 'Ayarlar' && OGRENCI_AYAR.indexOf(String(d.satir.anahtar)) < 0 && String(d.satir.anahtar).indexOf('oto_taslak_') !== 0) throw new Error('yetki yok: ayar');
      (gruplar[d.sekme] = gruplar[d.sekme] || []).push(d);
    });

    Object.keys(gruplar).forEach(function (ad) {
      var sutun = SEMA[ad];
      var sh = ss.getSheetByName(ad);
      var son = sh.getLastRow();
      var veri = son > 1 ? sh.getRange(2, 1, son - 1, sutun.length).getValues() : [];
      var indeks = {};
      veri.forEach(function (r, i) { indeks[String(r[0])] = i; });

      gruplar[ad].forEach(function (d) {
        var id = String(d.satir[sutun[0]]);
        if (d.tip === 'sil') {
          if (id in indeks) veri[indeks[id]] = null;
          return;
        }
        var eski = id in indeks ? veri[indeks[id]] : null;
        var yeni = sutun.map(function (s, i) {
          if (s in d.satir) return d.satir[s] === null || d.satir[s] === undefined ? '' : (typeof d.satir[s] === 'object' ? JSON.stringify(d.satir[s]) : d.satir[s]);
          return eski ? eski[i] : '';
        });
        if (eski) veri[indeks[id]] = yeni;
        else { indeks[id] = veri.length; veri.push(yeni); }
      });

      var temiz = veri.filter(function (r) { return r !== null; });
      if (son > 1) sh.getRange(2, 1, son - 1, sutun.length).clearContent();
      // Sekmenin satır sınırı (varsayılan 1000) aşılırsa setValues hata verir; önce satır ekle.
      if (temiz.length + 1 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), temiz.length + 1 - sh.getMaxRows());
      if (temiz.length) sh.getRange(2, 1, temiz.length, sutun.length).setNumberFormat('@').setValues(temiz);
    });
    return { ok: true };
  } finally {
    kilit.releaseLock();
  }
}

/* ---------- Dosya yükleme ---------- */

/** istek: { klasor: 'yanlislar'|'kaynaklar'|'denemeler', ad, mime, base64 } */
function yukle(istek) {
  if (KLASORLER.indexOf(istek.klasor) < 0) throw new Error('bilinmeyen klasor');
  var izinli = /^(image\/(jpeg|png|webp)|application\/pdf|video\/(mp4|webm|quicktime))$/;
  if (!izinli.test(istek.mime)) throw new Error('desteklenmeyen dosya tipi');
  var bayt = Utilities.base64Decode(istek.base64);
  if (bayt.length > 26 * 1024 * 1024) throw new Error('dosya cok buyuk');
  var klasor = DriveApp.getFolderById(PropertiesService.getScriptProperties().getProperty('KLASOR_' + istek.klasor.toUpperCase()));
  var dosya = klasor.createFile(Utilities.newBlob(bayt, istek.mime, istek.ad));
  // Küçük resim adresi çalışsın diye: bağlantıya sahip olan görüntüleyebilir.
  dosya.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return { ok: true, dosya_id: dosya.getId() };
}
