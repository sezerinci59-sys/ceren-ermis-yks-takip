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
  const isaret = `oto_taslak_${gelecek}`
  if (v.Ayarlar.some((r) => r.anahtar === isaret)) return [] // bu hafta için zaten üretildi (koç silmiş olabilir)
  // Aktarılan (yapılmayan) bloklar haftayı dolu saydırmasın
  if (v.Plan.some((p) => p.tarih >= gelecek && p.tarih <= son && !p.id.endsWith('-d'))) return []
  if (!v.Konular.length) return []
  const a = ayarlarOku(v)
  const uretilen = haftaOlustur(v, a, oncelikHesapla(v, a, gun), { haftaBasi: gelecek, bugun: gelecek, sabitKimlik: 'o' })
  // O haftada zaten duran bloklarla (ör. elle eklenen) çakışan taslak blokları atla
  const dk = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0) }
  const mevcut = v.Plan.filter((p) => p.tarih >= gelecek && p.tarih <= son && p.durum !== 'atlandi' && p.durum !== 'kaydirildi')
  const bloklar = uretilen.filter((b) => !mevcut.some((m) => m.tarih === b.tarih && dk(m.baslangic_saati) < dk(b.bitis_saati) && dk(b.baslangic_saati) < dk(m.bitis_saati)))
  const d: Degisiklik[] = bloklar.map((b) => ({ tip: 'kaydet', sekme: 'Plan', satir: b as unknown as Record<string, unknown> }))
  d.push({ tip: 'kaydet', sekme: 'Ayarlar', satir: { anahtar: isaret, deger: 'true' } })
  return d
}
