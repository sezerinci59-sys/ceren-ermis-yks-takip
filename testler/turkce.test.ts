// Türkçe biçimler: tarih gg.aa.yyyy, gün/ay adları, İ/ı dönüşümü, arama
import { describe, expect, it } from 'vitest'
import { aramaMetni, buyuk, gunAdi, gunAy, gunEkle, gunFarki, haftaBasi, kucuk, noktali, saatYaz, uzunGun } from '../src/lib/tarih'

describe('tarih biçimleri', () => {
  it('gg.aa.yyyy', () => expect(noktali('2027-06-19')).toBe('19.06.2027'))
  it('gün ve ay adları Türkçe', () => {
    expect(uzunGun('2026-12-07')).toBe('Pazartesi, 7 Aralık')
    expect(gunAdi('2027-06-19')).toBe('Cumartesi')
    expect(gunAy('2027-02-28')).toBe('28 Şubat')
    expect(gunAy('2027-08-30')).toBe('30 Ağustos')
  })
  it('saat noktalı', () => expect(saatYaz('13:30')).toBe('13.30'))
  it('hafta pazartesi başlar', () => {
    expect(haftaBasi('2026-12-13')).toBe('2026-12-07') // Pazar
    expect(haftaBasi('2026-12-07')).toBe('2026-12-07')
  })
  it('gün farkı ve ekleme (ay/yıl geçişi)', () => {
    expect(gunEkle('2026-12-31', 1)).toBe('2027-01-01')
    expect(gunFarki('2026-12-06', '2027-06-19')).toBe(195)
  })
})

describe('İ/ı dönüşümü', () => {
  it('büyük harf', () => expect(buyuk('istanbul ılık')).toBe('İSTANBUL ILIK'))
  it('küçük harf', () => expect(kucuk('İSTANBUL ILIK')).toBe('istanbul ılık'))
  it('arama Türkçe harf duyarsız', () => {
    expect(aramaMetni('İSLAMİYET')).toBe(aramaMetni('islamiyet'))
    expect(aramaMetni('Işık')).toBe('isik')
    expect(aramaMetni('Çözünürlük Dengesi')).toBe('cozunurluk dengesi')
  })
})
