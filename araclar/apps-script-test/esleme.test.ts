import { expect, it } from 'vitest'
import { sahteOrtamKur } from './sahte-google'

const yaz = (sekme: string, satir: object) => ({ islem: 'yaz', degisiklikler: [{ tip: 'kaydet', sekme, satir }] })

it('her yazmada sürüm artar; giriş süresi kaydı artırmaz', () => {
  const t = sahteOrtamKur(); const { ogrenci, koc } = t.hazir()
  const s0 = t.post({ islem: 'surum', anahtar: koc }).surum
  expect(t.post({ ...yaz('Calismalar', { id: 'c1' }), anahtar: ogrenci }).surum).toBe(s0 + 1)
  expect(t.post({ ...yaz('Girisler', { id: 'g1', sure_dk: 3 }), anahtar: ogrenci }).surum).toBe(s0 + 1)
  expect(t.post({ islem: 'surum', anahtar: koc }).surum).toBe(s0 + 1)
  t.onbellek.clear() // önbellek düşse de sürüm geri gitmez
  expect(t.post({ islem: 'surum', anahtar: koc }).surum).toBe(s0 + 1)
})

it('giriş kayıtlarını sadece koç görür', () => {
  const t = sahteOrtamKur(); const { ogrenci, koc } = t.hazir()
  t.post({ ...yaz('Girisler', { id: 'g1', cihaz: 'iPad' }), anahtar: ogrenci })
  expect(t.post({ islem: 'hepsi', anahtar: ogrenci }).veri.Girisler).toHaveLength(0)
  expect(t.post({ islem: 'hepsi', anahtar: koc }).veri.Girisler).toHaveLength(1)
})

it('eski tablo, kod güncellenince kurulum çalıştırılmadan yeni sekme ve sütunlara kavuşur; veri durur', () => {
  const t = sahteOrtamKur(); const { ogrenci, koc } = t.hazir()
  t.post({ ...yaz('Istekler', { id: 'i1', metin: 'eski' }), anahtar: ogrenci })
  const tablo = t.tablo() as unknown as { deleteSheet: (s: unknown) => void; getSheetByName: (a: string) => unknown }
  tablo.deleteSheet(tablo.getSheetByName('Girisler'))
  t.ozellikler.delete('SEMA_SURUMU'); t.ozellikler.delete('KLASOR_ISTEKLER')
  expect(t.post({ ...yaz('Girisler', { id: 'g1' }), anahtar: ogrenci }).ok).toBe(true)
  const v = t.post({ islem: 'hepsi', anahtar: koc }).veri
  expect(v.Girisler).toHaveLength(1)
  expect(v.Istekler[0].metin).toBe('eski')
  expect(t.post({ islem: 'yukle', anahtar: ogrenci, klasor: 'istekler', ad: 'a.jpg', mime: 'image/jpeg', base64: 'AAAA' }).ok).toBe(true)
})
