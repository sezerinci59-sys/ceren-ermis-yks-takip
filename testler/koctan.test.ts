import { expect, test } from 'vitest'
import { bosSay } from '../src/lib/hesap'
import { koctanListesi } from '../src/lib/koctan'
import type { Istek, KocNotu } from '../src/lib/tipler'

const istek = (e: Partial<Istek> = {}): Istek => ({ id: 'i1', tarih: '2026-12-22T19:00:00Z', metin: 'x', durum: 'yeni', cevap: '', dosyalar: [], ...e })
const gordu = (metin: string): KocNotu => ({ id: 'g~i1', tarih: 't', hedef_tip: 'istek', hedef: 'i1', metin, okundu_tarihi: 't' })

test('cevapsız istek görünmez, cevap ya da sonuç görünür', () => {
  expect(koctanListesi({ Istekler: [istek()], KocNotlari: [] }, '2026-12-22')).toHaveLength(0)
  expect(koctanListesi({ Istekler: [istek({ cevap: 'Bakacağım' })], KocNotlari: [] }, '2026-12-22')[0].metin).toBe('Bakacağım')
  expect(koctanListesi({ Istekler: [istek({ durum: 'yapildi' })], KocNotlari: [] }, '2026-12-22')[0].metin).toBe('Yapıldı.')
})

test('görülen cevap okundu olur, koç değiştirince yeniden görünür', () => {
  const l = (cevap: string) => koctanListesi({ Istekler: [istek({ durum: 'olmaz', cevap })], KocNotlari: [gordu('olmaz|HAYIR')] }, '2026-12-22')
  expect(l('HAYIR\n')).toHaveLength(1)
  expect(l('HAYIR\n')[0].okundu).toBe(true)
  expect(l('Olabilir')[0].okundu).toBe(false)
})

test('boş sayısı: çözülen eksi doğru ve yanlış; sonuç girilmediyse yazılmaz', () => {
  expect(bosSay({ cozulen: 13, dogru: 7, yanlis: 5 })).toBe(1)
  expect(bosSay({ cozulen: 13, dogru: 3, yanlis: 1 })).toBe(9)
  expect(bosSay({ cozulen: 40, dogru: 0, yanlis: 0 })).toBe(0)
})
