import { expect, it } from 'vitest'
import { sunucuPini } from '../src/lib/api'

it('kısa PIN sunucunun 6 karakter sınırını geçer, uzun PIN değişmez', () => {
  expect(sunucuPini('0000').length).toBeGreaterThanOrEqual(6)
  expect(sunucuPini('0000')).toBe(sunucuPini('0000'))
  expect(sunucuPini('0000')).not.toBe(sunucuPini('0001'))
  expect(sunucuPini('123456')).toBe('123456')
})
