import { expect, it } from 'vitest'
import { cihazAdi } from '../src/lib/girisKaydi'

it('cihaz adları', () => {
  expect(cihazAdi('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5)).toBe('iPhone')
  expect(cihazAdi('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('iPad') // iPadOS masaüstü gibi görünür
  expect(cihazAdi('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe('Bilgisayar')
  expect(cihazAdi('Mozilla/5.0 (Linux; Android 14; SM-X200) Safari', 5)).toBe('Android tablet')
  expect(cihazAdi('Mozilla/5.0 (Windows NT 10.0)', 0)).toBe('Bilgisayar')
})
