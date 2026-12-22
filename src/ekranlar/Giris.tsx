import { motion, useAnimate } from 'motion/react'
import { useEffect, useState } from 'react'
import { Bas } from '../bilesenler/ortak'
import { DENEME_PIN, denemeModu, durumIstek, PIN_EN_AZ, SunucuHatasi } from '../lib/api'
import { girisYap, kocPinBelirle, ogrenciAc, titret } from '../lib/depo'

const HATALAR: Record<string, string> = {
  pin: 'PIN yanlış.',
  cok_deneme: 'Çok fazla yanlış deneme oldu. 10 dakika sonra tekrar dene.',
  ag: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.',
  pin_kisa: 'PIN en az 4 haneli olmalı.',
  pin_var: 'Koç PIN\'i zaten belirlenmiş. PIN ile giriş yap.',
  sure_doldu: 'PIN belirleme süresi doldu. Apps Script\'te kocPiniSifirla fonksiyonunu çalıştır.',
}

/**
 * Giriş:
 * - Öğrenci PIN ya da link kullanmaz; adresi açınca girer.
 * - Koç #/koc adresinden PIN ile girer; PIN hiç belirlenmemişse burada bir kez belirler.
 * - Deneme modunda (sunucu bağlı değil) eskisi gibi deneme PIN'leri çalışır.
 */
export default function Giris() {
  const kocGirisi = location.hash.startsWith('#/koc')
  const [pinYok, setPinYok] = useState<boolean | null>(denemeModu ? false : null)

  useEffect(() => {
    if (denemeModu || !kocGirisi) return
    durumIstek().then((d) => setPinYok(!d.kocPinVar)).catch(() => setPinYok(false))
  }, [kocGirisi])

  if (!denemeModu && !kocGirisi) return <OgrenciAcilis />
  if (pinYok === null) return <div className="giris kareli" />
  return pinYok ? <PinBelirle /> : <PinGiris kocGirisi={kocGirisi} />
}

let aciliyor = false

/** Öğrenci: adresi açınca kendiliğinden girer. İnternet yoksa tekrar deneme düğmesi çıkar. */
function OgrenciAcilis() {
  const [hata, setHata] = useState(false)
  function ac() {
    if (aciliyor) return
    aciliyor = true
    setHata(false)
    ogrenciAc().catch(() => setHata(true)).finally(() => { aciliyor = false })
  }
  useEffect(ac, [])
  return (
    <div className="giris kareli">
      <div className="giris-form">
        <h1 className="el giris-baslik">yks defteri</h1>
        <p className="giris-aciklama">{hata ? 'Şu an açılamadı. İnternetini kontrol edip tekrar dene. Yazdıkların bu cihazda duruyor.' : 'Açılıyor'}</p>
        {hata && <Bas className="dugme dolu" onClick={ac}>Tekrar dene</Bas>}
      </div>
    </div>
  )
}

function PinGiris({ kocGirisi }: { kocGirisi: boolean }) {
  const [pin, setPin] = useState('')
  const [hata, setHata] = useState('')
  const [bekliyor, setBekliyor] = useState(false)
  const [kapsam, sars] = useAnimate()

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    if (!pin || bekliyor) return
    setBekliyor(true)
    setHata('')
    try {
      await girisYap(pin.trim())
    } catch (err) {
      const kod = err instanceof SunucuHatasi ? err.kod : 'ag'
      setHata(HATALAR[kod] || 'Bir şeyler ters gitti. Tekrar dene.')
      titret([10, 40, 10])
      sars(kapsam.current, { x: [0, -8, 7, -4, 0] }, { duration: 0.32 })
      setPin('')
    } finally {
      setBekliyor(false)
    }
  }

  return (
    <div className="giris kareli">
      <motion.form ref={kapsam} onSubmit={gonder} className="giris-form" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="el giris-baslik">yks defteri</h1>
        <p className="kucuk">{kocGirisi ? 'Koç girişi' : 'Ceren Ermiş'}</p>
        <label className="giris-etiket" htmlFor="pin">PIN</label>
        <input id="pin" type="password" inputMode="numeric" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value)} autoFocus />
        <p className="giris-hata" role="alert">{hata}</p>
        <Bas type="submit" className="dugme dolu" disabled={!pin || bekliyor}>{bekliyor ? 'Giriliyor' : 'Gir'}</Bas>
        {denemeModu && (
          <p className="kucuk giris-not">
            Deneme modu: sunucu bağlı değil, veriler sadece bu cihazda kalır. {kocGirisi ? `Koç PIN'i ${DENEME_PIN.koc}.` : `Öğrenci PIN'i ${DENEME_PIN.ogrenci}.`}
          </p>
        )}
      </motion.form>
    </div>
  )
}

function PinBelirle() {
  const [pin, setPin] = useState('')
  const [tekrar, setTekrar] = useState('')
  const [hata, setHata] = useState('')
  const [bekliyor, setBekliyor] = useState(false)

  async function gonder(e: React.FormEvent) {
    e.preventDefault()
    if (pin.length < PIN_EN_AZ) { setHata(HATALAR.pin_kisa); return }
    if (pin !== tekrar) { setHata('İki PIN aynı değil.'); return }
    setBekliyor(true)
    setHata('')
    try {
      await kocPinBelirle(pin)
    } catch (err) {
      setHata(HATALAR[err instanceof SunucuHatasi ? err.kod : 'ag'] || 'PIN belirlenemedi.')
    } finally {
      setBekliyor(false)
    }
  }

  return (
    <div className="giris kareli">
      <motion.form onSubmit={gonder} className="giris-form" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="el giris-baslik">yks defteri</h1>
        <p className="kucuk">İlk kurulum: koç PIN'ini belirle. Bunu bir kez yaparsın; sonra bu PIN ile girersin.</p>
        <label className="giris-etiket" htmlFor="pin">Yeni PIN (en az 4 hane)</label>
        <input id="pin" type="password" inputMode="numeric" autoComplete="new-password" value={pin} onChange={(e) => setPin(e.target.value)} autoFocus />
        <label className="giris-etiket" htmlFor="pin2">PIN'i tekrar yaz</label>
        <input id="pin2" type="password" inputMode="numeric" autoComplete="new-password" value={tekrar} onChange={(e) => setTekrar(e.target.value)} />
        <p className="giris-hata" role="alert">{hata}</p>
        <Bas type="submit" className="dugme dolu" disabled={!pin || !tekrar || bekliyor}>{bekliyor ? 'Kaydediliyor' : 'PIN\'i kaydet ve gir'}</Bas>
      </motion.form>
    </div>
  )
}
