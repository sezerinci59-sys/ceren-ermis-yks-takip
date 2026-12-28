// Gün sonu muhasebesi: yayınlanmış plandan yapılmayan bloklar
//  - ceza puanı yazar (yapılmayan her saat için ayarlardaki puan)
//  - "bekliyor" ve kırmızı işaretli olanları ertesi güne aktarır (geçmişte birden çok gün kaldıysa bugüne; sığmazsa sonraki boş güne)
// Kimlikler sabit (ceza: z-<plan id>, aktarılan: <plan id>-d) olduğu için iki cihaz aynı anda çalıştırsa da çift kayıt olmaz.
//
// Haksız ceza olmasın diye: kendi gününden SONRA yayınlanan blok (öğrenci o gün hiç görmedi) ceza almaz ve aktarılmaz;
// sadece sessizce kapanır.

import { ayarlarOku } from './hesap'
import { cezasiz, izinGunu, odulMu, PARAGRAF } from './program'
import { bugun, gunden, gunEkle, haftaBasi } from './tarih'
import type { Degisiklik, PlanBlok, Veri } from './tipler'

const dk = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0) }
const saat = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
const sure = (b: PlanBlok) => Math.max(0, dk(b.bitis_saati) - dk(b.baslangic_saati))
const GUN_SONU = 24 * 60 - 1

export function gunSonuDegisiklikleri(v: Veri, gun = bugun()): Degisiklik[] {
  const a = ayarlarOku(v)
  const cezaVar = new Set(v.Cezalar.map((c) => c.id))
  const planIdler = new Set(v.Plan.map((p) => p.id))
  const degisiklikler: Degisiklik[] = []
  // Bu turda eklenen blokları da hesaba kat (aynı güne birden çok aktarma üst üste binmesin)
  const ekGunBloklari = new Map<string, PlanBlok[]>()
  const geceBas = a.gece_blok?.acik ? dk(a.gece_blok.baslangic) : 24 * 60

  const gecmis = v.Plan
    .filter((p) => p.yayinlandi && !odulMu(p) && p.tarih < gun && (p.durum === 'bekliyor' || p.durum === 'yapilamadi' || p.durum === 'kaydirildi'))
    .sort((x, y) => (x.tarih + x.baslangic_saati).localeCompare(y.tarih + y.baslangic_saati))

  for (const p of gecmis) {
    // Kendi gününden sonra yayınlandıysa öğrenci o gün görmedi: ceza yok, aktarma yok
    if (p.yayin_tarihi && p.yayin_tarihi > p.tarih) {
      if (p.durum !== 'kaydirildi') degisiklikler.push({ tip: 'kaydet', sekme: 'Plan', satir: { id: p.id, durum: 'atlandi' } })
      continue
    }
    // Ek konu (felsefe, din): ceza yok, aktarma yok
    if (cezasiz(p)) {
      if (p.durum !== 'kaydirildi') degisiklikler.push({ tip: 'kaydet', sekme: 'Plan', satir: { id: p.id, durum: 'atlandi' } })
      continue
    }
    const dakika = sure(p)
    // 1) Ceza: hem unutulan hem kaydırılan bloklar için (günlük hedef tamamlanmadı)
    const cezaId = `z-${p.id}`
    if (!cezaVar.has(cezaId) && dakika > 0 && a.ceza_puan_saat > 0) {
      const puan = Math.round((dakika / 60) * a.ceza_puan_saat * 100) / 100
      degisiklikler.push({
        tip: 'kaydet', sekme: 'Cezalar',
        satir: { id: cezaId, tarih: p.tarih, plan_id: p.id, dk: dakika, puan, aciklama: p.durum === 'kaydirildi' ? 'kaydırıldı' : p.durum === 'yapilamadi' ? 'yapamadı' : 'yapılmadı' },
      })
      cezaVar.add(cezaId)
    }
    if (p.durum === 'kaydirildi') continue // kaydırılanın kopyası zaten var
    // Deneme ve analiz aktarılmaz (3 saatlik blok günü bozar), gece hazırlığı da: konusu ertesi gün zaten çalışılıyor
    const aktarilabilir = p.tip !== 'deneme' && p.tip !== 'analiz' && p.tip !== 'video' && p.serbest_gorev !== PARAGRAF

    // 2) Bekleyen blok: "yapılmadı" olarak kapat, ertesi güne (ya da bugüne) aktar
    degisiklikler.push({ tip: 'kaydet', sekme: 'Plan', satir: { id: p.id, durum: 'atlandi' } })
    if (!a.devir_acik) continue
    // Bir blok en fazla bir kez aktarılır: aktarılmış blok yine yapılmazsa ceza alır ama tekrar taşınmaz (çığ olmasın)
    if (p.id.endsWith('-d') || !aktarilabilir) continue
    const yeniId = `${p.id}-d`
    if (planIdler.has(yeniId)) continue
    const ilkGun = gunEkle(p.tarih, 1) < gun ? gun : gunEkle(p.tarih, 1)
    // Sadece içinde bulunulan haftaya aktarılır (gelecek haftanın planını bozmasın); kapalı gün ve boş yarım gün atlanır.
    // Hiçbir güne sığmazsa aktarılmaz: ceza yazılmıştır, koç özetinde "yapılmadı" olarak görünür.
    const haftaSonu = gunEkle(haftaBasi(gun), 6)
    let hedefGun = ''
    let yer: { bas: number; bit: number } | null = null
    for (let t = ilkGun; t <= haftaSonu && !yer; t = gunEkle(t, 1)) {
      const gunNo = (gunden(t).getDay() + 6) % 7
      if (izinGunu(v.Plan, t)) continue
      const calisilanPazar = gunNo === 6 // izin değilse koç o pazara iş koymuş demektir
      if (!calisilanPazar && (!a.calisma_saatleri[gunNo]?.acik || gunNo === a.bos_yarim_gun)) continue
      yer = yerBul(gunBloklari(v, ekGunBloklari, t), dakika, geceBas)
      if (yer) hedefGun = t
    }
    if (!yer) continue
    const kopya: PlanBlok = { ...p, id: yeniId, tarih: hedefGun, baslangic_saati: saat(yer.bas), bitis_saati: saat(yer.bit), durum: 'bekliyor', yayinlandi: true, yayin_tarihi: gun }
    degisiklikler.push({ tip: 'kaydet', sekme: 'Plan', satir: kopya as unknown as Record<string, unknown> })
    planIdler.add(yeniId)
    ekGunBloklari.set(hedefGun, [...(ekGunBloklari.get(hedefGun) || []), kopya])
  }
  return degisiklikler
}

function gunBloklari(v: Veri, ek: Map<string, PlanBlok[]>, t: string): PlanBlok[] {
  return [...v.Plan.filter((x) => x.tarih === t && x.durum !== 'atlandi' && x.durum !== 'kaydirildi'), ...(ek.get(t) || [])]
}

/**
 * Aktarılan bloğa yer: gündüz bloklarının bittiği saatten 10 dk sonra, gece bloğundan önce.
 * Gece bloğu başlamadan (yoksa 23.00'ten) önce sığmazsa null: sonraki güne geçilir.
 * Hiç blok yoksa 17.00.
 */
function yerBul(gunun: PlanBlok[], dakika: number, geceBas: number): { bas: number; bit: number } | null {
  const gunduz = gunun.filter((b) => b.tip !== 'video' || b.id.endsWith('-d'))
  const geceBloklari = gunun.filter((b) => b.tip === 'video' && !b.id.endsWith('-d'))
  let bas = gunduz.length ? Math.max(...gunduz.map((b) => dk(b.bitis_saati))) + 10 : 17 * 60
  // Gün sonu sınırı: gece video bloğu varsa ondan önce bitmeli (gece yarısına blok yığılmasın), yoksa 23.00
  const sinir = geceBloklari.length ? Math.min(geceBas, ...geceBloklari.map((b) => dk(b.baslangic_saati))) : 23 * 60
  if (bas + dakika > Math.min(sinir, GUN_SONU)) return null
  return { bas, bit: bas + dakika }
}
