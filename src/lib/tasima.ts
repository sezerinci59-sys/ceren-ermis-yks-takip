// Deneme modunda (sunucu bağlanmadan önce) girilen öğrenci verisini gerçek sunucuya taşır.
// Sunucuda zaten olan hiçbir şeyin üzerine yazmaz.
import { veriDuzelt } from './sema'
import type { Degisiklik, Veri } from './tipler'

export const DENEME_KAYDI = 'yks-demo-sunucu'
const AYAR_ANAHTARLARI = ['ogrenci_profili', 'tanisma_tamam']

export function tasimaDegisiklikleri(ham: Parameters<typeof veriDuzelt>[0], sunucu: Veri): Degisiklik[] {
  const d = veriDuzelt(ham)
  const sonuc: Degisiklik[] = []
  const ekle = (sekme: Degisiklik['sekme'], satir: object) => sonuc.push({ tip: 'kaydet', sekme, satir: satir as Record<string, unknown> })

  const sunucuKonu = new Map(sunucu.Konular.map((k) => [k.id, k]))
  for (const k of d.Konular) {
    const s = sunucuKonu.get(k.id)
    if (!s) continue
    if (k.seviye >= 0 && s.seviye < 0) ekle('Konular', { id: k.id, seviye: k.seviye, baslangic_basari: k.baslangic_basari })
    if (k.durum && k.durum !== 'baslanmadi' && s.durum === 'baslanmadi') {
      ekle('Konular', { id: k.id, durum: k.durum, baslama_tarihi: k.baslama_tarihi, bitis_tarihi: k.bitis_tarihi, tekrar_asamasi: k.tekrar_asamasi, sonraki_tekrar: k.sonraki_tekrar })
    }
  }
  for (const sekme of ['Calismalar', 'Yanlislar', 'Denemeler', 'Istekler'] as const) {
    const var_ = new Set((sunucu[sekme] as { id: string }[]).map((r) => r.id))
    for (const r of d[sekme] as { id: string }[]) if (!var_.has(r.id)) ekle(sekme, r)
  }
  const ayarVar = new Set(sunucu.Ayarlar.map((r) => r.anahtar))
  for (const r of d.Ayarlar) if (AYAR_ANAHTARLARI.includes(r.anahtar) && !ayarVar.has(r.anahtar)) ekle('Ayarlar', r)
  return sonuc
}
