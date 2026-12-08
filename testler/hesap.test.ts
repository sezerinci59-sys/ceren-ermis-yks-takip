// Net, ceza, tekrar aralıkları
import { describe, expect, it } from 'vitest'
import { cezaPuani, denemeNet, konuBittiGuncelleme, konuTekrarYapildi, net, netYaz, VARSAYILAN_AYAR, yanlisTekrarSonucu } from '../src/lib/hesap'
import type { Konu } from '../src/lib/tipler'

describe('net', () => {
  it('doğru − yanlış/4', () => {
    expect(net(30, 8)).toBe(28)
    expect(net(12, 3)).toBe(11.25)
  })
  it('deneme toplamı', () => expect(denemeNet({ dersler: [{ ders: 'Türkçe', dogru: 30, yanlis: 8, bos: 2 }, { ders: 'Matematik', dogru: 20, yanlis: 5, bos: 15 }] })).toBe(46.75))
  it('Türkçe yazım (virgül)', () => expect(netYaz(46.75)).toBe('46,75'))
})

describe('ceza', () => {
  it('toplam dakikadan hesaplanır, blok blok yuvarlanmaz', () => {
    expect(cezaPuani(Array(7).fill({ dk: 50 }), { ceza_puan_saat: 1 })).toBe(5.8)
    expect(cezaPuani([{ dk: 90 }], { ceza_puan_saat: 2 })).toBe(3)
    expect(cezaPuani([], { ceza_puan_saat: 1 })).toBe(0)
  })
})

describe('aralıklı tekrar', () => {
  const a = VARSAYILAN_AYAR
  it('konu bitince 1 gün sonra ilk tekrar', () => {
    const g = konuBittiGuncelleme(a, '2026-12-07')
    expect(g).toMatchObject({ durum: 'bitti', sonraki_tekrar: '2026-12-08', tekrar_asamasi: 0 })
  })
  it('tekrarlar 1 → 7 → 30 gün, sonra biter', () => {
    const k = { tekrar_asamasi: 0 } as Konu
    expect(konuTekrarYapildi(k, a, '2026-12-08').sonraki_tekrar).toBe('2026-12-15')
    expect(konuTekrarYapildi({ ...k, tekrar_asamasi: 1 }, a, '2026-12-15').sonraki_tekrar).toBe('2027-01-14')
    expect(konuTekrarYapildi({ ...k, tekrar_asamasi: 2 }, a, '2027-01-14').sonraki_tekrar).toBe('')
  })
  it('yanlış: çözemedim başa döner, çözebildim ilerler', () => {
    expect(yanlisTekrarSonucu(1, false, a, '2026-12-07')).toEqual({ tekrar_asamasi: 0, sonraki_tekrar: '2026-12-10' })
    expect(yanlisTekrarSonucu(0, true, a, '2026-12-10')).toEqual({ tekrar_asamasi: 1, sonraki_tekrar: '2026-12-20' })
    expect(yanlisTekrarSonucu(1, true, a, '2026-12-20').sonraki_tekrar).toBe('')
  })
})
