// Haftalık program: koçun belirlediği gün düzeni.
//  10.00-13.00  Pzt dershanede tam deneme, Sal TYT sözel, Çar AYT sayısal, Per AYT sözel, Cum TYT sayısal, Cmt deneme tekrarı ve yanlış incelemesi
//  14.00-16.00  bir gece önce videosu izlenen konular (konu + soru)
//  16.30-18.30  14.00'tekinin tersi (sözelse sayısal), soru ağırlıklı
//  gece         sıradaki iş gününün 14.00 konuları: 1 saat video ya da defter
//  pazar        izin (pazartesinin videosu cumartesi gecesi)
//  telafi       iki haftada bir cuma yeni konu yok: yapılamayanlar ve soru tekrarı. Öğrenciye normal gün gibi görünür.
//  paragraf     Pzt, Sal, Per 16.30-17.00: 20 paragraf sorusu (16.30 bloğunun içinden, süre uzamaz)
//  çarşamba     18.45'te yarım saat felsefe ya da din (ek konu)
// Konu zorsa tek başına, değilse aynı dersten iki konu birlikte verilir. Sonuç taslaktır; koç yayınlar.

import { guncelPlan } from './bekleyen'
import { AGIR_KONULAR } from '../veri/agirKonular'
import { acikKonu, type Ayarlar } from './hesap'
import { bugun, gunden, gunEkle, gunAdi, gunFarki, haftaBasi } from './tarih'
import type { Degisiklik, Konu, PlanBlok, PlanTip, Veri } from './tipler'

const dk = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0) }
const saat = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`

type Tur = 'sayisal' | 'sozel'
const ters = (t: Tur): Tur => (t === 'sozel' ? 'sayisal' : 'sozel')

/** Derslerin haftadaki payı: EA puanındaki ağırlığa göre. Listede olmayan ders (kapalı testler) programa girmez. */
const PAY: Record<Tur, Record<string, number>> = {
  sayisal: { Matematik: 5, 'AYT Matematik': 4, Geometri: 2, 'AYT Geometri': 1.5, Fizik: 0.8, Kimya: 0.8, Biyoloji: 0.8 },
  sozel: { 'Türk Dili ve Edebiyatı': 4, Türkçe: 3, 'Tarih-1': 2.5, 'Coğrafya-1': 1.8, Tarih: 1, Coğrafya: 1 },
}

/** Ana sıraya girmeyen dersler: haftada bir kısa ek konu. Yapılmazsa ceza yok, aktarılmaz. */
const EK_DERSLER = ['Felsefe', 'Din Kültürü']
export const EK_KONU = 'Ek konu'
const SORU_GOREVI = 'Soru çözümü, takılırsan konuya dön'
const EK_GUN = 2 // çarşamba
/** Düzenli paragraf sorusu: 16.30'un sözel olduğu günlerde ilk yarım saat. Konu takibine karışmaz, aktarılmaz (sıradaki zaten geliyor). */
export const PARAGRAF = 'Paragraf çalışması'
const PARAGRAF_GUNLERI = [0, 1, 3]
/** AYT "Temel Kavramlar (TYT Konuları)": içeriği TYT konularının kendisi, ayrıca anlatılmaz */
const ATLANAN = new Set(['k101'])
/** Konular sınavdan bu kadar gün önce bitmiş olmalı */
const BITIS_PAYI = 50
export const konuBitisHedefi = (a: Ayarlar) => gunEkle(a.tyt_tarihi, -BITIS_PAYI)

/** Bu haftadan başlayarak iki haftada bir cuma telafi günü */
const TELAFI_ILK_HAFTA = '2026-12-28'
export const telafiGunu = (t: string) => gunNo(t) === 4 && (((gunFarki(TELAFI_ILK_HAFTA, haftaBasi(t)) / 7) % 2) + 2) % 2 === 0
/** Koçun elle taşıdığı iş, üretildiği günün işi sayılır (telafi cuması başka güne alınsa da telafi kalır) */
const asilGun = (b: PlanBlok) => { const m = /^o(\d{4})(\d\d)(\d\d)/.exec(b.id); return m ? `${m[1]}-${m[2]}-${m[3]}` : b.tarih }
/** Koçun yazdığı ödül ("Ödül: bu akşam serbestsin"): yapılacak iş değildir; işaretlenmez, sayılmaz, ceza almaz, aktarılmaz */
export const odulMu = (b: PlanBlok) => !b.konu_id && b.serbest_gorev.trim().toLocaleLowerCase('tr-TR').startsWith('ödül')
/** İzinli gün: yayınlanmış işi olmayan pazar, ya da haftanın iki yanında iş varken boş bırakılmış gün (resmî tatil gibi) */
export function izinGunu(plan: PlanBlok[], t: string): boolean {
  const pzt = haftaBasi(t), paz = gunEkle(pzt, 6)
  const gunler = plan.filter((b) => b.yayinlandi && !odulMu(b) && !b.id.endsWith('-d') && b.tarih >= pzt && b.tarih <= paz).map((b) => b.tarih)
  if (gunler.includes(t)) return false
  return gunNo(t) === 6 || (gunler.some((g) => g < t) && gunler.some((g) => g > t))
}
/** Koçun işe yazdığı not (programın kendi yazdığı görev adları değil) */
export const gorevNotu = (b: PlanBlok) => (b.konu_id && b.tip !== 'video' && ![SORU_GOREVI, EK_KONU, PARAGRAF].includes(b.serbest_gorev) ? b.serbest_gorev : '')
const gunNo = (t: string) => (gunden(t).getDay() + 6) % 7
const isGunu = (t: string) => gunNo(t) !== 6
function komsuIsGunu(t: string, yon: 1 | -1): string {
  let g = gunEkle(t, yon)
  while (!isGunu(g)) g = gunEkle(g, yon)
  return g
}
/** Ek konu: yapılmazsa ceza yok, ertesi güne aktarılmaz */
export const cezasiz = (b: PlanBlok) => b.serbest_gorev === EK_KONU
const konuTakibi = (b: PlanBlok) => b.serbest_gorev !== PARAGRAF

// Yapılamayan (kırmızı ya da gün sonunda kapanan) konu verilmiş sayılmaz, yeniden programa girer
const verildi = (b: PlanBlok) => b.durum !== 'atlandi' && b.durum !== 'yapilamadi' && b.durum !== 'kaydirildi'
const zaman = (b: PlanBlok) => b.tarih + b.baslangic_saati

/** Çalışılmış ya da sırası gelmiş konular. Sadece videosu izlenip dersi yapılamayan konu verilmiş sayılmaz. */
function verilenKonular(tumu: PlanBlok[]): Set<string> {
  const plan = tumu.filter(konuTakibi)
  const s = new Set(plan.filter((b) => verildi(b) && (b.tip === 'konu' || b.tip === 'soru')).map((b) => b.konu_id))
  const son = new Map<string, PlanBlok>()
  for (const b of plan) if (b.konu_id && b.tip !== 'tekrar' && zaman(b) > (son.has(b.konu_id) ? zaman(son.get(b.konu_id)!) : '')) son.set(b.konu_id, b)
  for (const [id, b] of son) if (b.tip === 'video' && verildi(b)) s.add(id)
  return s
}

/** Dersi yapılamamış ve henüz telafi edilmemiş konular, eskiden yeniye */
function yapilamayanlar(plan: PlanBlok[]): string[] {
  const verilen = verilenKonular(plan)
  return [...new Set(plan.filter((b) => b.tip === 'konu' && b.konu_id && !verildi(b) && !cezasiz(b) && !verilen.has(b.konu_id))
    .sort((x, y) => zaman(x).localeCompare(zaman(y))).map((b) => b.konu_id))]
}

/** Telafi cuması gelince: o güne kadar yapılamayan konular günün soru tekrarlarının yerine geçer */
export function telafiDoldur(v: Veri, gun = bugun()): Degisiklik[] {
  const yerler = v.Plan.filter((b) => b.tarih === gun && telafiGunu(asilGun(b)) && b.yayinlandi && b.tip === 'soru' && konuTakibi(b) && b.durum === 'bekliyor' && !b.id.endsWith('-d'))
    .sort((x, y) => zaman(x).localeCompare(zaman(y)))
  if (!yerler.length) return []
  const kalan = yapilamayanlar(v.Plan)
  return yerler.slice(0, kalan.length).map((b, i) => ({ tip: 'kaydet', sekme: 'Plan', satir: { id: b.id, konu_id: kalan[i], tip: 'konu', serbest_gorev: '' } }))
}

/** Pazartesiden cumartesiye. */
const GUNLER: { sabah: string; tip: PlanTip; ogle: Tur }[] = [
  { sabah: 'Dershanede tam deneme', tip: 'deneme', ogle: 'sayisal' },
  { sabah: 'TYT sözel denemesi (Türkçe ve sosyal)', tip: 'deneme', ogle: 'sayisal' },
  { sabah: 'AYT sayısal denemesi (matematik)', tip: 'deneme', ogle: 'sozel' },
  { sabah: 'AYT sözel denemesi (edebiyat, tarih, coğrafya)', tip: 'deneme', ogle: 'sayisal' },
  { sabah: 'TYT sayısal denemesi (matematik ve fen)', tip: 'deneme', ogle: 'sozel' },
  { sabah: 'Dershanedeki denemenin tekrarı ve yanlış incelemesi', tip: 'analiz', ogle: 'sozel' },
]

export interface ProgramSecenek {
  haftaBasi: string // pazartesi
  bugun?: string
  /** Bugün bu dakikadan önce başlayan bloklar yazılmaz (gün geçmişken haksız ceza doğmasın) */
  simdiDk?: number
  /** Kimlik ön eki. Sabit ön ekle iki cihaz aynı taslağı üretirse çift kayıt olmaz. */
  onEk?: string
}

export function programHaftasi(v: Veri, a: Ayarlar, s: ProgramSecenek): PlanBlok[] {
  const ilkGun = s.bugun ?? bugun()
  const onEk = s.onEk ?? `p${Math.random().toString(36).slice(2, 6)}`
  const konular = new Map(v.Konular.map((k) => [k.id, k]))
  const turu = (k?: Konu): Tur | null => (!k ? null : k.ders in PAY.sayisal ? 'sayisal' : k.ders in PAY.sozel ? 'sozel' : null)
  const zor = new Set(a.ogrenci_profili?.zor_dersler ?? [])

  const yeni: PlanBlok[] = []
  const hepsi = () => [...v.Plan, ...yeni].filter(konuTakibi)
  const paragraf = v.Konular.find((k) => k.sinav === 'TYT' && k.ders === 'Türkçe' && k.konu === 'Paragraf')?.id
  const ekle = (tarih: string, yer: string, bas: number, bit: number, tip: PlanTip, konu_id: string, gorev: string, hedef = 0) => {
    if (tarih === ilkGun && bas < (s.simdiDk ?? 0)) return
    yeni.push({
      id: `${onEk}${tarih.replace(/-/g, '')}${yer}`, tarih, baslangic_saati: saat(bas), bitis_saati: saat(bit), konu_id, serbest_gorev: gorev,
      tip, hedef_soru: hedef, durum: 'bekliyor', yayinlandi: false, yayin_tarihi: '', sira: yeni.length + 1,
    })
  }

  /**
   * Sıradaki konular: payına göre en geride kalan dersten, konu sırasıyla. Zor konu tek, kolaylar ikili.
   * 'yeni': öğrencinin "biraz" ya da "bilmiyorum" dedikleri. 'iyi': "iyiyim" dedikleri (anlatım değil, soru).
   */
  function sec(tur: Tur, hangi: 'yeni' | 'iyi'): string[] {
    const tip: PlanTip = hangi === 'yeni' ? 'konu' : 'soru'
    const plan = hepsi().filter(verildi)
    const verilen = verilenKonular(hepsi())
    const adaylar = v.Konular
      .filter((k) => !k.varsayilan_kapali && !ATLANAN.has(k.id) && acikKonu(k, a) && turu(k) === tur && !verilen.has(k.id))
      .filter((k) => k.durum !== 'bitti' && k.durum !== 'tekrarda' && (k.seviye === 2) === (hangi === 'iyi'))
      .sort((x, y) => x.sira - y.sira)
    const gunler = new Map<string, Set<string>>()
    for (const b of plan) {
      const ders = konular.get(b.konu_id)?.ders
      if (b.tip === tip && ders) gunler.set(ders, (gunler.get(ders) ?? new Set()).add(b.tarih))
    }
    const sira = (d: string) => ((gunler.get(d)?.size ?? 0) + 1) / (PAY[tur][d] * (zor.has(d) ? 1.4 : 1))
    const ders = [...new Set(adaylar.map((k) => k.ders))].sort((x, y) => sira(x) - sira(y))[0]
    if (!ders) return []
    const l = adaylar.filter((k) => k.ders === ders)
    if (AGIR_KONULAR.has(l[0].id)) return [l[0].id]
    const ikinci = l.slice(1).find((k) => !AGIR_KONULAR.has(k.id) && k.sinav === l[0].sinav)
    return ikinci ? [l[0].id, ikinci.id] : [l[0].id]
  }

  /** Geride mi kalındı: bu türün kalan konuları, hedef güne kadarki 14.00 günlerine sığmıyor (haftada 3; sözelde telafi cumaları yüzünden 2,5). Onda bir pay bırakılır. */
  function geride(tur: Tur, tarih: string): boolean {
    const verilen = verilenKonular(hepsi())
    const kalan = v.Konular.filter((k) => !k.varsayilan_kapali && !ATLANAN.has(k.id) && turu(k) === tur && !verilen.has(k.id) && k.durum !== 'bitti' && k.durum !== 'tekrarda' && k.seviye !== 2)
    const gunSayisi = kalan.reduce((t, k) => t + (AGIR_KONULAR.has(k.id) ? 1 : 0.5), 0)
    return gunSayisi > (Math.max(0, gunFarki(tarih, konuBitisHedefi(a))) / 7) * (tur === 'sozel' ? 2.5 : 3) * 0.9
  }

  /** Ek ders konusu: hiç verilmemiş olan, hepsi verildiyse en eskisi */
  function ekKonu(): string | undefined {
    const son = new Map<string, string>()
    for (const b of hepsi()) if (verildi(b) && (son.get(b.konu_id) ?? '') < b.tarih) son.set(b.konu_id, b.tarih)
    return v.Konular.filter((k) => k.sinav === 'TYT' && EK_DERSLER.includes(k.ders))
      .sort((x, y) => (son.get(x.id) ?? '').localeCompare(son.get(y.id) ?? '') || x.seviye - y.seviye || x.sira - y.sira)[0]?.id
  }

  /** 16.30 önce buradan dolar: son iki haftada 14.00'te çalışılmış ama henüz sorusu pekiştirilmemiş konular (en eskisi önce) */
  function pekistir(tur: Tur, tarih: string): string[] {
    const plan = hepsi().filter((b) => verildi(b) && b.tarih < tarih && b.tarih >= gunEkle(tarih, -14))
    const sorulan = new Set(plan.filter((b) => b.tip === 'soru').map((b) => b.konu_id))
    const l = plan.filter((b) => b.tip === 'konu' && b.baslangic_saati < '16:30' && b.konu_id !== paragraf && !sorulan.has(b.konu_id) && turu(konular.get(b.konu_id)) === tur)
      .sort((x, y) => (x.tarih + x.baslangic_saati).localeCompare(y.tarih + y.baslangic_saati))
    return [...new Set(l.filter((b) => b.tarih === l[0].tarih).map((b) => b.konu_id))].slice(0, 2)
  }

  /** Yeni konu vermeden soru: pekiştirme, "iyiyim" denilen konular, ikisi de yoksa en az sorulmuş eski konu */
  function soruluk(tur: Tur, tarih: string): string[] {
    const p = pekistir(tur, tarih)
    if (p.length) return p
    const iyi = sec(tur, 'iyi')
    if (iyi.length) return iyi
    const plan = hepsi().filter((b) => verildi(b) && b.konu_id !== paragraf && turu(konular.get(b.konu_id)) === tur) // paragrafın kendi saati var
    const sorulma = (id: string) => plan.filter((b) => b.konu_id === id && b.tip === 'soru').length
    return [...new Set(plan.map((b) => b.konu_id))].sort((x, y) => sorulma(x) - sorulma(y)).slice(0, 1)
  }

  /** Süreyi konulara böl: tek konu bütün süre, iki konu yarı yarıya */
  const bol = (tarih: string, yer: string, bas: number, bit: number, tip: PlanTip, ids: string[], gorev: string, hedef: number) =>
    ids.forEach((id, i) => {
      const p = (bit - bas) / ids.length
      ekle(tarih, `${yer}${i + 1}`, bas + i * p, bas + (i + 1) * p, tip, id, gorev, Math.round(hedef / ids.length))
    })

  const ogleKonulari = (tarih: string) => hepsi().filter((b) => b.tarih === tarih && b.konu_id && !b.id.endsWith('-d') && b.baslangic_saati >= '14:00' && b.baslangic_saati < '16:00').map((b) => b.konu_id)
  const geceBas = dk(a.gece_blok.baslangic)

  // Yarının konuları bu geceden belli olmalı: her günün 14.00 konusu bir kez seçilir, hem geceye hem ertesi güne yazılır
  const secilen = new Map<string, string[]>()
  function ogle(tarih: string): string[] {
    const eski = secilen.get(tarih)
    if (eski) return eski
    const dunGece = v.Plan.filter((b) => b.tarih === komsuIsGunu(tarih, -1) && b.tip === 'video' && !b.id.endsWith('-d') && b.konu_id).map((b) => b.konu_id)
    const ids = ogleKonulari(tarih).length ? ogleKonulari(tarih) : dunGece.length ? [...new Set(dunGece)].slice(0, 2) : telafiGunu(tarih) ? [] : sec(GUNLER[gunNo(tarih)].ogle, 'yeni')
    // Telafi günü ya da bu türün konuları bittiyse soru tekrarı
    if (!ids.length) ids.push(...soruluk(GUNLER[gunNo(tarih)].ogle, tarih))
    secilen.set(tarih, ids)
    return ids
  }

  /** Daha önce anlatılmış ya da "iyiyim" denmiş konu 14.00'te soru olarak gelir */
  const anlatildi = (id: string, tarih: string) => konular.get(id)?.seviye === 2 || hepsi().some((b) => b.konu_id === id && b.tip === 'konu' && b.tarih < tarih && verildi(b))

  for (let g = 0; g < 7; g++) {
    const tarih = gunEkle(s.haftaBasi, g)
    if (tarih < ilkGun) continue
    const gecti = (d: number) => tarih === ilkGun && d < (s.simdiDk ?? 0)
    if (g === 6) continue // pazar izin
    const telafi = telafiGunu(tarih)
    const gun = GUNLER[g]
    ekle(tarih, 'a', 10 * 60, 13 * 60, gun.tip, '', gun.sabah)
    let tur = gun.ogle
    if (!gecti(14 * 60)) {
      const ids = ogle(tarih)
      tur = turu(konular.get(ids[0])) ?? tur
      const soru = telafi || (ids.length > 0 && ids.every((id) => anlatildi(id, tarih)))
      bol(tarih, 'b', 14 * 60, 16 * 60, soru ? 'soru' : 'konu', ids, soru ? SORU_GOREVI : '', 40)
    }
    if (!gecti(16 * 60 + 30)) {
      const par = PARAGRAF_GUNLERI.includes(g) && paragraf
      const bas = par ? 17 * 60 : 16 * 60 + 30, bit = 18 * 60 + 30
      const p = telafi || !geride(ters(tur), tarih) ? soruluk(ters(tur), tarih) : []
      const y = p.length ? [] : sec(ters(tur), 'yeni')
      if (par) ekle(tarih, 'p', 16 * 60 + 30, bas, 'soru', par, PARAGRAF, 20)
      if (p.length) bol(tarih, 'c', bas, bit, 'soru', p, SORU_GOREVI, par ? 40 : 60)
      else bol(tarih, 'c', bas, bit, 'konu', y, '', par ? 30 : 40)
    }
    const ek = g === EK_GUN ? ekKonu() : undefined
    if (ek) ekle(tarih, 'e', 18 * 60 + 45, 19 * 60 + 15, 'konu', ek, EK_KONU, 0)
    if (a.gece_blok.acik && !gecti(geceBas)) {
      bol(tarih, 'g', geceBas, geceBas + 60, 'video', ogle(komsuIsGunu(tarih, 1)), isGunu(gunEkle(tarih, 1)) ? 'Yarının konusu: video ya da defterden' : `${gunAdi(komsuIsGunu(tarih, 1))} gününün konusu: video ya da defterden`, 0)
    }
  }
  return yeni
}

/** Bu düzen aksamadan sürerse bütün konular hangi gün bitmiş olur (yyyy-aa-gg). Sınava kadar bitmiyorsa null. */
export function bitisTahmini(v: Veri, a: Ayarlar, gun = bugun()): string | null {
  let plan = guncelPlan(v.Plan).map((b) => (b.tarih < gun && b.durum === 'bekliyor' ? { ...b, durum: 'atlandi' as const } : b))
  let son = gun
  for (let pzt = haftaBasi(gun); pzt < a.tyt_tarihi; pzt = gunEkle(pzt, 7)) {
    // Zaten planlı haftalar olduğu gibi sayılır
    const dolu = plan.some((b) => b.tarih >= pzt && b.tarih <= gunEkle(pzt, 5) && b.tarih >= gun && b.tip === 'konu')
    const y = dolu ? plan.filter((b) => b.tarih >= pzt && b.tarih <= gunEkle(pzt, 6)) : programHaftasi({ ...v, Plan: plan }, a, { haftaBasi: pzt, bugun: gun, onEk: 't' })
    const konu = y.filter((b) => b.tip === 'konu' && b.serbest_gorev !== EK_KONU)
    if (!dolu && !konu.length) return son
    if (konu.length) son = konu.reduce((t, b) => (b.tarih > t ? b.tarih : t), son)
    if (!dolu) plan = [...plan, ...y]
  }
  return null
}

/** Programın ürettiği ve koçun dokunmadığı taslak (koç değiştirince kimliği değişir) */
export const OTO_EK = 'o'
export const otoBlok = (b: PlanBlok) => !b.yayinlandi && /^o\d{8}/.test(b.id)

const dakikaCakisir = (x: PlanBlok, y: PlanBlok) => x.tarih === y.tarih && dk(x.baslangic_saati) < dk(y.bitis_saati) && dk(y.baslangic_saati) < dk(x.bitis_saati)

/**
 * Bütün konular bitene kadar taslak program: yayınlanmış haftalara ve koçun elle değiştirdiği işlere dokunmaz,
 * dokunulmamış taslakları son duruma (kaymalar, kırmızılar) göre yeniden dizer. Yalnız değişen satırlar döner.
 */
export function tumProgram(v: Veri, a: Ayarlar, s: { bugun?: string; simdiDk?: number; ilkHafta?: string } = {}): { degisiklikler: Degisiklik[]; son: string; blok: number } {
  v = { ...v, Plan: guncelPlan(v.Plan) } // bekleyen değişiklik satırlarına dokunma
  const gun = s.bugun ?? bugun()
  const ilk = s.ilkHafta ?? haftaBasi(gun)
  const eski = v.Plan.filter((b) => otoBlok(b) && b.tarih >= gun && b.tarih >= ilk)
  const eskiId = new Map(eski.map((b) => [b.id, b]))
  let plan = v.Plan.filter((b) => !eskiId.has(b.id))
  const yeniler: PlanBlok[] = []
  let son = ''
  for (let pzt = ilk; pzt < a.tyt_tarihi; pzt = gunEkle(pzt, 7)) {
    const hafta = plan.filter((b) => b.tarih >= pzt && b.tarih <= gunEkle(pzt, 6))
    if (hafta.some((b) => b.yayinlandi && !b.id.endsWith('-d'))) continue
    const kalan = hafta.filter((b) => b.durum !== 'atlandi' && b.durum !== 'kaydirildi')
    const idler = new Set(plan.map((b) => b.id))
    const y = programHaftasi({ ...v, Plan: plan }, a, { haftaBasi: pzt, bugun: gun, simdiDk: s.simdiDk, onEk: OTO_EK })
      .filter((b) => !idler.has(b.id) && !kalan.some((m) => dakikaCakisir(m, b)))
    const konu = [...y, ...kalan].filter((b) => b.tip === 'konu' && !cezasiz(b))
    if (!konu.length) break
    son = konu.reduce((t, b) => (b.tarih > t ? b.tarih : t), son)
    plan = [...plan, ...y]
    yeniler.push(...y)
  }
  const yeniId = new Set(yeniler.map((b) => b.id))
  const ayni = (x: PlanBlok, y: PlanBlok) => (Object.keys(x) as (keyof PlanBlok)[]).every((k) => x[k] === y[k])
  return {
    son, blok: yeniler.length,
    degisiklikler: [
      ...eski.filter((b) => !yeniId.has(b.id)).map((b): Degisiklik => ({ tip: 'sil', sekme: 'Plan', satir: { id: b.id } })),
      ...yeniler.filter((b) => { const e = eskiId.get(b.id); return !e || !ayni(b, e) }).map((b): Degisiklik => ({ tip: 'kaydet', sekme: 'Plan', satir: b as unknown as Record<string, unknown> })),
    ],
  }
}
