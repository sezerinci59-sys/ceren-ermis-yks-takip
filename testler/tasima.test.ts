import { expect, it } from 'vitest'
import { veriDuzelt } from '../src/lib/sema'
import { tasimaDegisiklikleri } from '../src/lib/tasima'

const konu = (id: string, ek = {}) => ({ id, sinav: 'TYT', ders: 'Türkçe', konu: id, durum: 'baslanmadi', ...ek })
const deneme = {
  Konular: [konu('k001', { seviye: 2, baslangic_basari: 80 }), konu('k002', { seviye: 0 }), konu('k003')],
  Ayarlar: [{ anahtar: 'ogrenci_profili', deger: '{"hedef":"Hukuk"}' }, { anahtar: 'tanisma_tamam', deger: 'true' }, { anahtar: 'odak_dk', deger: '10' }],
  Plan: [{ id: 'p1' }],
  Istekler: [{ id: 'i1', metin: 'x' }],
}

it('tanışma cevapları ve profil taşınır; plan ve koç ayarları taşınmaz', () => {
  const d = tasimaDegisiklikleri(deneme, veriDuzelt({ Konular: [konu('k001'), konu('k002'), konu('k003')] }))
  expect(d.filter((x) => x.sekme === 'Konular').map((x) => [x.satir.id, x.satir.seviye])).toEqual([['k001', 2], ['k002', 0]])
  expect(d.filter((x) => x.sekme === 'Ayarlar').map((x) => x.satir.anahtar)).toEqual(['ogrenci_profili', 'tanisma_tamam'])
  expect(d.some((x) => x.sekme === 'Istekler')).toBe(true)
  expect(d.some((x) => x.sekme === 'Plan')).toBe(false)
})

it('sunucuda olanın üzerine yazmaz', () => {
  const s = veriDuzelt({ Konular: [konu('k001', { seviye: 1 }), konu('k002')], Ayarlar: [{ anahtar: 'ogrenci_profili', deger: '{}' }], Istekler: [{ id: 'i1' }] })
  const d = tasimaDegisiklikleri(deneme, s)
  expect(d.filter((x) => x.sekme === 'Konular').map((x) => x.satir.id)).toEqual(['k002'])
  expect(d.filter((x) => x.sekme === 'Ayarlar').map((x) => x.satir.anahtar)).toEqual(['tanisma_tamam'])
  expect(d.some((x) => x.sekme === 'Istekler')).toBe(false)
})
