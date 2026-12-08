// Pazar taslağı: Pazar günü gelecek hafta için hiç blok yoksa taslak hafta hazırlanır.
// Taslak yayınlanmaz (yayinlandi: false); koç bakıp düzenler ve yayınlar. Koç hiç girmese de hafta boş kalmaz.

import { ayarlarOku, oncelikHesapla } from './hesap'
import { haftaOlustur } from './plan'
import { bugun, gunden, gunEkle, haftaBasi } from './tarih'
import type { Degisiklik, Veri } from './tipler'

export function pazarTaslagi(v: Veri, gun = bugun()): Degisiklik[] {
  if (gunden(gun).getDay() !== 0) return [] // sadece Pazar
  const gelecek = gunEkle(haftaBasi(gun), 7)
  const son = gunEkle(gelecek, 6)
  if (v.Plan.some((p) => p.tarih >= gelecek && p.tarih <= son)) return []
  if (!v.Konular.length) return []
  const a = ayarlarOku(v)
  const bloklar = haftaOlustur(v, a, oncelikHesapla(v, a, gun), { haftaBasi: gelecek, bugun: gelecek, sabitKimlik: 'o' })
  return bloklar.map((b) => ({ tip: 'kaydet', sekme: 'Plan', satir: b as unknown as Record<string, unknown> }))
}
