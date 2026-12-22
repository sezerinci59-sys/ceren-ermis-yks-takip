/**
 * Ceren Ermiş YKS Takip — Google Apps Script sunucusu
 *
 * Bu dosyanın tamamını script.google.com'daki projeye yapıştır.
 * PIN burada YAZMAZ. Koç PIN'i uygulamadan ilk açılışta bir kez belirlenir ve Script Properties'te (KOC_PIN) saklanır.
 * Öğrenci PIN ya da link kullanmaz: uygulama adresini açan cihaz öğrenci olarak girer (adresi bilen herkes açabilir).
 * Koç işlemleri PIN ister.
 * İlk kurulumda "kurulum" fonksiyonunu bir kez çalıştır.
 */

var OTURUM_GUN = 14; // koç oturumunun geçerlilik süresi (gün)
var OGRENCI_OTURUM_GUN = 365; // bağlanan öğrenci telefonu bir yıl boyunca açık kalır
var BAGLANTI_GUN = 7; // bağlantı linkinin geçerlilik süresi (gün), tek kullanımlık
var PIN_BELIRLEME_GUN = 7; // koç PIN'i kurulumdan sonra en fazla bu kadar gün içinde belirlenebilir

// SEMA ya da KLASORLER değişince artır: yeni sekme, sütun ve klasörler ilk istekte kendiliğinden eklenir.
var SEMA_SURUMU = 2;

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
  Istekler: ['id', 'tarih', 'metin', 'durum', 'cevap', 'dosyalar'],
  Girisler: ['id', 'cihaz_id', 'cihaz', 'baslangic', 'bitis', 'sure_dk'],
  Ayarlar: ['anahtar', 'deger']
};

// Öğrencinin yazabileceği sekmeler. Koç hepsine yazabilir.
var OGRENCI_YAZMA = ['Konular', 'Calismalar', 'Yanlislar', 'Denemeler', 'Plan', 'Kaynaklar', 'KocNotlari', 'Cezalar', 'Istekler', 'Girisler', 'Ayarlar'];
// Öğrencinin Ayarlar'da yazabileceği anahtarlar (diğer ayarlar koçta)
var OGRENCI_AYAR = ['tanisma_tamam', 'ogrenci_profili', 'konu_surumu'];

var KLASORLER = ['yanlislar', 'kaynaklar', 'denemeler', 'istekler'];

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

  props.setProperty('SEMA_SURUMU', String(SEMA_SURUMU));
  if (!props.getProperty('KURULUM_ZAMANI')) props.setProperty('KURULUM_ZAMANI', String(Date.now()));

  Logger.log('Kurulum tamam. Tablo: ' + ss.getUrl());
  Logger.log('Şimdi Dağıt > Yeni dağıtım > Web uygulaması. Koç PIN\'ini uygulamanın koç sayfasından belirle.');
}

/** Kod güncellenince tabloyu yeni sürüme getirir (kurulum'u elle çalıştırmaya gerek kalmaz). */
function semaHazirla() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('SEMA_SURUMU') === String(SEMA_SURUMU)) return;
  var kilit = LockService.getScriptLock();
  kilit.waitLock(30000);
  try {
    if (props.getProperty('SEMA_SURUMU') !== String(SEMA_SURUMU)) kurulum();
  } finally {
    kilit.releaseLock();
  }
}

/* ---------- Veri sürümü: cihazlar birbirinin değişikliğini bununla fark eder ---------- */

function surumOku() {
  var cache = CacheService.getScriptCache();
  var s = cache.get('surum');
  if (s === null) {
    s = PropertiesService.getScriptProperties().getProperty('SURUM') || '1';
    cache.put('surum', s, 21600);
  }
  return Number(s);
}

/** Sadece yaz() kilidi içindeyken çağrılır. */
function surumArtir() {
  var props = PropertiesService.getScriptProperties();
  var s = String(Number(props.getProperty('SURUM') || 1) + 1);
  props.setProperty('SURUM', s);
  CacheService.getScriptCache().put('surum', s, 21600);
  return Number(s);
}

/* ---------- Giriş noktaları ---------- */

function doGet(e) {
  return cevap({ ok: true, ad: 'YKS-Takip', zaman: new Date().toISOString() });
}

function doPost(e) {
  try {
    var istek = JSON.parse(e.postData.contents);
    var islem = istek.islem;
    // Oturum gerektirmeyen işlemler
    if (islem === 'giris') return cevap(giris(istek.pin));
    if (islem === 'durum') return cevap(sunucuDurumu());
    if (islem === 'kocPinBelirle') return cevap(kocPinBelirle(istek.pin));
    if (islem === 'ogrenciAc') return cevap(ogrenciAc());
    if (islem === 'baglan') return cevap(baglan(istek.baglanti));

    var rol = oturumRol(istek.anahtar);
    if (!rol) return cevap({ ok: false, hata: 'oturum' });
    if (islem === 'surum') return cevap({ ok: true, surum: surumOku() });
    semaHazirla();

    switch (islem) {
      case 'hepsi':
        var surum = surumOku(); // veriden önce okunur: arada yazılan bir şey kaçmasın
        return cevap({ ok: true, rol: rol, surum: surum, veri: hepsiniOku(rol) });
      case 'yaz': return cevap(yaz(rol, istek.degisiklikler || []));
      case 'yukle': return cevap(yukle(istek));
      case 'cikis': return cevap(cikis(istek.anahtar));
      case 'ogrenciBaglantisi': return cevap(rol === 'koc' ? ogrenciBaglantisi() : { ok: false, hata: 'yetki' });
      case 'ogrenciCihazlariniCikar': return cevap(rol === 'koc' ? oturumlariKapat('ogrenci') : { ok: false, hata: 'yetki' });
      case 'kocPinDegistir': return cevap(rol === 'koc' ? kocPinDegistir(istek.eski, istek.yeni) : { ok: false, hata: 'yetki' });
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

  var kocPin = props.getProperty('KOC_PIN');
  if (!kocPin) return { ok: false, hata: 'pin_yok' };
  if (!pin || pin !== kocPin) {
    cache.put('deneme', String(deneme + 1), 600);
    return { ok: false, hata: 'pin' };
  }
  return oturumAc('koc', OTURUM_GUN);
}

function oturumAc(rol, gun) {
  var anahtar = Utilities.getUuid() + Utilities.getUuid().replace(/-/g, '');
  var bitis = Date.now() + gun * 86400000;
  PropertiesService.getScriptProperties().setProperty('OTURUM_' + anahtar, JSON.stringify({ rol: rol, bitis: bitis }));
  return { ok: true, rol: rol, anahtar: anahtar, bitis: bitis };
}

/** Uygulama açılışta sorar: koç PIN'i belirlenmiş mi? */
function sunucuDurumu() {
  return { ok: true, kocPinVar: !!PropertiesService.getScriptProperties().getProperty('KOC_PIN') };
}

/** Koç PIN'i ilk kez belirlenir (sadece henüz yoksa ve kurulumdan sonraki PIN_BELIRLEME_GUN içinde). */
function kocPinBelirle(pin) {
  var kilit = LockService.getScriptLock();
  kilit.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    if (props.getProperty('KOC_PIN')) return { ok: false, hata: 'pin_var' };
    var kurulum = Number(props.getProperty('KURULUM_ZAMANI') || 0);
    if (!kurulum || Date.now() - kurulum > PIN_BELIRLEME_GUN * 86400000) return { ok: false, hata: 'sure_doldu' };
    if (!pin || String(pin).length < 6) return { ok: false, hata: 'pin_kisa' };
    props.setProperty('KOC_PIN', String(pin));
    return oturumAc('koc', OTURUM_GUN);
  } finally {
    kilit.releaseLock();
  }
}

function kocPinDegistir(eski, yeni) {
  var props = PropertiesService.getScriptProperties();
  var cache = CacheService.getScriptCache();
  var deneme = Number(cache.get('deneme') || 0);
  if (deneme >= 10) return { ok: false, hata: 'cok_deneme' };
  if (eski !== props.getProperty('KOC_PIN')) {
    cache.put('deneme', String(deneme + 1), 600); // yanlış denemeler girişle aynı kilide sayılır
    return { ok: false, hata: 'pin' };
  }
  if (!yeni || String(yeni).length < 6) return { ok: false, hata: 'pin_kisa' };
  props.setProperty('KOC_PIN', String(yeni));
  oturumlariKapat('koc'); // eski PIN'le açılmış koç oturumları kapanır
  return { ok: true };
}

/** Öğrenci adresi açınca girer. Tek ortak oturum kullanılır; her açılışta yeni kayıt birikmez. */
function ogrenciAc() {
  var kilit = LockService.getScriptLock();
  kilit.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    var ortak = props.getProperty('OGRENCI_ORTAK');
    if (ortak && oturumRol(ortak) === 'ogrenci') {
      return { ok: true, rol: 'ogrenci', anahtar: ortak, bitis: JSON.parse(props.getProperty('OTURUM_' + ortak)).bitis };
    }
    var o = oturumAc('ogrenci', OGRENCI_OTURUM_GUN);
    props.setProperty('OGRENCI_ORTAK', o.anahtar);
    return o;
  } finally {
    kilit.releaseLock();
  }
}

/** Koç, öğrencinin telefonu için tek kullanımlık bağlantı linki üretir. */
function ogrenciBaglantisi() {
  var kod = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
  var bitis = Date.now() + BAGLANTI_GUN * 86400000;
  PropertiesService.getScriptProperties().setProperty('BAGLANTI_' + kod, String(bitis));
  return { ok: true, baglanti: kod, bitis: bitis };
}

/** Öğrenci telefonu linki açınca: link geçerliyse silinir (tek kullanım) ve uzun ömürlü öğrenci oturumu açılır. */
function baglan(kod) {
  var kilit = LockService.getScriptLock();
  kilit.waitLock(10000);
  try {
    var props = PropertiesService.getScriptProperties();
    if (!kod) return { ok: false, hata: 'baglanti' };
    var bitis = Number(props.getProperty('BAGLANTI_' + kod) || 0);
    if (!bitis) return { ok: false, hata: 'baglanti' };
    props.deleteProperty('BAGLANTI_' + kod);
    if (bitis < Date.now()) return { ok: false, hata: 'baglanti_eski' };
    return oturumAc('ogrenci', OGRENCI_OTURUM_GUN);
  } finally {
    kilit.releaseLock();
  }
}

/** Belirli roldeki (ya da hepsindeki) oturumları kapatır. */
function oturumlariKapat(rol) {
  var props = PropertiesService.getScriptProperties();
  var tum = props.getProperties();
  Object.keys(tum).forEach(function (k) {
    if (k.indexOf('OTURUM_') !== 0) return;
    if (!rol) { props.deleteProperty(k); return; }
    try { if (JSON.parse(tum[k]).rol === rol) props.deleteProperty(k); } catch (e) { props.deleteProperty(k); }
  });
  return { ok: true };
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
  // Ortak öğrenci oturumu bir cihazın çıkışıyla kapanmasın
  if (anahtar === PropertiesService.getScriptProperties().getProperty('OGRENCI_ORTAK')) return { ok: true };
  PropertiesService.getScriptProperties().deleteProperty('OTURUM_' + anahtar);
  return { ok: true };
}

/** Bütün oturumları kapatmak için Apps Script'ten elle çalıştır (acil durum). */
function tumOturumlariKapat() {
  oturumlariKapat();
}

/** Koç PIN'ini unutursan Apps Script'ten elle çalıştır: PIN silinir, 7 gün içinde uygulamadan yeniden belirlenir. */
function kocPiniSifirla() {
  var props = PropertiesService.getScriptProperties();
  props.deleteProperty('KOC_PIN');
  props.setProperty('KURULUM_ZAMANI', String(Date.now()));
  oturumlariKapat('koc');
}

/* ---------- Veri ---------- */

function tablo() {
  return SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('SHEET_ID'));
}

function hepsiniOku(rol) {
  var ss = tablo();
  var sonuc = {};
  Object.keys(SEMA).forEach(function (ad) {
    var sh = ss.getSheetByName(ad);
    var son = sh.getLastRow();
    // Giriş kayıtlarını sadece koç görür; son 400 kayıt yeter
    if (son < 2 || (ad === 'Girisler' && rol !== 'koc')) { sonuc[ad] = []; return; }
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
    // Giriş süresi kaydı diğer cihazları boşuna tazeletmesin
    var sadeceGiris = Object.keys(gruplar).every(function (ad) { return ad === 'Girisler'; });
    return { ok: true, surum: sadeceGiris ? surumOku() : surumArtir() };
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
