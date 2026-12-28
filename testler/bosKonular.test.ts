import { expect, test } from 'vitest'
import { bosDenemeler, bosYaniti, bosYanitla, sorulacakBos } from '../src/lib/bosKonular'
import { oncelikHesapla, VARSAYILAN_AYAR } from '../src/lib/hesap'
import { veriDuzelt } from '../src/lib/sema'
import { gorevNotu, izinGunu } from '../src/lib/program'
import type { Calisma, KocNotu, PlanBlok } from '../src/lib/tipler'

const is = (id: string, tarih: string, ek: Partial<PlanBlok> = {}): PlanBlok => ({ id, tarih, baslangic_saati: '10:00', bitis_saati: '13:00', konu_id: '', serbest_gorev: 'AYT sayısal denemesi (matematik)', tip: 'deneme', hedef_soru: 0, durum: 'yapildi', yayinlandi: true, yayin_tarihi: '', sira: 1, ...ek })
const c = (id: string, plan_id: string, tarih: string, cozulen: number, dogru: number, yanlis: number): Calisma => ({ id, tarih, konu_id: '', plan_id, tip: 'deneme', sure_dk: 0, cozulen, dogru, yanlis, bos: 0, not: '' })
const v = { Plan: [is('a', '2026-12-23'), is('b', '2026-12-25', { serbest_gorev: 'TYT sayısal denemesi (matematik ve fen)' }), is('d', '2026-12-30')], Calismalar: [c('1', 'a', '2026-12-23', 40, 12, 3), c('2', 'b', '2026-12-25', 40, 27, 4), c('3', 'd', '2026-12-30', 40, 20, 5)], Denemeler: [], KocNotlari: [] as KocNotu[] }

test('yalnız boşlu AYT matematik denemesi sorulur; yanıtlanınca sıradakine geçer', () => {
  expect(bosDenemeler(v).map((x) => [x.anahtar, x.bos])).toEqual([['d', 15], ['a', 25]])
  expect(sorulacakBos(v, '2026-12-28')?.anahtar).toBe('a')
  expect(sorulacakBos(v, '2026-12-30')?.anahtar).toBe('d')
  const y = { ...v, KocNotlari: [bosYanitla('d', [{ k: 'k109', n: 4 }]).satir as unknown as KocNotu, bosYanitla('a', []).satir as unknown as KocNotu] }
  expect(sorulacakBos(y, '2026-12-30')).toBeUndefined()
  expect(bosYaniti(y, 'd')).toEqual([{ k: 'k109', n: 4 }])
  expect(bosYaniti(y, 'a')).toEqual([])
  expect(sorulacakBos(v, '2027-02-01')).toBeUndefined()
})

test('aynı deneme yeniden girilirse son sayı geçer, boşu kalmadıysa sorulmaz', () => {
  expect(bosDenemeler({ ...v, Calismalar: [...v.Calismalar, c('4', 'a', '2026-12-23', 15, 12, 3)] }).map((x) => x.anahtar)).toEqual(['d'])
})

test('izin: iki yanı dolu boş gün ve işsiz pazar; işi olan pazar izin değil', () => {
  const p = [is('1', '2026-12-31'), is('2', '2027-01-02')]
  expect(izinGunu(p, '2027-01-01')).toBe(true)
  expect(izinGunu(p, '2027-01-03')).toBe(true)
  expect(izinGunu([...p, is('3', '2027-01-03')], '2027-01-03')).toBe(false)
  expect(izinGunu([is('1', '2026-12-31')], '2027-01-01')).toBe(false)
  expect(izinGunu([...p, is('x-d', '2027-01-01')], '2027-01-01')).toBe(true)
})

test('koç notu yalnız koçun yazdığıdır', () => {
  expect(gorevNotu(is('1', '2027-01-02', { konu_id: 'k1', tip: 'soru', serbest_gorev: 'Önce videoyu izle' }))).toBe('Önce videoyu izle')
  expect(gorevNotu(is('1', '2027-01-02', { konu_id: 'k1', tip: 'soru', serbest_gorev: 'Paragraf çalışması' }))).toBe('')
})

test('karta yazılan boşlar konunun önceliğini yükseltir; kapatılan, eskiyen ve yazılmayan etkilemez', () => {
  const K = ['k109', 'k110', 'k111'].map((id) => ({ id, sinav: 'AYT', ders: 'AYT Matematik', konu: id, sira: 1, ortalama_soru: 2, durum: 'baslanmadi', koc_agirlik_carpani: 1, seviye: -1 }))
  const hesapla = (yanit: { k: string; n: number }[] | null, gun = '2026-12-28') =>
    oncelikHesapla(veriDuzelt({ ...v, Konular: K, KocNotlari: yanit ? [bosYanitla('a', yanit).satir] : [] } as never), VARSAYILAN_AYAR, gun)
  const once = hesapla(null), sonra = hesapla([{ k: 'k109', n: 4 }, { k: 'k110', n: 12 }])
  expect(once.get('k109')!.deneme).toBe(1)
  expect(sonra.get('k109')!.deneme).toBeCloseTo(1.6)
  expect(sonra.get('k109')!.puan).toBeCloseTo(once.get('k109')!.puan * 1.6)
  expect(sonra.get('k110')!.deneme).toBe(2) // üst sınır
  expect(sonra.get('k111')).toEqual(once.get('k111'))
  expect(hesapla([])).toEqual(once)
  expect(hesapla([{ k: 'k109', n: 4 }], '2027-03-15').get('k109')!.deneme).toBe(1) // 60 günden eski
})
