// Öğrencinin uygulamayı ne zaman, hangi cihazdan, ne kadar açık tuttuğunu kaydeder (koç panelinde "Girişler").
// Sadece ekran açıkken geçen süre sayılır. Koçun kendi girişleri kaydedilmez.
import { durumAl, kaydet, yeniId } from './depo'

const ARA_MS = 5 * 60_000 // bundan uzun ara verilirse yeni giriş sayılır
const KAYIT_MS = 60_000

export function cihazAdi(ua: string, dokunma: number): string {
  if (/iPhone/.test(ua)) return 'iPhone'
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && dokunma > 1)) return 'iPad'
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android telefon' : 'Android tablet'
  return 'Bilgisayar'
}

function cihazKimligi(): string {
  let k = localStorage.getItem('yks-cihaz')
  if (!k) { k = yeniId('ch'); localStorage.setItem('yks-cihaz', k) }
  return k
}

export function girisKaydiBaslat() {
  let giris: { id: string; baslangic: string; ms: number } | null = null
  let son = 0 // en son sayılan an
  let sonKayit = 0

  function isle(zorla = false) {
    const d = durumAl()
    if (d.oturum?.rol !== 'ogrenci' || d.surum === null) return
    const simdi = Date.now()
    if (!giris || simdi - son > ARA_MS) {
      giris = { id: yeniId('g'), baslangic: new Date(simdi).toISOString(), ms: 0 }
      zorla = true
    } else giris.ms += simdi - son
    son = simdi
    if (!zorla && simdi - sonKayit < KAYIT_MS) return
    sonKayit = simdi
    kaydet('Girisler', {
      id: giris.id, cihaz_id: cihazKimligi(), cihaz: cihazAdi(navigator.userAgent, navigator.maxTouchPoints),
      baslangic: giris.baslangic, bitis: new Date(simdi).toISOString(), sure_dk: Math.round(giris.ms / 6000) / 10,
    })
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') { if (giris) isle(true) }
    else if (giris && Date.now() - son <= ARA_MS) son = Date.now() // kapalı geçen süre sayılmaz
  })
  setInterval(() => { if (document.visibilityState === 'visible') isle() }, 5000)
}
