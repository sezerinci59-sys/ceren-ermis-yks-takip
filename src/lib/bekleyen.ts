// Yayındaki bir işi koç değiştirince ya da silince değişiklik, "Değişiklikleri yayınla"ya basılana kadar bekler.
// Bekleyen değişiklik Plan sekmesinde yayınlanmamış ayrı bir satırdır (tabloya sütun eklememek için kimlik ön ekiyle):
// "d~<asıl id>" yeni hâli, "s~<asıl id>" silinecek demektir. Öğrenci yayınlanmamış satırı görmez, asıl işi görmeye devam eder.
import { bugun } from './tarih'
import type { Degisiklik, PlanBlok } from './tipler'

const DEGISTI = 'd~', SILINDI = 's~'
const ALANLAR = ['tarih', 'baslangic_saati', 'bitis_saati', 'konu_id', 'serbest_gorev', 'tip', 'hedef_soru'] as const

export const bekleyenMi = (b: Pick<PlanBlok, 'id'>) => b.id.startsWith(DEGISTI) || b.id.startsWith(SILINDI)
const satir = (b: object) => b as Record<string, unknown>
const silD = (id: string): Degisiklik => ({ tip: 'sil', sekme: 'Plan', satir: { id } })
const alanlar = (b: PlanBlok) => Object.fromEntries(ALANLAR.map((k) => [k, b[k]]))

/** Plan, bekleyen değişiklikler uygulanmış hâliyle. `taslakGoster`: değişen işler yayınlanmamış görünür (koç ekranı). */
export function guncelPlan(plan: PlanBlok[], taslakGoster = false): PlanBlok[] {
  const kopya = new Map(plan.filter(bekleyenMi).map((b) => [b.id, b]))
  if (!kopya.size) return plan
  return plan.filter((b) => !bekleyenMi(b) && !kopya.has(SILINDI + b.id)).map((b) => {
    const d = kopya.get(DEGISTI + b.id)
    return d ? { ...b, ...alanlar(d), yayinlandi: b.yayinlandi && !taslakGoster } : b
  })
}

/** Yayındaki işin yeni hâlini beklemeye alır; eski hâline döndüyse bekleyen değişiklik kalkar */
export function degistir(plan: PlanBlok[], yeni: PlanBlok): Degisiklik[] {
  const asil = plan.find((b) => b.id === yeni.id)
  if (!asil) return []
  const id = DEGISTI + asil.id
  if (ALANLAR.every((k) => asil[k] === yeni[k])) return plan.some((b) => b.id === id) ? [silD(id)] : []
  return [{ tip: 'kaydet', sekme: 'Plan', satir: satir({ ...asil, ...alanlar(yeni), id, durum: 'bekliyor', yayinlandi: false }) }]
}

export function silmeyiBeklet(plan: PlanBlok[], asil: PlanBlok): Degisiklik[] {
  const d = DEGISTI + asil.id
  return [
    ...(plan.some((b) => b.id === d) ? [silD(d)] : []),
    { tip: 'kaydet', sekme: 'Plan', satir: satir({ ...asil, id: SILINDI + asil.id, durum: 'bekliyor', yayinlandi: false }) },
  ]
}

/** Verilen satırları (bekleyen değişiklik ya da taslak) öğrenciye açar */
export function yayinla(plan: PlanBlok[], satirlar: PlanBlok[], gun = bugun()): Degisiklik[] {
  const idler = new Set(plan.map((b) => b.id))
  return satirlar.flatMap((b): Degisiklik[] => {
    if (!bekleyenMi(b)) return [{ tip: 'kaydet', sekme: 'Plan', satir: { id: b.id, yayinlandi: true, yayin_tarihi: gun } }]
    const asil = b.id.slice(2)
    if (!idler.has(asil)) return [silD(b.id)] // iş bu arada silinmiş
    return [
      b.id.startsWith(SILINDI) ? silD(asil) : { tip: 'kaydet', sekme: 'Plan', satir: { id: asil, ...alanlar(b), yayin_tarihi: gun } },
      silD(b.id),
    ]
  })
}
