import { expect, test } from 'vitest'
import { degistir, guncelPlan, silmeyiBeklet, yayinla } from '../src/lib/bekleyen'
import type { Degisiklik, PlanBlok } from '../src/lib/tipler'

const is = (id: string, ek: Partial<PlanBlok> = {}): PlanBlok => ({ id, tarih: '2027-01-04', baslangic_saati: '14:00', bitis_saati: '16:00', konu_id: 'k1', serbest_gorev: '', tip: 'konu', hedef_soru: 40, durum: 'bekliyor', yayinlandi: true, yayin_tarihi: '', sira: 1, ...ek })
const uygula = (plan: PlanBlok[], d: Degisiklik[]) => {
  const m = new Map(plan.map((b) => [b.id, b]))
  for (const x of d) { const id = String(x.satir.id); if (x.tip === 'sil') m.delete(id); else m.set(id, { ...m.get(id), ...x.satir } as PlanBlok) }
  return [...m.values()]
}

test('değişiklik yayınlanana kadar asıl iş aynı kalır, sonra geçer; öğrencinin işareti korunur', () => {
  let p = [is('o1'), is('o2')]
  p = uygula(p, degistir(p, { ...p[0], konu_id: 'k9' }))
  expect(p.filter((b) => b.yayinlandi).map((b) => b.konu_id)).toEqual(['k1', 'k1'])
  expect(guncelPlan(p, true)[0]).toMatchObject({ id: 'o1', konu_id: 'k9', yayinlandi: false })
  expect(guncelPlan(p)).toHaveLength(2)
  p = uygula(p, [{ tip: 'kaydet', sekme: 'Plan', satir: { id: 'o1', durum: 'yapildi' } }])
  p = uygula(p, yayinla(p, p.filter((b) => !b.yayinlandi)))
  expect(p).toHaveLength(2)
  expect(p[0]).toMatchObject({ id: 'o1', konu_id: 'k9', durum: 'yapildi', yayinlandi: true })
})

test('eski hâline dönen değişiklik kalkar, silme yayınlanınca iş gider', () => {
  let p = [is('o1'), is('o2')]
  p = uygula(p, degistir(p, { ...p[0], hedef_soru: 10 }))
  p = uygula(p, degistir(p, is('o1')))
  expect(p).toHaveLength(2)
  p = uygula(p, silmeyiBeklet(p, p[0]))
  expect(guncelPlan(p).map((b) => b.id)).toEqual(['o2'])
  p = uygula(p, yayinla(p, p.filter((b) => !b.yayinlandi)))
  expect(p.map((b) => b.id)).toEqual(['o2'])
})
