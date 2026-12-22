import { expect, it } from 'vitest'
import { sahteOrtamKur } from './sahte-google'

it('öğrenci PIN ve link olmadan girer; iki cihaz aynı oturumu paylaşır, çıkış diğerini kapatmaz', () => {
  const t = sahteOrtamKur(); t.hazir()
  const a = t.post({ islem: 'ogrenciAc' }), b = t.post({ islem: 'ogrenciAc' })
  expect(a.ok && a.rol === 'ogrenci').toBe(true)
  expect(b.anahtar).toBe(a.anahtar)
  t.post({ islem: 'cikis', anahtar: a.anahtar })
  expect(t.post({ islem: 'hepsi', anahtar: b.anahtar }).ok).toBe(true)
})

it('öğrenci girişi koç yetkisi vermez', () => {
  const t = sahteOrtamKur(); t.hazir()
  const { anahtar } = t.post({ islem: 'ogrenciAc' })
  expect(t.post({ islem: 'kocPinDegistir', anahtar, eski: 'x', yeni: 'yyyyyy' }).hata).toBe('yetki')
  expect(t.post({ islem: 'yaz', anahtar, degisiklikler: [{ tip: 'kaydet', sekme: 'Hedefler', satir: { id: 'h' } }] }).ok).toBe(false)
})

it('koç öğrencileri çıkarınca yeni oturum açılır', () => {
  const t = sahteOrtamKur(); const { koc } = t.hazir()
  const a = t.post({ islem: 'ogrenciAc' })
  t.post({ islem: 'ogrenciCihazlariniCikar', anahtar: koc })
  expect(t.post({ islem: 'hepsi', anahtar: a.anahtar }).ok).toBe(false)
  expect(t.post({ islem: 'ogrenciAc' }).ok).toBe(true)
})
