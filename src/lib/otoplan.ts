// Kendiliğinden taslak: içinde bulunulan hafta (tanışma bitince) ve Pazar günü gelecek hafta boşsa program hazırlanır.
// Taslak yayınlanmaz (yayinlandi: false); koç bakıp düzenler ve yayınlar. Koç hiç girmese de hafta boş kalmaz.

import { ayarlarOku } from './hesap'
import { programHaftasi } from './program'
import { bugun, gunden, gunEkle, haftaBasi } from './tarih'
import type { Degisiklik, Veri } from './tipler'

const dk = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0) }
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
  // Aktarılan (yapılmayan) bloklar haftayı dolu saydırmasın
  if (v.Plan.some((p) => p.tarih >= pzt && p.tarih <= son && !p.id.endsWith('-d'))) return []
  const mevcut = v.Plan.filter((p) => p.tarih >= pzt && p.tarih <= son && p.durum !== 'atlandi' && p.durum !== 'kaydirildi')
  const bloklar = programHaftasi(v, a, { haftaBasi: pzt, bugun: gun, simdiDk, onEk: 'o' })
    .filter((b) => !mevcut.some((m) => m.tarih === b.tarih && dk(m.baslangic_saati) < dk(b.bitis_saati) && dk(b.baslangic_saati) < dk(m.bitis_saati)))
  if (!bloklar.length) return []
  return [
    ...bloklar.map((b): Degisiklik => ({ tip: 'kaydet', sekme: 'Plan', satir: b as unknown as Record<string, unknown> })),
    { tip: 'kaydet', sekme: 'Ayarlar', satir: { anahtar: isaret, deger: 'true' } },
  ]
}
