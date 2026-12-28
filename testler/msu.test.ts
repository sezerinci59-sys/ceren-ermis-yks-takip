import { expect, test } from 'vitest'
import { VARSAYILAN_AYAR as a } from '../src/lib/hesap'
import { msuBasvurdu, msuBasvurdum, msuHatirlatma } from '../src/lib/msu'
import type { KocNotu } from '../src/lib/tipler'

test('hatırlatma: açılmadan bir hafta önce başlar, geç başvuru günü biter', () => {
  const b = (g: string) => msuHatirlatma(a, g)?.baslik ?? null
  expect(b('2027-01-05')).toBeNull()
  expect(b('2027-01-06')).toBe('MSÜ başvurusu 13 Ocak günü açılıyor')
  expect(b('2027-01-13')).toBe('MSÜ başvurusu açık')
  expect(msuHatirlatma(a, '2027-02-10')?.metin).toContain('bugün son gün')
  expect(msuHatirlatma(a, '2027-02-11')).toMatchObject({ baslik: 'MSÜ geç başvurusu 16 Şubat günü', acik: false })
  expect(msuHatirlatma(a, '2027-02-16')?.acik).toBe(true)
  expect(b('2027-02-17')).toBeNull()
})
test('başvurdum yanıtı bulunur', () => {
  expect(msuBasvurdu([], a)).toBeUndefined()
  expect(msuBasvurdu([msuBasvurdum(a).satir as unknown as KocNotu], a)?.id).toBe('ms~2027')
})
