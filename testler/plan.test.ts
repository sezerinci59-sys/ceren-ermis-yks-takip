// Plan oluşturucu, gün sonu ceza/aktarma, Pazar taslağı
import { describe, expect, it } from 'vitest'
import konular from '../src/veri/konular.json'
import { gunSonuDegisiklikleri } from '../src/lib/devir'
import { oncelikHesapla, VARSAYILAN_AYAR } from '../src/lib/hesap'
import { pazarTaslagi } from '../src/lib/otoplan'
import { haftaOlustur } from '../src/lib/plan'
import { veriDuzelt } from '../src/lib/sema'
import type { PlanBlok } from '../src/lib/tipler'

const K = (konular as Record<string, unknown>[]).map((k) => ({ ...k, durum: 'baslanmadi' }))
const veri = (ek: Record<string, unknown[]> = {}) => veriDuzelt({ Konular: K, ...ek } as never)
const P = (id: string, tarih: string, b: string, e: string, durum = 'bekliyor', yayin = '2026-12-01', tip = 'konu') =>
  ({ id, tarih, baslangic_saati: b, bitis_saati: e, konu_id: 'k001', tip, durum, yayinlandi: true, yayin_tarihi: yayin })

describe('haftayı oluştur', () => {
  const v = veri()
  const bloklar = haftaOlustur(v, VARSAYILAN_AYAR, oncelikHesapla(v, VARSAYILAN_AYAR, '2026-12-06'), { haftaBasi: '2026-12-07', bugun: '2026-12-07' })
  const gunler = [...new Set(bloklar.map((b) => b.tarih))]
  const konu = (b: PlanBlok) => v.Konular.find((k) => k.id === b.konu_id)
  it('her açık günde matematik ve paragraf var', () => {
    for (const g of gunler) {
      const gb = bloklar.filter((b) => b.tarih === g)
      expect(gb.some((b) => /Matematik|Geometri/.test(konu(b)?.ders ?? '')), g).toBe(true)
      expect(gb.some((b) => /paragraf/i.test(konu(b)?.konu ?? '')), g).toBe(true)
    }
  })
  it('her gece video bloğu var', () => {
    for (const g of gunler) expect(bloklar.some((b) => b.tarih === g && b.tip === 'video' && b.baslangic_saati === '21:30'), g).toBe(true)
  })
  it('haftada 1 TYT + 1 AYT deneme ve analiz', () => {
    expect(bloklar.filter((b) => b.tip === 'deneme').length).toBe(2)
    expect(bloklar.filter((b) => b.tip === 'analiz').length).toBe(2)
  })
  it('taslak olarak çıkar, aynı gün aynı konu iki kez yok', () => {
    expect(bloklar.every((b) => !b.yayinlandi)).toBe(true)
    for (const g of gunler) {
      const ids = bloklar.filter((b) => b.tarih === g && b.konu_id && b.tip !== 'video').map((b) => b.konu_id)
      expect(new Set(ids).size, g).toBe(ids.length)
    }
  })
  it('geçmiş günlere plan yazılmaz', () => {
    const ortadan = haftaOlustur(v, VARSAYILAN_AYAR, oncelikHesapla(v, VARSAYILAN_AYAR), { haftaBasi: '2026-12-07', bugun: '2026-12-09' })
    expect(ortadan.some((b) => b.tarih < '2026-12-09')).toBe(false)
  })
})

describe('gün sonu ceza ve aktarma', () => {
  it('geç yayınlanan geçmiş blok cezasız ve aktarılmaz', () => {
    const d = gunSonuDegisiklikleri(veri({ Plan: [P('a', '2026-12-03', '09:00', '09:50', 'bekliyor', '2026-12-06')] }), '2026-12-06')
    expect(d.filter((x) => x.sekme === 'Cezalar')).toHaveLength(0)
    expect(d.filter((x) => String(x.satir.id).endsWith('-d'))).toHaveLength(0)
  })
  it('yapılmayan blok ceza alır ve ertesi güne aktarılır; ikinci çalıştırmada değişiklik yok', () => {
    const v = veri({ Plan: [P('b', '2026-12-05', '10:00', '11:00')] })
    const d = gunSonuDegisiklikleri(v, '2026-12-06')
    expect(d.find((x) => x.sekme === 'Cezalar')?.satir).toMatchObject({ id: 'z-b', dk: 60, puan: 1 })
    expect(d.find((x) => x.satir.id === 'b-d')?.satir).toMatchObject({ tarih: '2026-12-06', durum: 'bekliyor' })
    const sonra = veri({
      Plan: [{ ...P('b', '2026-12-05', '10:00', '11:00'), durum: 'atlandi' }, d.find((x) => x.satir.id === 'b-d')!.satir],
      Cezalar: [d.find((x) => x.sekme === 'Cezalar')!.satir],
    })
    expect(gunSonuDegisiklikleri(sonra, '2026-12-06')).toHaveLength(0)
  })
  it('aktarılmış blok tekrar aktarılmaz (çığ yok)', () => {
    const d = gunSonuDegisiklikleri(veri({ Plan: [P('x-d', '2026-12-05', '17:00', '17:50')] }), '2026-12-06')
    expect(d.filter((x) => x.sekme === 'Cezalar')).toHaveLength(1)
    expect(d.some((x) => String(x.satir.id).endsWith('-d-d'))).toBe(false)
  })
  it('aktarılan bloklar çakışmaz ve gece bloğundan önce biter', () => {
    const p: unknown[] = []
    for (let i = 0; i < 9; i++) p.push(P('b' + i, '2026-12-05', `${String(9 + i).padStart(2, '0')}:00`, `${String(9 + i).padStart(2, '0')}:50`))
    for (let i = 0; i < 8; i++) p.push(P('t' + i, '2026-12-06', `${String(9 + i).padStart(2, '0')}:00`, `${String(9 + i).padStart(2, '0')}:50`))
    p.push(P('g', '2026-12-06', '21:30', '23:00', 'bekliyor', '2026-12-01', 'video'))
    const d = gunSonuDegisiklikleri(veri({ Plan: p }), '2026-12-06')
    const kopya = d.filter((x) => String(x.satir.id).endsWith('-d')).map((x) => x.satir as unknown as PlanBlok)
    expect(kopya).toHaveLength(9)
    const hepsi = [...(p as PlanBlok[]).filter((b) => b.tarih >= '2026-12-06'), ...kopya]
    for (const x of hepsi) for (const y of hepsi) {
      if (x !== y && x.tarih === y.tarih) expect(x.baslangic_saati < y.bitis_saati && y.baslangic_saati < x.bitis_saati, `${x.id}/${y.id}`).toBe(false)
    }
    for (const k of kopya.filter((b) => b.tarih === '2026-12-06')) expect(k.bitis_saati <= '21:30').toBe(true)
  })
})

describe('Pazar taslağı', () => {
  it('sadece Pazar, yayınlanmamış, sabit kimlikli', () => {
    const a = pazarTaslagi(veri(), '2026-12-13')
    expect(a.filter((x) => x.sekme === 'Plan').length).toBeGreaterThan(30)
    expect(a.some((x) => x.sekme === 'Plan' && x.satir.yayinlandi)).toBe(false)
    expect(JSON.stringify(a)).toBe(JSON.stringify(pazarTaslagi(veri(), '2026-12-13')))
    expect(pazarTaslagi(veri(), '2026-12-14')).toHaveLength(0)
  })
  it('koç silmişse (işaret varsa) yeniden üretmez', () => {
    expect(pazarTaslagi(veri({ Ayarlar: [{ anahtar: 'oto_taslak_2026-12-14', deger: 'true' }] }), '2026-12-13')).toHaveLength(0)
  })
})
