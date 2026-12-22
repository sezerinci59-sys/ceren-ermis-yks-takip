// Kendiliğinden taslak: içinde bulunulan hafta (tanışma bitince) ve Pazar günü gelecek hafta yayınlanmadıysa
// o haftadan konuların bittiği haftaya kadar bütün program son duruma göre (yeniden) dizilir. Koçun elle değiştirdiği işler kalır.
// Taslak yayınlanmaz (yayinlandi: false); koç bakıp düzenler ve yayınlar. Koç hiç girmese de hafta boş kalmaz.

import { ayarlarOku } from './hesap'
import { tumProgram } from './program'
import { bugun, gunden, gunEkle, haftaBasi } from './tarih'
import type { Degisiklik, Veri } from './tipler'

export const simdiDakika = (d = new Date()) => d.getHours() * 60 + d.getMinutes()

export function otoTaslak(v: Veri, gun = bugun(), simdiDk = simdiDakika()): Degisiklik[] {
  if (!v.Konular.length) return []
  const a = ayarlarOku(v)
  const pazar = gunden(gun).getDay() === 0
  if (!pazar && !a.tanisma_tamam) return []
  const pzt = pazar ? gunEkle(haftaBasi(gun), 7) : haftaBasi(gun)
  const son = gunEkle(pzt, 6)
  const isaret = `oto_taslak_${pzt}`
  if (v.Ayarlar.some((r) => r.anahtar === isaret)) return [] // bu hafta için zaten üretildi (koç silmiş olabilir)
  // Aktarılan (yapılmayan) bloklar haftayı yayınlanmış saydırmasın
  if (v.Plan.some((p) => p.tarih >= pzt && p.tarih <= son && p.yayinlandi && !p.id.endsWith('-d'))) return []
  const { degisiklikler } = tumProgram(v, a, { bugun: gun, simdiDk, ilkHafta: pzt })
  if (!degisiklikler.length) return []
  return [
    ...degisiklikler,
    { tip: 'kaydet', sekme: 'Ayarlar', satir: { anahtar: isaret, deger: 'true' } },
  ]
}
