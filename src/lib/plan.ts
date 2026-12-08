// "Haftayı oluştur": ayarlara, öncelik puanlarına ve tekrarlara göre taslak hafta.
// Kurallar (şartname 7.5):
//  - Her gün en az bir matematik ve bir paragraf bloğu
//  - Zor dersler sabah bloklarına
//  - Tekrar zamanı gelen konular otomatik eklenir
//  - Haftada N TYT + M AYT deneme, her denemeden sonra analiz bloğu
//  - Haftada yarım gün boş
// Sonuç taslaktır (yayinlandi: false); koç düzenleyip yayınlar.

import { acikKonu, type Ayarlar, type OncelikDetay } from './hesap'
import { bugun, gunEkle, gunFarki } from './tarih'
import type { Konu, PlanBlok, PlanTip, Veri } from './tipler'

const ZOR_DERSLER = new Set(['Matematik', 'Geometri', 'AYT Matematik', 'AYT Geometri', 'Fizik', 'Kimya', 'AYT Fizik', 'AYT Kimya'])
const MATEMATIK = new Set(['Matematik', 'Geometri', 'AYT Matematik', 'AYT Geometri'])
const OGLE = { bas: 12 * 60 + 30, bit: 13 * 60 + 30 }
const DENEME_DK = { TYT: 165, AYT: 180 }
const ANALIZ_DK = 60

const dk = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0) }
const saat = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`

export interface PlanSecenek {
  haftaBasi: string // pazartesi, yyyy-aa-gg
  tytAytOrani?: number // 0..1, TYT bloklarının payı (varsayılan sınava kalan süreye göre)
  bugun?: string // test için; verilmezse bugünün tarihi
  /** Verilirse kimlikler rastgele değil sabit olur (aynı veriyle iki cihaz aynı taslağı üretir, çift kayıt olmaz) */
  sabitKimlik?: string
}

interface Aralik { bas: number; bit: number }

/** Bir gündeki boş zaman aralıkları (öğle arası çıkarılmış) */
function gunAraliklari(a: Ayarlar, gunNo: number): Aralik[] {
  const g = a.calisma_saatleri[gunNo]
  if (!g || !g.acik) return []
  let bas = dk(g.baslangic), bit = dk(g.bitis)
  if (gunNo === a.bos_yarim_gun) bit = Math.min(bit, 13 * 60) // yarım gün boş: öğleden sonra yok
  if (bit <= bas) return []
  if (bas < OGLE.bas && bit > OGLE.bit) return [{ bas, bit: OGLE.bas }, { bas: OGLE.bit, bit }]
  return [{ bas, bit }]
}

/** Paragraf konusu (TYT Türkçe içinde adında "Paragraf" geçen ilk konu) */
function paragrafKonusu(konular: Konu[]): Konu | undefined {
  return konular.find((k) => k.sinav === 'TYT' && k.ders === 'Türkçe' && /paragraf/i.test(k.konu))
}

export function haftaOlustur(v: Veri, a: Ayarlar, oncelik: Map<string, OncelikDetay>, s: PlanSecenek): PlanBlok[] {
  const blokDk = a.odak_dk + a.mola_dk
  const acik = v.Konular.filter((k) => acikKonu(k, a))
  const paragraf = paragrafKonusu(acik)

  // TYT/AYT dengesi: sınava 6 aydan fazla varsa TYT ağırlıklı başla, yaklaştıkça dengele
  const kalan = gunFarki(s.haftaBasi, a.tyt_tarihi)
  const tytPay = s.tytAytOrani ?? (kalan > 180 ? 0.55 : 0.45)

  // Aday konular: bitmemişler önceliğe göre; bitmişler sadece öncelikleri yüksekse soru bloğu olarak
  const puan = (k: Konu) => oncelik.get(k.id)?.puan ?? 0
  const adaylar = acik
    .filter((k) => k.id !== paragraf?.id)
    .filter((k) => k.durum !== 'bitti' || puan(k) > 1)
    .sort((x, y) => puan(y) - puan(x))
  const tytAday = adaylar.filter((k) => k.sinav === 'TYT')
  const aytAday = adaylar.filter((k) => k.sinav === 'AYT')
  const kullanim = new Map<string, number>()
  const bugunKullanilan = new Set<string>()
  let tytSayi = 0, aytSayi = 0

  /** Sıradaki konuyu seç: TYT/AYT payına uy, aynı konu haftada en fazla 2 kez, istenirse zor/kolay filtre */
  function sec(filtre: (k: Konu) => boolean): Konu | undefined {
    const tytSirasi = tytSayi + aytSayi === 0 ? tytPay >= 0.5 : tytSayi / (tytSayi + aytSayi) < tytPay
    const listeler = tytSirasi ? [tytAday, aytAday] : [aytAday, tytAday]
    for (const l of listeler) {
      const k = l.find((x) => (kullanim.get(x.id) || 0) < 2 && !bugunKullanilan.has(x.id) && filtre(x))
      if (k) {
        kullanim.set(k.id, (kullanim.get(k.id) || 0) + 1)
        bugunKullanilan.add(k.id)
        if (k.sinav === 'TYT') tytSayi++; else aytSayi++
        return k
      }
    }
    return undefined
  }

  const bloklar: PlanBlok[] = []
  let sira = 0
  const ekle = (tarih: string, bas: number, bit: number, tip: PlanTip, k?: Konu, serbest = '') => {
    const hedef = tip === 'soru' ? 40 : tip === 'konu' ? 20 : tip === 'tekrar' ? 15 : 0 // video bloğunda soru hedefi yok
    bloklar.push({
      id: s.sabitKimlik
        ? `${s.sabitKimlik}${tarih.replace(/-/g, '')}${String(++sira).padStart(3, '0')}`
        : `p${tarih.replace(/-/g, '')}${String(++sira).padStart(3, '0')}${Math.random().toString(36).slice(2, 5)}`,
      tarih, baslangic_saati: saat(bas), bitis_saati: saat(bit), konu_id: k?.id || '', serbest_gorev: serbest,
      tip, hedef_soru: k?.id === paragraf?.id ? 25 : hedef, durum: 'bekliyor', yayinlandi: false, yayin_tarihi: '', sira,
    })
  }
  const konuTipi = (k: Konu): PlanTip => (k.durum === 'baslanmadi' ? 'konu' : 'soru')

  // Deneme günleri: TYT haftanın ortasından, AYT cumartesi (boş yarım gün değilse) yerleştirilir
  const denemeGunleri: { gun: number; tur: 'TYT' | 'AYT' }[] = []
  const tytGunleri = [2, 0, 4, 1, 3].slice(0, a.haftalik_tyt_deneme)
  const aytGunleri = [5, 3, 1, 4, 0].filter((g) => !tytGunleri.includes(g)).slice(0, a.haftalik_ayt_deneme)
  tytGunleri.forEach((g) => denemeGunleri.push({ gun: g, tur: 'TYT' }))
  aytGunleri.forEach((g) => denemeGunleri.push({ gun: g, tur: 'AYT' }))

  // Tekrarlar: bu hafta içinde zamanı gelen (ya da geçmiş) konular
  const tekrarlar = acik.filter((k) => k.sonraki_tekrar && k.sonraki_tekrar <= gunEkle(s.haftaBasi, 6))
    .sort((x, y) => x.sonraki_tekrar.localeCompare(y.sonraki_tekrar))

  const ilkGun = s.bugun ?? bugun()
  for (let gunNo = 0; gunNo < 7; gunNo++) {
    const tarih = gunEkle(s.haftaBasi, gunNo)
    if (tarih < ilkGun) continue // geçmiş günlere plan yazılmaz (yayınlanınca haksız ceza doğar)
    const araliklar = gunAraliklari(a, gunNo)
    bugunKullanilan.clear()
    if (!araliklar.length) continue

    // 1) Slotları çıkar
    const slotlar: Aralik[] = []
    const deneme = denemeGunleri.find((d) => d.gun === gunNo)
    let ilk = true
    for (const r of araliklar) {
      let t = r.bas
      if (deneme && ilk) {
        // Deneme sabah, ardından analiz
        const dBit = t + DENEME_DK[deneme.tur]
        if (dBit + ANALIZ_DK <= r.bit || araliklar.length > 1) {
          ekle(tarih, t, Math.min(dBit, r.bit), 'deneme', undefined, `${deneme.tur} denemesi`)
          t = Math.min(dBit, r.bit)
          if (t + ANALIZ_DK <= r.bit) { ekle(tarih, t, t + ANALIZ_DK, 'analiz', undefined, `${deneme.tur} deneme analizi`); t += ANALIZ_DK }
          else { const r2 = araliklar[1]; ekle(tarih, r2.bas, r2.bas + ANALIZ_DK, 'analiz', undefined, `${deneme.tur} deneme analizi`); r2.bas += ANALIZ_DK }
        }
      }
      ilk = false
      while (t + blokDk <= r.bit + a.mola_dk) { slotlar.push({ bas: t, bit: t + a.odak_dk }); t += blokDk }
    }
    if (!slotlar.length) continue

    // 2) Slotları doldur: sabah zor dersler (matematik garanti), sonra paragraf, tekrar ve diğerleri
    const atanacak: { tip: PlanTip; konu?: Konu }[] = []
    const matKonu = sec((k) => MATEMATIK.has(k.ders))
    if (matKonu) atanacak.push({ tip: konuTipi(matKonu), konu: matKonu })
    const gununTekrarlari = tekrarlar.filter((k) => k.sonraki_tekrar <= tarih && !bloklar.some((b) => b.tip === 'tekrar' && b.konu_id === k.id)).slice(0, 2)
    const kalanSlot = slotlar.length - atanacak.length - (paragraf ? 1 : 0) - gununTekrarlari.length
    const zorlar: { tip: PlanTip; konu?: Konu }[] = []
    const kolaylar: { tip: PlanTip; konu?: Konu }[] = []
    for (let i = 0; i < kalanSlot; i++) {
      const k = sec(() => true)
      if (!k) break
      ;(ZOR_DERSLER.has(k.ders) ? zorlar : kolaylar).push({ tip: konuTipi(k), konu: k })
    }
    // Sabah: matematik + diğer zorlar; öğleden sonra: paragraf, kolaylar, en sonda tekrarlar
    const sirali = [
      ...atanacak, ...zorlar,
      ...(paragraf ? [{ tip: 'soru' as PlanTip, konu: paragraf }] : []),
      ...kolaylar,
      ...gununTekrarlari.map((k) => ({ tip: 'tekrar' as PlanTip, konu: k })),
    ]
    slotlar.forEach((sl, i) => {
      const x = sirali[i]
      if (x) ekle(tarih, sl.bas, sl.bit, x.tip, x.konu)
    })
    // Yerleşemeyen tekrarlar sonraki güne kayar (tekrarlar listesinde kalır)
  }

  // Gece bloğu: yatmadan önce video ile konu öğrenme ya da tekrar (soru çözme değil).
  // Öncelik: o gün zamanı gelen ama gündüz yerleşmemiş tekrar > o gün işlenen yeni konu (pekiştirme) > sıradaki konu
  const gece = a.gece_blok
  if (gece?.acik && dk(gece.bitis) > dk(gece.baslangic)) {
    for (let gunNo = 0; gunNo < 7; gunNo++) {
      if (!a.calisma_saatleri[gunNo]?.acik) continue
      const tarih = gunEkle(s.haftaBasi, gunNo)
      if (tarih < ilkGun) continue
      const gunun = bloklar.filter((b) => b.tarih === tarih)
      const tekrarli = new Set(bloklar.filter((b) => b.tip === 'tekrar' || b.tip === 'video').map((b) => b.konu_id))
      const tekrar = tekrarlar.find((k) => k.sonraki_tekrar <= tarih && !tekrarli.has(k.id))
      const yeniKonu = gunun.find((b) => b.tip === 'konu')?.konu_id
      const konu = tekrar ?? acik.find((k) => k.id === yeniKonu) ?? tytAday.concat(aytAday).find((k) => k.durum === 'baslanmadi')
      ekle(tarih, dk(gece.baslangic), dk(gece.bitis), 'video', konu, tekrar ? 'Video ile konu tekrarı' : 'Video ile konu anlatımı')
    }
  }
  return bloklar
}
