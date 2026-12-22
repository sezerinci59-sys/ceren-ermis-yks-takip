// Uygulamanın veri deposu.
// - Ekran her zaman yerel kopyadan çizilir (IndexedDB önbelleği), sunucu arka planda tazelenir.
// - Her değişiklik anında ekrana yansır (iyimser güncelleme), sonra kuyruğa girer ve arka planda gönderilir.
// - İnternet yoksa kuyruk bekler; bağlantı gelince kendiliğinden gönderilir.

import { openDB } from 'idb'
import { useSyncExternalStore } from 'react'
import { toast } from 'sonner'
import { surumIstek, baglanIstek, denemeModu, cikisIstek, girisIstek, kocPinBelirleIstek, ogrenciAcIstek, hepsiIstek, SunucuHatasi, yazIstek, yukleIstek } from './api'
import { DENEME_KAYDI, tasimaDegisiklikleri } from './tasima'
import { anahtarAlan, satirDuzelt, veriDuzelt } from './sema'
import { BOS_VERI, type Degisiklik, type Ek, type Rol, type SatirTipi, type Sekme, type Veri } from './tipler'

/* ---------- Tipler ---------- */

export interface Oturum { rol: Rol; anahtar: string; bitis: number }

export interface Yukleme {
  ekId: string
  sekme: 'Yanlislar' | 'Kaynaklar' | 'Istekler'
  satirId: string
  klasor: 'yanlislar' | 'kaynaklar' | 'denemeler' | 'istekler'
  ad: string
  mime: string
  deneme: number
}

export type SenkronDurum = 'tamam' | 'bekliyor' | 'gonderiliyor' | 'hata'

export interface Durum {
  hazir: boolean
  oturum: Oturum | null
  veri: Veri
  kuyruk: Degisiklik[]
  yuklemeler: Yukleme[]
  senkron: SenkronDurum
  cevrimici: boolean
  sonTazeleme: number
  /** Sunucudaki veri sürümü; eski sunucu kodunda null (eşleme ve giriş kaydı o zaman kapalı) */
  surum: number | null
}

/* ---------- Durum ve dinleyiciler ---------- */

let durum: Durum = {
  hazir: false, oturum: null, veri: BOS_VERI, kuyruk: [], yuklemeler: [],
  senkron: 'tamam', cevrimici: typeof navigator === 'undefined' ? true : navigator.onLine, sonTazeleme: 0, surum: null,
}
const dinleyiciler = new Set<() => void>()

function ayarla(p: Partial<Durum>) {
  durum = { ...durum, ...p }
  dinleyiciler.forEach((f) => f())
  kaydetZamanla()
}

export const durumAl = () => durum
const abone = (f: () => void) => { dinleyiciler.add(f); return () => { dinleyiciler.delete(f) } }

/** Bütün durumu verir. Seçim ve hesaplamayı bileşende useMemo ile yap. */
export function useDurum(): Durum {
  return useSyncExternalStore(abone, durumAl, durumAl)
}
/** Sadece veriyi dinler: senkron durumu, kuyruk gibi değişimler ekranı yeniden çizdirmez */
const veriAl = () => durum.veri
export const useVeri = () => useSyncExternalStore(abone, veriAl, veriAl)

/* ---------- IndexedDB ---------- */

const dbP = typeof indexedDB === 'undefined' ? null : openDB('yks-takip', 1, {
  upgrade(db) {
    db.createObjectStore('kv')
    db.createObjectStore('dosyalar')
  },
})

let kayitZamanlayici: ReturnType<typeof setTimeout> | undefined
function kaydetZamanla() {
  if (!durum.hazir || !dbP) return
  clearTimeout(kayitZamanlayici)
  kayitZamanlayici = setTimeout(async () => {
    const db = await dbP
    const tx = db.transaction('kv', 'readwrite')
    await Promise.all([
      tx.store.put(durum.veri, 'veri'),
      tx.store.put(durum.kuyruk, 'kuyruk'),
      tx.store.put(durum.yuklemeler, 'yuklemeler'),
      tx.store.put(durum.oturum, 'oturum'),
      tx.done,
    ])
  }, 120)
}

/* ---------- Başlatma ---------- */

export async function baslat() {
  if (durum.hazir) return
  let veri = BOS_VERI, kuyruk: Degisiklik[] = [], yuklemeler: Yukleme[] = [], oturum: Oturum | null = null
  if (dbP) {
    const db = await dbP
    veri = (await db.get('kv', 'veri')) || BOS_VERI
    kuyruk = (await db.get('kv', 'kuyruk')) || []
    yuklemeler = (await db.get('kv', 'yuklemeler')) || []
    oturum = (await db.get('kv', 'oturum')) || null
  }
  if (oturum && oturum.bitis < Date.now()) oturum = null
  // Deneme modundan kalan oturum ve veriler gerçek sunucuya karışmasın
  if (!denemeModu && oturum?.anahtar.startsWith('demo-')) {
    oturum = null; veri = BOS_VERI; kuyruk = []; yuklemeler = []
  }
  durum = { ...durum, hazir: true, veri: { ...BOS_VERI, ...veri }, kuyruk, yuklemeler, oturum, senkron: kuyruk.length ? 'bekliyor' : 'tamam' }
  dinleyiciler.forEach((f) => f())

  window.addEventListener('online', () => { ayarla({ cevrimici: true }); gonder(); yuklemeleriIsle(); tazele() })
  window.addEventListener('offline', () => ayarla({ cevrimici: false }))
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') yokla() })
  for (const olay of ['pointerdown', 'keydown']) window.addEventListener(olay, () => { sonDokunma = Date.now() }, { passive: true })
  yokla()

  if (oturum) { tazele(); gonder(); yuklemeleriIsle() }
}

/* ---------- Cihazlar arası eşleme ---------- */

let sonDokunma = Date.now()
let yoklaZamanlayici: ReturnType<typeof setTimeout> | undefined

/**
 * Ekran açıkken birkaç saniyede bir "veri değişti mi" diye sorar; değiştiyse hepsini tazeler.
 * Üç dakika dokunulmazsa seyrekleşir. Tabloda elle yapılan değişiklikler için beş dakikada bir tam tazeleme.
 */
async function yokla() {
  clearTimeout(yoklaZamanlayici)
  if (document.visibilityState !== 'visible') return
  if (durum.oturum && navigator.onLine) {
    try {
      if (durum.surum === null || Date.now() - durum.sonTazeleme > 300_000) {
        if (Date.now() - durum.sonTazeleme > 60_000) await tazele()
      } else if (!durum.kuyruk.length && !gonderimdekiSayi) {
        const s = await surumIstek(durum.oturum.anahtar)
        if (s !== null && s !== durum.surum && !durum.kuyruk.length) await tazele()
      }
    } catch (e) { oturumHatasiMi(e) }
  }
  clearTimeout(yoklaZamanlayici)
  yoklaZamanlayici = setTimeout(yokla, Date.now() - sonDokunma > 180_000 ? 15_000 : 4_000)
}

/* ---------- Giriş / çıkış ---------- */

async function oturumKur(o: Oturum): Promise<Rol> {
  ayarla({ oturum: o })
  await tazele()
  gonder()
  return o.rol
}

/** Koç PIN'iyle giriş (deneme modunda öğrenci PIN'i de kabul edilir) */
export async function girisYap(pin: string): Promise<Rol> {
  return oturumKur(await girisIstek(pin))
}

/** Öğrenci: PIN ve link olmadan gir */
export async function ogrenciAc(): Promise<Rol> {
  return oturumKur(await ogrenciAcIstek())
}

/** Öğrenci telefonu: koçun gönderdiği linkteki kodla bağlan */
export async function baglan(kod: string): Promise<Rol> {
  return oturumKur(await baglanIstek(kod))
}

/** İlk kurulum: koç PIN'ini belirle ve giriş yap */
export async function kocPinBelirle(pin: string): Promise<Rol> {
  return oturumKur(await kocPinBelirleIstek(pin))
}

export async function cikisYap() {
  const anahtar = durum.oturum?.anahtar
  ayarla({ oturum: null })
  if (anahtar) cikisIstek(anahtar)
}

/* ---------- Sunucudan tazeleme ---------- */

let tazeleniyor: Promise<void> | null = null
/** Her başarılı gönderimde artar */
let gonderimNo = 0

/** Sunucudan taze veri gelince çalışacak kurallar (ör. gün sonu aktarma ve ceza). Döndürdükleri değişiklikler kaydedilir. */
const tazelemeKurallari: ((v: Veri) => Degisiklik[])[] = []
export function tazelemeKuraliEkle(f: (v: Veri) => Degisiklik[]) { tazelemeKurallari.push(f) }

export function tazele(): Promise<void> {
  if (!durum.oturum) return Promise.resolve()
  if (tazeleniyor) return tazeleniyor
  tazeleniyor = (async () => {
    try {
      let no: number, cevap: Awaited<ReturnType<typeof hepsiIstek>>
      do { // okuma sürerken bizim bir kaydımız gittiyse gelen veri eski olabilir: yeniden oku
        no = gonderimNo
        cevap = await hepsiIstek(durum.oturum!.anahtar)
      } while (no !== gonderimNo)
      let veri = veriDuzelt(cevap.veri)
      // Henüz sunucuya ulaşmamış değişiklikleri sunucu verisinin üzerine tekrar uygula
      for (const d of durum.kuyruk) veri = uygula(veri, d)
      ayarla({ veri, sonTazeleme: Date.now(), surum: cevap.surum })
      konulariTohumla()
      denemeVerisiniTasi()
      for (const kural of tazelemeKurallari) {
        const d = kural(durum.veri)
        if (d.length) coklu(d)
      }
    } catch (e) {
      oturumHatasiMi(e)
    } finally {
      tazeleniyor = null
    }
  })()
  return tazeleniyor
}

function oturumHatasiMi(e: unknown): boolean {
  if (e instanceof SunucuHatasi && e.kod === 'oturum') {
    ayarla({ oturum: null })
    toast('Oturum yenileniyor.')
    return true
  }
  return false
}

/** İlk açılışta konu listesini tabloya yazar. Kimlikler sabittir; iki cihaz aynı anda yazsa bile çift kayıt olmaz. */
/** Sunucu bağlanmadan önce bu cihazda girilenleri (tanışma cevapları vb.) bir kez sunucuya taşır. Yerel kopya yedek kalır. */
function denemeVerisiniTasi() {
  if (denemeModu || durum.oturum?.rol !== 'ogrenci' || !durum.veri.Konular.length) return
  const ham = localStorage.getItem(DENEME_KAYDI)
  if (!ham) return
  try {
    const d = tasimaDegisiklikleri(JSON.parse(ham), durum.veri)
    if (d.length) coklu(d)
    for (const x of d) {
      if (x.sekme !== 'Yanlislar') continue
      for (const e of (x.satir.dosyalar as Ek[]) || []) {
        if (e.drive_id || e.tip === 'link' || e.tip === 'youtube') continue
        yerelDosya(e.id).then((b) => { if (b) dosyaKuyrugaEkle(b, { ekId: e.id, sekme: 'Yanlislar', satirId: String(x.satir.id), klasor: 'yanlislar', ad: e.ad || 'dosya' }) })
      }
    }
    localStorage.setItem(DENEME_KAYDI + '-yedek', ham)
    localStorage.removeItem(DENEME_KAYDI)
    if (d.length) toast('Bu cihazda girdiklerin kaydedildi.')
  } catch { /* bozuk kayıt: dokunma, yerinde kalsın */ }
}

/** Konu listesi sürümü: konular.json değişince artır; cihazlardaki listeler kendiliğinden güncellenir */
export const KONU_SURUMU = 2

let tohumlaniyor = false
/**
 * Konu listesini tabloya yazar ya da günceller.
 * - Tablo boşsa: hepsini ekler.
 * - Sürüm eskiyse: eksik konuları ekler; var olanlarda sadece ad, sıra ve ortalama soruyu günceller
 *   (öğrencinin durumuna, tekrarlarına, tanışma cevabına dokunmaz).
 * Kimlikler konular.json'daki sabit 'id' alanından gelir; iki cihaz aynı anda yazsa da çift kayıt olmaz.
 */
async function konulariTohumla() {
  if (tohumlaniyor) return
  const surumSatiri = durum.veri.Ayarlar.find((r) => r.anahtar === 'konu_surumu')
  const mevcutSurum = surumSatiri ? Number(surumSatiri.deger) || 0 : 0
  if (durum.veri.Konular.length > 0 && mevcutSurum >= KONU_SURUMU) return
  tohumlaniyor = true
  try {
    // Konu listesi ana pakete girmesin diye ayrı yüklenir
    const konuListesi = (await import('../veri/konular.json')).default
    type HamKonu = { id: string; sinav: string; ders: string; konu: string; sira: number; ortalama_soru: number | null; varsayilan_kapali: boolean }
    const varOlan = new Set(durum.veri.Konular.map((k) => k.id))
    const degisiklikler: Degisiklik[] = (konuListesi as HamKonu[]).map((k) => ({
      tip: 'kaydet',
      sekme: 'Konular',
      satir: varOlan.has(k.id)
        ? { id: k.id, konu: k.konu, sira: k.sira, ortalama_soru: k.ortalama_soru }
        : {
            id: k.id, sinav: k.sinav, ders: k.ders, konu: k.konu, sira: k.sira,
            ortalama_soru: k.ortalama_soru, durum: 'baslanmadi', baslama_tarihi: '', bitis_tarihi: '',
            oncelik_puani: 0, koc_agirlik_carpani: 1, varsayilan_kapali: k.varsayilan_kapali,
            tekrar_asamasi: 0, sonraki_tekrar: '', seviye: -1, baslangic_basari: null,
          },
    }))
    degisiklikler.push({ tip: 'kaydet', sekme: 'Ayarlar', satir: { anahtar: 'konu_surumu', deger: String(KONU_SURUMU) } })
    coklu(degisiklikler)
  } finally {
    tohumlaniyor = false
  }
}

/* ---------- Değişiklikler (iyimser) ---------- */

function uygula(veri: Veri, d: Degisiklik): Veri {
  const k = anahtarAlan(d.sekme)
  const liste = veri[d.sekme] as unknown as Record<string, unknown>[]
  const i = liste.findIndex((r) => r[k] === d.satir[k])
  let yeni: Record<string, unknown>[]
  if (d.tip === 'sil') {
    if (i < 0) return veri
    yeni = liste.filter((_, j) => j !== i)
  } else if (i >= 0) {
    yeni = liste.slice()
    yeni[i] = { ...liste[i], ...d.satir }
  } else {
    yeni = [...liste, satirDuzelt(d.sekme, d.satir)]
  }
  return { ...veri, [d.sekme]: yeni }
}

let gonderimdekiSayi = 0

/** Birden çok değişikliği tek seferde uygular ve kuyruğa ekler. */
export function coklu(degisiklikler: Degisiklik[]) {
  let veri = durum.veri
  const kuyruk = durum.kuyruk.slice()
  for (const d of degisiklikler) {
    veri = uygula(veri, d)
    // Aynı satıra gönderilmemiş bir kaydetme bekliyorsa birleştir (kuyruk şişmesin)
    const k = anahtarAlan(d.sekme)
    let birlesti = false
    if (d.tip === 'kaydet') {
      for (let j = kuyruk.length - 1; j >= gonderimdekiSayi; j--) {
        const q = kuyruk[j]
        if (q.sekme === d.sekme && q.satir[k] === d.satir[k]) {
          if (q.tip === 'kaydet') { kuyruk[j] = { ...q, satir: { ...q.satir, ...d.satir } }; birlesti = true }
          break
        }
      }
    }
    if (!birlesti) kuyruk.push(d)
  }
  ayarla({ veri, kuyruk, senkron: durum.senkron === 'gonderiliyor' ? 'gonderiliyor' : 'bekliyor' })
  gonderZamanla()
}

/** Satır ekler ya da (id'ye göre) günceller. Güncellemede sadece değişen alanları ver. */
export function kaydet<S extends Sekme>(sekme: S, satir: Partial<SatirTipi<S>> & Record<string, unknown>) {
  coklu([{ tip: 'kaydet', sekme, satir }])
}

export function sil(sekme: Sekme, id: string) {
  coklu([{ tip: 'sil', sekme, satir: { [anahtarAlan(sekme)]: id } }])
}

/* ---------- Gönderim ---------- */

let gonderZamanlayici: ReturnType<typeof setTimeout> | undefined
let denemeSayisi = 0
let hataGosterildi = false

function gonderZamanla(ms = 400) {
  clearTimeout(gonderZamanlayici)
  gonderZamanlayici = setTimeout(gonder, ms)
}

export async function gonder() {
  if (gonderimdekiSayi > 0 || !durum.oturum || durum.kuyruk.length === 0) return
  if (!navigator.onLine) { ayarla({ senkron: 'bekliyor' }); return }
  const paket = durum.kuyruk.slice(0, 200)
  gonderimdekiSayi = paket.length
  ayarla({ senkron: 'gonderiliyor' })
  try {
    const surum = await yazIstek(durum.oturum.anahtar, paket)
    gonderimNo++
    // Araya başka cihaz girmediyse sürüm bir artar; girdiyse eski sürümde kalıp bir sonraki yoklamada tazelenir
    // (Giriş süresi kaydı sürümü artırmaz: o pakette dönen artış başka cihazındır, sahiplenilmez)
    const artirdi = paket.some((x) => x.sekme !== 'Girisler')
    if (artirdi && surum !== null && durum.surum !== null && surum === durum.surum + 1) durum = { ...durum, surum }
    gonderimdekiSayi = 0
    denemeSayisi = 0
    hataGosterildi = false
    const kalan = durum.kuyruk.slice(paket.length)
    ayarla({ kuyruk: kalan, senkron: kalan.length ? 'bekliyor' : 'tamam' })
    if (kalan.length) gonderZamanla(50)
  } catch (e) {
    gonderimdekiSayi = 0
    if (oturumHatasiMi(e)) return
    denemeSayisi++
    // Sessizce tekrar dene: 2 sn, 5 sn, 15 sn, sonra dakikada bir
    const bekle = [2000, 5000, 15000][denemeSayisi - 1] ?? 60000
    ayarla({ senkron: denemeSayisi >= 3 ? 'hata' : 'bekliyor' })
    if (denemeSayisi >= 3 && !hataGosterildi && navigator.onLine) {
      hataGosterildi = true
      toast('Kayıtlar şu an gönderilemiyor. Telefonda saklı, bağlantı düzelince gidecek.')
    }
    gonderZamanla(bekle)
  }
}

/* ---------- Dosya yükleme ---------- */

/** Dosyayı yerelde saklar, ekranda hemen gösterilir; Drive'a arka planda gider. */
export async function dosyaKuyrugaEkle(blob: Blob, y: Omit<Yukleme, 'deneme' | 'mime'>) {
  if (dbP) await (await dbP).put('dosyalar', blob, y.ekId)
  ayarla({ yuklemeler: [...durum.yuklemeler, { ...y, mime: blob.type, deneme: 0 }] })
  yuklemeleriIsle()
}

export async function yerelDosya(ekId: string): Promise<Blob | undefined> {
  if (!dbP) return undefined
  return (await dbP).get('dosyalar', ekId)
}

let yukleniyor = false

export async function yuklemeleriIsle() {
  if (yukleniyor || !durum.oturum || !navigator.onLine) return
  yukleniyor = true
  try {
    while (durum.yuklemeler.length) {
      const y = durum.yuklemeler[0]
      const blob = await yerelDosya(y.ekId)
      if (!blob) { ayarla({ yuklemeler: durum.yuklemeler.slice(1) }); continue }
      try {
        const base64 = await base64Yap(blob)
        const driveId = await yukleIstek(durum.oturum!.anahtar, { klasor: y.klasor, ad: y.ad, mime: y.mime, base64 })
        ekGuncelle(y, driveId)
        ayarla({ yuklemeler: durum.yuklemeler.slice(1) })
        // Gerçek sunucuda dosya artık Drive'da; yerel kopyayı sil (deneme modunda kalsın)
        if (driveId && dbP) await (await dbP).delete('dosyalar', y.ekId)
      } catch (e) {
        if (oturumHatasiMi(e)) return
        const deneme = y.deneme + 1
        if (deneme >= 5) {
          toast(`"${y.ad}" yüklenemedi. Dosya telefonda duruyor, daha sonra tekrar denenecek.`)
          ayarla({ yuklemeler: [...durum.yuklemeler.slice(1), { ...y, deneme: 0 }] })
          setTimeout(yuklemeleriIsle, 120_000)
          return
        }
        ayarla({ yuklemeler: [{ ...y, deneme }, ...durum.yuklemeler.slice(1)] })
        await new Promise((r) => setTimeout(r, 3000 * deneme))
      }
    }
  } finally {
    yukleniyor = false
  }
}

function ekGuncelle(y: Yukleme, driveId: string) {
  if (y.sekme !== 'Kaynaklar') {
    const satir = (durum.veri[y.sekme] as { id: string; dosyalar: Ek[] }[]).find((r) => r.id === y.satirId)
    if (!satir) return
    const dosyalar: Ek[] = satir.dosyalar.map((e) => (e.id === y.ekId ? { ...e, drive_id: driveId, yukleniyor: false } : e))
    kaydet(y.sekme, { id: y.satirId, dosyalar })
  } else {
    kaydet('Kaynaklar', { id: y.satirId, dosya_id: driveId || `yerel:${y.ekId}` })
  }
}

function base64Yap(blob: Blob): Promise<string> {
  return new Promise((coz, red) => {
    const r = new FileReader()
    r.onload = () => coz(String(r.result).split(',')[1] || '')
    r.onerror = () => red(r.error)
    r.readAsDataURL(blob)
  })
}

/* ---------- Küçük yardımcılar ---------- */

export function yeniId(on = ''): string {
  const r = crypto.getRandomValues(new Uint32Array(2))
  return on + Date.now().toString(36) + r[0].toString(36) + r[1].toString(36).slice(0, 3)
}

/** Kısa titreşim (destekleyen telefonlarda) */
export function titret(ms: number | number[] = 12) {
  try { navigator.vibrate?.(ms) } catch { /* yok */ }
}
