// AYT matematik denemesinde boş bırakılan soruların konuları: öğrenciye deneme başına bir kez sorulur, koç görür.
// Yanıt KocNotlari'nda "bk~<plan ya da deneme id>" kimliğiyle durur (hedef_tip 'istek': not listelerine karışmaz);
// metin [{k: konu id, n: boş sayısı}] listesidir, "[]" yazmadan kapattı demektir.
import { bosSay } from './hesap'
import { bugun, gunEkle } from './tarih'
import type { Degisiklik, Veri } from './tipler'

const ON = 'bk~'
const SORMA_SURESI = 21 // gün
export const BOS_DERSLERI = ['AYT Matematik', 'AYT Geometri']

export interface BosDeneme { anahtar: string; tarih: string; bos: number }
export interface BosKonu { k: string; n: number }

/** Boşu olan AYT matematik denemeleri, yeniden eskiye */
export function bosDenemeler(v: Pick<Veri, 'Plan' | 'Calismalar' | 'Denemeler'>): BosDeneme[] {
  const m = new Map<string, BosDeneme>()
  const bloklar = new Map(v.Plan.map((b) => [b.id, b]))
  for (const c of v.Calismalar) {
    const b = c.tip === 'deneme' ? bloklar.get(c.plan_id) : undefined
    if (!b || !/AYT/.test(b.serbest_gorev) || !/sayısal|matematik/i.test(b.serbest_gorev)) continue
    m.set(b.id, { anahtar: b.id, tarih: c.tarih, bos: bosSay(c) }) // aynı iş yeniden girildiyse sonuncusu geçerli
  }
  const gunler = new Set([...m.values()].map((x) => x.tarih))
  for (const d of v.Denemeler) {
    const bos = d.tur === 'AYT' ? d.dersler.find((x) => x.ders === 'Matematik')?.bos ?? 0 : 0
    if (!gunler.has(d.tarih)) m.set(d.id, { anahtar: d.id, tarih: d.tarih, bos })
  }
  return [...m.values()].filter((x) => x.bos > 0).sort((x, y) => y.tarih.localeCompare(x.tarih))
}

/** Yanıt yoksa null, yazmadan kapattıysa boş liste */
export function bosYaniti(v: Pick<Veri, 'KocNotlari'>, anahtar: string): BosKonu[] | null {
  const s = v.KocNotlari.find((n) => n.id === ON + anahtar)
  if (!s) return null
  try {
    const l: unknown = JSON.parse(s.metin)
    return Array.isArray(l) ? l.filter((x): x is BosKonu => !!x && typeof x.k === 'string' && x.n > 0) : []
  } catch { return [] }
}

/** Sıradaki sorulacak deneme (yanıtlanmamış, son üç hafta) */
export const sorulacakBos = (v: Pick<Veri, 'Plan' | 'Calismalar' | 'Denemeler' | 'KocNotlari'>, gun = bugun()) =>
  bosDenemeler(v).find((d) => d.tarih >= gunEkle(gun, -SORMA_SURESI) && d.tarih <= gun && bosYaniti(v, d.anahtar) === null)

export function bosYanitla(anahtar: string, liste: BosKonu[]): Degisiklik {
  const simdi = new Date().toISOString()
  return { tip: 'kaydet', sekme: 'KocNotlari', satir: { id: ON + anahtar, tarih: simdi, hedef_tip: 'istek', hedef: anahtar, metin: JSON.stringify(liste), okundu_tarihi: simdi } }
}
export const bosYanitiSil = (anahtar: string): Degisiklik => ({ tip: 'sil', sekme: 'KocNotlari', satir: { id: ON + anahtar } })
