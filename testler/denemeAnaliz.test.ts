import { describe, expect, it } from 'vitest'
import { bosCumlesi, denemeKarsilastir, denemeKonuOnerisi, farkYaz, zayifDersler } from '../src/lib/denemeAnaliz'
import { denemeNet } from '../src/lib/hesap'
import type { Deneme, Hedef, Konu } from '../src/lib/tipler'

const dn = (id: string, tarih: string, tur: 'TYT' | 'AYT', dersler: [string, number, number, number][], yk: string[] = []): Deneme => {
  const d = { id, tarih, tur, yayin: '', dersler: dersler.map(([ders, dogru, yanlis, bos]) => ({ ders, dogru, yanlis, bos })), toplam_net: 0, sure_dk: 0, yanlis_konular: yk, not: '' }
  return { ...d, toplam_net: denemeNet(d) }
}
const kn = (id: string, ders: string, durum: Konu['durum'] = 'baslanmadi', sinav: 'TYT' | 'AYT' = 'TYT'): Konu => ({
  id, sinav, ders, konu: id, sira: 1, ortalama_soru: 1, durum, baslama_tarihi: '', bitis_tarihi: '', oncelik_puani: 0, koc_agirlik_carpani: 1,
  varsayilan_kapali: false, tekrar_asamasi: 0, sonraki_tekrar: '', seviye: -1, baslangic_basari: null,
})

const d1 = dn('a', '2026-11-01', 'TYT', [['Türkçe', 20, 8, 12], ['Matematik', 10, 4, 26]])
const d2 = dn('b', '2026-11-08', 'TYT', [['Türkçe', 24, 4, 12], ['Matematik', 10, 8, 22]])
const a1 = dn('x', '2026-11-05', 'AYT', [['Matematik', 20, 0, 20]])
const d3 = dn('c', '2026-11-15', 'TYT', [['Türkçe', 28, 4, 8], ['Matematik', 14, 4, 22]])

describe('denemeKarsilastir', () => {
  it('aynı türdeki önceki denemeye göre ders ve toplam farkı, AYT karışmaz', () => {
    const k = denemeKarsilastir(d3, [d1, d2, a1, d3])
    expect(k.onceki?.id).toBe('b')
    expect(k.toplamFark).toBe(denemeNet(d3) - denemeNet(d2))
    expect(k.dersler.find((x) => x.ders === 'Türkçe')?.fark).toBe(4)
    expect(k.dersler.find((x) => x.ders === 'Matematik')?.fark).toBe(5)
  })
  it('boş farkı ve son 3 ortalaması; önceki yoksa null', () => {
    const k = denemeKarsilastir(d3, [d1, d2])
    expect(k.bosFark).toBe(30 - 34)
    expect(bosCumlesi(k.bosFark)).toBe('Boşların 4 azaldı')
    expect(k.ortFark).toBeCloseTo(denemeNet(d3) - (denemeNet(d1) + denemeNet(d2)) / 2, 2)
    const ilk = denemeKarsilastir(d1, [d1, a1])
    expect(ilk.onceki).toBeNull()
    expect(ilk.toplamFark).toBeNull()
    expect(bosCumlesi(ilk.bosFark)).toBe('')
  })
  it('yazımlar', () => {
    expect(farkYaz(4.25)).toBe('+4,25')
    expect(farkYaz(-1.5)).toBe('-1,5')
    expect(bosCumlesi(3)).toBe('Boşların 3 arttı')
    expect(bosCumlesi(0)).toBe('Boşların sayısı aynı kaldı')
  })
})

describe('zayifDersler', () => {
  it('son 3 denemede net/soru oranı en düşük 2 ders', () => {
    const z = zayifDersler([d1, d2, d3])
    // Türkçe ort ~ 21,67/40, Matematik ort ~ 8,33/40
    expect(z.oranla.map((x) => x.ders)).toEqual(['Matematik', 'Türkçe'])
    expect(z.hedefle).toEqual([])
  })
  it('hedef varsa hedefe en uzak dersler; son 3 dışındaki deneme sayılmaz', () => {
    const eski = dn('e', '2026-10-01', 'TYT', [['Türkçe', 0, 0, 40], ['Matematik', 40, 0, 0]])
    const hedefler: Hedef[] = [
      { id: '1', sinav: 'TYT', ders: 'Türkçe', hedef_net: 35, bolum_net: 0 },
      { id: '2', sinav: 'TYT', ders: 'Matematik', hedef_net: 20, bolum_net: 0 },
    ]
    const z = zayifDersler([eski, d1, d2, d3], hedefler)
    expect(z.son3Sayisi).toBe(3)
    expect(z.oranla[0].ders).toBe('Matematik')
    expect(z.hedefle.map((x) => x.ders)).toEqual(['Türkçe', 'Matematik']) // açık 13,33 ve 11,67
  })
})

describe('denemeKonuOnerisi', () => {
  const konular = [
    kn('m1', 'Matematik'), kn('m2', 'Matematik', 'calisiliyor'), kn('m3', 'Matematik', 'bitti'), kn('t1', 'Türkçe'),
    kn('f1', 'Fizik'), kn('m4', 'Matematik'), kn('m5', 'Matematik'), kn('m6', 'Matematik'),
  ]
  const oncelik = new Map([['m1', { puan: 1 }], ['m2', { puan: 5 }], ['m3', { puan: 9 }], ['m4', { puan: 4 }], ['m5', { puan: 3 }], ['m6', { puan: 2 }], ['t1', { puan: 7 }], ['f1', { puan: 8 }]])

  it('yanlış işaretlenenler önce, sonra zayıf dersin bitmemiş yüksek puanlıları; en fazla 5', () => {
    const d = dn('z', '2026-11-20', 'TYT', [['Türkçe', 30, 4, 6], ['Matematik', 8, 8, 24]], ['m1', 'm1', 't1'])
    const o = denemeKonuOnerisi(d, konular, oncelik)
    expect(o.length).toBe(5)
    expect(o.slice(0, 2).map((x) => x.konu.id)).toEqual(['m1', 't1'])
    expect(o[0].adet).toBe(2)
    expect(o.slice(2).map((x) => x.konu.id)).toEqual(['m2', 'm4', 'm5'])
    expect(o.some((x) => x.konu.id === 'm3')).toBe(false) // bitmiş konu zayıf listeden gelmez
  })
  it('işaret yoksa yalnızca zayıf dersten; kapalı konu elenir', () => {
    const d = dn('y', '2026-11-20', 'TYT', [['Türkçe', 30, 4, 6], ['Matematik', 8, 8, 24]])
    const o = denemeKonuOnerisi(d, konular, oncelik, ['Matematik'], (k) => k.id !== 'm2')
    expect(o.map((x) => x.konu.id)).toEqual(['m4', 'm5', 'm6', 'm1'])
    expect(o.every((x) => x.neden === 'zayif')).toBe(true)
  })
})
