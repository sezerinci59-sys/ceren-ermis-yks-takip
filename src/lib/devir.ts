// Gün sonu muhasebesi: yayınlanmış plandan yapılmayan bloklar
//  - ceza puanı yazar (yapılmayan her saat için ayarlardaki puan)
//  - "bekliyor" kalanları ertesi güne aktarır (geçmişte birden çok gün kaldıysa bugüne)
// Kimlikler sabit (ceza: z-<plan id>, aktarılan: <plan id>-d) olduğu için iki cihaz aynı anda çalıştırsa da çift kayıt olmaz.

import { ayarlarOku } from './hesap'
import { bugun, gunEkle } from './tarih'
import type { Degisiklik, PlanBlok, Veri } from './tipler'

const dk = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0) }
const saat = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`
const sure = (b: PlanBlok) => Math.max(0, dk(b.bitis_saati) - dk(b.baslangic_saati))

export function gunSonuDegisiklikleri(v: Veri, gun = bugun()): Degisiklik[] {
  const a = ayarlarOku(v)
  const cezaVar = new Set(v.Cezalar.map((c) => c.id))
  const planIdler = new Set(v.Plan.map((p) => p.id))
  const degisiklikler: Degisiklik[] = []
  // Bu turda eklenen blokları da hesaba kat (aynı güne birden çok aktarma üst üste binmesin)
  const ekGunBloklari = new Map<string, PlanBlok[]>()

  const gecmis = v.Plan.filter((p) => p.yayinlandi && p.tarih < gun && (p.durum === 'bekliyor' || p.durum === 'kaydirildi'))
  for (const p of gecmis) {
    const dakika = sure(p)
    // 1) Ceza: hem unutulan hem kaydırılan bloklar için (günlük hedef tamamlanmadı)
    const cezaId = `z-${p.id}`
    if (!cezaVar.has(cezaId) && dakika > 0 && a.ceza_puan_saat > 0) {
      const puan = Math.round((dakika / 60) * a.ceza_puan_saat * 2) / 2
      degisiklikler.push({
        tip: 'kaydet', sekme: 'Cezalar',
        satir: { id: cezaId, tarih: p.tarih, plan_id: p.id, dk: dakika, puan, aciklama: p.durum === 'kaydirildi' ? 'kaydırıldı' : 'yapılmadı' },
      })
      cezaVar.add(cezaId)
    }
    if (p.durum !== 'bekliyor') continue // kaydırılanın kopyası zaten var

    // 2) Bekleyen blok: "yapılmadı" olarak kapat, ertesi güne (ya da bugüne) aktar
    degisiklikler.push({ tip: 'kaydet', sekme: 'Plan', satir: { id: p.id, durum: 'atlandi' } })
    if (!a.devir_acik) continue
    const yeniId = `${p.id}-d`
    if (planIdler.has(yeniId)) continue
    const hedefGun = gunEkle(p.tarih, 1) < gun ? gun : gunEkle(p.tarih, 1)
    const oGun = [...v.Plan.filter((x) => x.tarih === hedefGun && x.durum !== 'atlandi'), ...(ekGunBloklari.get(hedefGun) || [])]
    const { bas, bit } = yerBul(oGun, dakika, a.gece_blok?.acik ? dk(a.gece_blok.baslangic) : 24 * 60)
    const kopya: PlanBlok = { ...p, id: yeniId, tarih: hedefGun, baslangic_saati: saat(bas), bitis_saati: saat(bit), durum: 'bekliyor', yayinlandi: true }
    degisiklikler.push({ tip: 'kaydet', sekme: 'Plan', satir: kopya as unknown as Record<string, unknown> })
    planIdler.add(yeniId)
    ekGunBloklari.set(hedefGun, [...(ekGunBloklari.get(hedefGun) || []), kopya])
  }
  return degisiklikler
}

/**
 * Aktarılan bloğa yer: günün gündüz bloklarının bittiği saatten sonra, gece bloğundan önce.
 * Sığmazsa gece bloğundan sonraya (en geç 23:59) konur. Hiç blok yoksa 17:00.
 */
function yerBul(gunBloklari: PlanBlok[], dakika: number, geceBas: number): { bas: number; bit: number } {
  const gunduz = gunBloklari.filter((b) => b.tip !== 'video' || b.id.endsWith('-d'))
  let bas = gunduz.length ? Math.max(...gunduz.map((b) => dk(b.bitis_saati))) + 10 : 17 * 60
  if (bas + dakika > geceBas) {
    const geceBit = Math.max(geceBas, ...gunBloklari.filter((b) => b.tip === 'video').map((b) => dk(b.bitis_saati)))
    bas = Math.max(bas, geceBit)
  }
  bas = Math.min(bas, 24 * 60 - 1 - Math.min(dakika, 60))
  return { bas, bit: Math.min(24 * 60 - 1, bas + dakika) }
}
