import { motion, useAnimate } from 'motion/react'
import { useState } from 'react'
import { Bas } from '../bilesenler/ortak'
import { DENEME_PIN, denemeModu, SunucuHatasi } from '../lib/api'
import { girisYap, titret } from '../lib/depo'

const HATALAR: Record<string, string> = {
  pin: 'PIN yanlış.',
  cok_deneme: 'Çok fazla deneme oldu. 10 dakika sonra tekrar dene.',
  ag: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.',
}

export default function Giris() {
  const [pin, setPin] = useState('')
  const [hata, setHata] = useState('')
  const [bekliyor, setBekliyor] = useState(false)
  const [kapsam, sars] = useAnimate()
  const kocGirisi = location.hash.startsWith('#/koc')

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
        <input
          id="pin"
          type="password"
          inputMode="numeric"
          autoComplete="current-password"
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          autoFocus
        />
        <p className="giris-hata" role="alert">{hata}</p>
        <Bas type="submit" className="dugme dolu" disabled={!pin || bekliyor}>
          {bekliyor ? 'Giriliyor' : 'Gir'}
        </Bas>
        {denemeModu && (
          <p className="kucuk giris-not">
            Deneme modu: sunucu bağlı değil, veriler sadece bu cihazda kalır. {kocGirisi ? `Koç PIN'i ${DENEME_PIN.koc}.` : `Öğrenci PIN'i ${DENEME_PIN.ogrenci}.`}
          </p>
        )}
      </motion.form>
    </div>
  )
}
