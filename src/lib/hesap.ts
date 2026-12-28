// Ayarlar, net hesabı, aralıklı tekrar ve öncelik puanı.

import { useMemo } from 'react'
import { bugun, gunEkle, gunFarki } from './tarih'
import type { Calisma, Deneme, DersSonuc, Konu, Veri } from './tipler'
import { useVeri } from './depo'
import { bosDenemeler, bosYaniti } from './bosKonular'

/* ---------- Ayarlar ---------- */

export interface GunSaati { acik: boolean; baslangic: string; bitis: string }

export interface Ayarlar {
  tyt_tarihi: string
  ayt_tarihi: string
  /** MSÜ sınavı ve başvuru günleri (ÖSYM takvimi) */
  msu_tarihi: string
  msu_basvuru_bas: string
  msu_basvuru_son: string
  msu_gec_basvuru: string
  puan_turu: 'EA'
  ayt_fen_acik: boolean
  ayt_sosyal2_acik: boolean
  /** 0 = Pazartesi ... 6 = Pazar */
  calisma_saatleri: GunSaati[]
  odak_dk: number
  mola_dk: number
  konu_tekrar_gun: number[]
  yanlis_tekrar_gun: number[]
  haftalik_tyt_deneme: number
  haftalik_ayt_deneme: number
  bos_yarim_gun: number // 0..6, öğleden sonrası boş kalır
  oncelik: OncelikAyar
  /** Her gece yatmadan önce video ile konu öğrenme / tekrar bloğu */
  gece_blok: { acik: boolean; baslangic: string; bitis: string }
  /** Yapılmayan her saat için ceza puanı */
  ceza_puan_saat: number
  /** Yapılmayan bloklar ertesi güne aktarılsın mı */
  devir_acik: boolean
  /** Öğrenci tanışma ekranını bitirdi mi */
  tanisma_tamam: boolean
  hedef_bolum?: string
  /** Tanışmada öğrencinin anlattıkları */
  ogrenci_profili?: OgrenciProfili
}

export interface OgrenciProfili {
  hedef: string // hedef bölüm / üniversite, kendi cümlesiyle
  gunluk_saat: number // günde kaç saat çalışabilir
  uyku_saati: string // SS:DD, genelde kaçta yatar
  zor_dersler: string[]
  son_tyt_net: number | null
  son_ayt_net: number | null
  not: string // kendini anlattığı serbest metin
}

export interface OncelikAyar {
  us_soru: number // ortalama_soru'nun etkisi (üs)
  us_dogruluk: number // (1 - doğruluk)'un etkisi
  us_tazelik: number
  varsayilan_dogruluk: number // hiç veri yoksa
  varsayilan_soru: number // ortalama_soru bilinmiyorsa
  tazelik_gun: number // kaç günde bir çarpan +1 artar
  tazelik_ust: number // tazelik çarpanının üst sınırı
  deneme_artis: number // denemede işaretlenen her yanlış ve boş için artış
  deneme_ust: number
}

const hafta = (b: string, s: string): GunSaati => ({ acik: true, baslangic: b, bitis: s })

export const VARSAYILAN_AYAR: Ayarlar = {
  tyt_tarihi: '2027-06-19',
  ayt_tarihi: '2027-06-20',
  msu_tarihi: '2027-03-20',
  msu_basvuru_bas: '2027-01-13',
  msu_basvuru_son: '2027-02-10',
  msu_gec_basvuru: '2027-02-16',
  puan_turu: 'EA',
  ayt_fen_acik: false,
  ayt_sosyal2_acik: false,
  calisma_saatleri: [hafta('09:00', '18:00'), hafta('09:00', '18:00'), hafta('09:00', '18:00'), hafta('09:00', '18:00'), hafta('09:00', '18:00'), hafta('09:00', '17:00'), hafta('10:00', '13:00')],
  odak_dk: 50,
  mola_dk: 10,
  konu_tekrar_gun: [1, 7, 30],
  yanlis_tekrar_gun: [3, 10],
  haftalik_tyt_deneme: 1,
  haftalik_ayt_deneme: 1,
  bos_yarim_gun: 6,
  gece_blok: { acik: true, baslangic: '21:30', bitis: '23:00' },
  ceza_puan_saat: 1,
  devir_acik: true,
  tanisma_tamam: false,
  oncelik: {
    us_soru: 1, us_dogruluk: 1, us_tazelik: 1,
    varsayilan_dogruluk: 0.5, varsayilan_soru: 1,
    tazelik_gun: 14, tazelik_ust: 2,
    deneme_artis: 0.15, deneme_ust: 2,
  },
}

export function ayarlarOku(v: Veri): Ayarlar {
  const a: Record<string, unknown> = { ...VARSAYILAN_AYAR }
  for (const r of v.Ayarlar) {
    try { a[r.anahtar] = JSON.parse(r.deger) } catch { a[r.anahtar] = r.deger }
  }
  a.oncelik = { ...VARSAYILAN_AYAR.oncelik, ...(a.oncelik as object) }
  return a as unknown as Ayarlar
}

export function useAyarlar(): Ayarlar {
  const v = useVeri()
  return useMemo(() => ayarlarOku(v), [v.Ayarlar]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Bir ayarı kaydetmek için depo.kaydet('Ayarlar', ayarSatiri('odak_dk', 45)) */
export const ayarSatiri = (anahtar: keyof Ayarlar, deger: unknown) => ({ anahtar, deger: JSON.stringify(deger) })

/** Ayarlara göre öğrencinin göreceği konular (kapalı testler gizli) */
export function acikKonu(k: Konu, a: Ayarlar): boolean {
  if (!k.varsayilan_kapali) return true
  if (['AYT Fizik', 'AYT Kimya', 'AYT Biyoloji'].includes(k.ders)) return a.ayt_fen_acik
  return a.ayt_sosyal2_acik
}

/** "Neden yapamadın" cevabının Calismalar'daki kimliği (süre ve soru sayısı sıfır, sebep 'not' alanında) */
export const sebepKimligi = (planId: string) => `y-${planId}`

/** Boş soru: çözülen - doğru - yanlış. Doğru ve yanlış hiç girilmediyse bilinmiyor demektir, 0 döner. */
export const bosSay = (c: { cozulen: number; dogru: number; yanlis: number }) => (c.dogru + c.yanlis > 0 ? Math.max(0, c.cozulen - c.dogru - c.yanlis) : 0)

/* ---------- Net ---------- */

export const net = (dogru: number, yanlis: number) => Math.round((dogru - yanlis / 4) * 100) / 100
export const dersNet = (d: DersSonuc) => net(d.dogru, d.yanlis)
export const denemeNet = (d: Pick<Deneme, 'dersler'>) => Math.round(d.dersler.reduce((t, x) => t + dersNet(x), 0) * 100) / 100

/** Netleri Türkçe yaz: 32,75 */
export const netYaz = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 2 })

/** Deneme formu için dersler ve soru sayıları */
export const DENEME_DERSLERI: Record<'TYT' | 'AYT', { ders: string; soru: number }[]> = {
  TYT: [
    { ders: 'Türkçe', soru: 40 }, { ders: 'Matematik', soru: 40 },
    { ders: 'Tarih', soru: 5 }, { ders: 'Coğrafya', soru: 5 }, { ders: 'Felsefe', soru: 5 }, { ders: 'Din Kültürü', soru: 5 },
    { ders: 'Fizik', soru: 7 }, { ders: 'Kimya', soru: 7 }, { ders: 'Biyoloji', soru: 6 },
  ],
  AYT: [
    { ders: 'Matematik', soru: 40 }, { ders: 'Edebiyat', soru: 24 },
    { ders: 'Tarih-1', soru: 10 }, { ders: 'Coğrafya-1', soru: 6 },
  ],
}

/* ---------- Aralıklı tekrar ---------- */

/** Konu bitince: ilk tekrar tarihi */
export function konuBittiGuncelleme(a: Ayarlar, gun = bugun()): Partial<Konu> {
  return { durum: 'bitti', bitis_tarihi: gun, tekrar_asamasi: 0, sonraki_tekrar: gunEkle(gun, a.konu_tekrar_gun[0] ?? 1) }
}

/** Konu tekrarı yapıldı: sonraki aralığa geç; aralıklar bittiyse tekrar listesinden çıkar */
export function konuTekrarYapildi(k: Konu, a: Ayarlar, gun = bugun()): Partial<Konu> {
  const sonraki = k.tekrar_asamasi + 1
  const aralik = a.konu_tekrar_gun[sonraki]
  return aralik === undefined
    ? { tekrar_asamasi: sonraki, sonraki_tekrar: '', durum: 'bitti' }
    : { tekrar_asamasi: sonraki, sonraki_tekrar: gunEkle(gun, aralik), durum: 'tekrarda' }
}

/** Yeni yanlış: ilk tekrar */
export const yanlisIlkTekrar = (a: Ayarlar, gun = bugun()) => ({ tekrar_asamasi: 0, sonraki_tekrar: gunEkle(gun, a.yanlis_tekrar_gun[0] ?? 3) })

/** Yanlış soru tekrar edildi: çözebildiyse ilerle, çözemediyse başa dön */
export function yanlisTekrarSonucu(asama: number, cozebildi: boolean, a: Ayarlar, gun = bugun()) {
  if (!cozebildi) return { tekrar_asamasi: 0, sonraki_tekrar: gunEkle(gun, a.yanlis_tekrar_gun[0] ?? 3) }
  const sonraki = asama + 1
  const aralik = a.yanlis_tekrar_gun[sonraki]
  return aralik === undefined ? { tekrar_asamasi: sonraki, sonraki_tekrar: '' } : { tekrar_asamasi: sonraki, sonraki_tekrar: gunEkle(gun, aralik) }
}

export const tekrarZamaniGeldi = (sonraki: string, gun = bugun()) => !!sonraki && sonraki <= gun

/* ---------- Öncelik puanı ---------- */

export interface OncelikDetay {
  puan: number
  soru: number
  dogruluk: number | null
  tazelik: number
  deneme: number
  koc: number
}

/**
 * öncelik = ortalama_soru^a × (1 − doğruluk)^b × tazelik^c × koç_çarpanı × deneme_çarpanı
 * - doğruluk: son 30 gün, doğru / (doğru + yanlış). Veri yoksa varsayılan.
 * - tazelik: 1 + (son çalışmadan beri gün / tazelik_gun), üst sınırlı. Hiç çalışılmadıysa üst sınır.
 * - deneme çarpanı: son 60 gündeki denemelerde bu konudan işaretlenen her yanlış ve boş konular kartına yazılan her boş için artış.
 * Biten konularda doğruluk ve tazelik yine geçerlidir; bitmiş ama zayıf konu öne çıkabilir.
 */
export function oncelikHesapla(v: Veri, a: Ayarlar, gun = bugun()): Map<string, OncelikDetay> {
  const o = a.oncelik
  const otuzGunOnce = gunEkle(gun, -30)
  const altmisGunOnce = gunEkle(gun, -60)
  const dy = new Map<string, { d: number; y: number }>()
  const sonCalisma = new Map<string, string>()
  const ekle = (konuId: string, d: number, y: number) => {
    const x = dy.get(konuId) || { d: 0, y: 0 }
    x.d += d; x.y += y; dy.set(konuId, x)
  }
  for (const c of v.Calismalar as Calisma[]) {
    if (!c.konu_id) continue
    if (c.tarih >= otuzGunOnce) ekle(c.konu_id, c.dogru, c.yanlis)
    if (!sonCalisma.has(c.konu_id) || c.tarih > sonCalisma.get(c.konu_id)!) sonCalisma.set(c.konu_id, c.tarih)
  }
  // Denemede yanlış işaretlenen ve boş bırakılan sorular aynı ağırlıkta
  const denemeEksik = new Map<string, number>()
  for (const d of v.Denemeler) {
    if (d.tarih < altmisGunOnce) continue
    for (const k of d.yanlis_konular) denemeEksik.set(k, (denemeEksik.get(k) || 0) + 1)
  }
  for (const d of bosDenemeler(v)) {
    if (d.tarih < altmisGunOnce) continue
    for (const x of bosYaniti(v, d.anahtar) || []) denemeEksik.set(x.k, (denemeEksik.get(x.k) || 0) + x.n)
  }
  const sonuc = new Map<string, OncelikDetay>()
  for (const k of v.Konular) {
    const soru = k.ortalama_soru ?? o.varsayilan_soru
    const x = dy.get(k.id)
    const dogruluk = x && x.d + x.y > 0 ? x.d / (x.d + x.y) : null
    // Çalışma verisi yoksa tanışmadaki kendi değerlendirmesi kullanılır
    const dg = dogruluk ?? tanismaDogrulugu(k) ?? o.varsayilan_dogruluk
    const son = sonCalisma.get(k.id)
    const tazelik = son ? Math.min(o.tazelik_ust, 1 + gunFarki(son, gun) / o.tazelik_gun) : o.tazelik_ust
    const deneme = Math.min(o.deneme_ust, 1 + (denemeEksik.get(k.id) || 0) * o.deneme_artis)
    const koc = k.koc_agirlik_carpani || 1
    // (1 - doğruluk) sıfır olunca konu tamamen kaybolmasın diye küçük taban
    const zayiflik = Math.max(0.05, 1 - dg)
    const puan = Math.pow(soru, o.us_soru) * Math.pow(zayiflik, o.us_dogruluk) * Math.pow(tazelik, o.us_tazelik) * koc * deneme
    sonuc.set(k.id, { puan: Math.round(puan * 100) / 100, soru, dogruluk, tazelik, deneme, koc })
  }
  return sonuc
}

/** Tanışma cevabından tahmini doğruluk: başarı yüzdesi girildiyse o, yoksa seviye */
export function tanismaDogrulugu(k: Konu): number | null {
  if (k.baslangic_basari !== null && k.baslangic_basari !== undefined && k.baslangic_basari >= 0) return Math.min(1, k.baslangic_basari / 100)
  if (k.seviye === 0) return 0.2
  if (k.seviye === 1) return 0.5
  if (k.seviye === 2) return 0.8
  return null
}

/** Ceza puanı her yerde aynı hesaplanır: toplam yapılmayan dakika / 60 × saat başı ceza (blok blok yuvarlama yok) */
export function cezaPuani(cezalar: { dk: number }[], a: Pick<Ayarlar, 'ceza_puan_saat'>): number {
  const dk = cezalar.reduce((t, c) => t + c.dk, 0)
  return Math.round((dk / 60) * a.ceza_puan_saat * 10) / 10
}

export const SEVIYE_ADI = ['bilmiyorum', 'biraz', 'iyiyim'] as const

export function useOncelik() {
  const v = useVeri()
  const a = useAyarlar()
  return useMemo(() => oncelikHesapla(v, a), [v.Konular, v.Calismalar, v.Denemeler, v.Plan, v.KocNotlari, a]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Bir konunun ilerlemesi (0..1): durum + çözülen soru üzerinden kaba bir gösterge */
export function konuIlerleme(k: Konu, calismalar: Calisma[]): number {
  if (k.durum === 'bitti' || k.durum === 'tekrarda') return 1
  const cozulen = calismalar.filter((c) => c.konu_id === k.id).reduce((t, c) => t + c.cozulen, 0)
  if (k.durum === 'baslanmadi' && cozulen === 0) return 0
  // Hedef: konu başına ortalama_soru × 40 soru civarı; en fazla %90 (bitti demeden %100 olmaz)
  const hedef = Math.max(60, (k.ortalama_soru ?? 1) * 40)
  return Math.min(0.9, 0.1 + cozulen / hedef)
}

/** "TYT Matematik", "AYT Matematik" — ders adı zaten sınavla başlıyorsa tekrar etme */
export const dersEtiket = (k: { sinav: string; ders: string }) => (k.ders.startsWith(k.sinav) ? k.ders : `${k.sinav} ${k.ders}`)

/**
 * Bir konunun yanlış sayıları (tek tanım, her ekranda aynı):
 * cozulenYanlis = Calismalar.yanlis toplamı (soru sayımından), kayitliYanlis = Yanlislar kayıt sayısı.
 * bas/bit verilirse (yyyy-aa-gg, dahil) o aralıkla sınırlanır.
 */
export function konuYanlislari(v: Pick<Veri, 'Calismalar' | 'Yanlislar'>, konuId: string, bas?: string, bit?: string) {
  const icinde = (t: string) => (!bas || t >= bas) && (!bit || t <= bit)
  let cozulenYanlis = 0
  for (const c of v.Calismalar as Calisma[]) if (c.konu_id === konuId && icinde(c.tarih)) cozulenYanlis += c.yanlis
  const kayitliYanlis = v.Yanlislar.filter((y) => y.konu_id === konuId && icinde(y.tarih)).length
  return { cozulenYanlis, kayitliYanlis }
}

/** "12 yanlış (sorularda), 3 kayıtlı yanlış soru" */
export const yanlisEtiketi = (y: { cozulenYanlis: number; kayitliYanlis: number }) => `${y.cozulenYanlis} yanlış (sorularda), ${y.kayitliYanlis} kayıtlı yanlış soru`
