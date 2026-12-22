// Koç ayarları: öğrenci girişi bilgisi ve koç PIN'ini değiştirme.
import { useState } from 'react'
import { toast } from 'sonner'
import { Bas } from '../../bilesenler/ortak'
import { kocPinDegistirIstek, PIN_EN_AZ, SunucuHatasi } from '../../lib/api'
import { durumAl } from '../../lib/depo'

const anahtar = () => durumAl().oturum?.anahtar || ''

export default function OgrenciTelefonu() {
  const [eski, setEski] = useState('')
  const [yeni, setYeni] = useState('')

  async function pinDegistir(e: React.FormEvent) {
    e.preventDefault()
    if (yeni.length < PIN_EN_AZ) { toast('Yeni PIN en az 4 haneli olmalı.'); return }
    try {
      await kocPinDegistirIstek(anahtar(), eski, yeni)
      toast('PIN değişti. Diğer cihazlarda yeni PIN ile gir.')
      setEski(''); setYeni('')
    } catch (err) {
      toast(err instanceof SunucuHatasi && err.kod === 'pin' ? 'Şu anki PIN yanlış.' : 'PIN değiştirilemedi.')
    }
  }

  return (
    <>
      <div className="bolum"><h2>Öğrenci girişi</h2></div>
      <p className="kucuk">Ceren uygulamanın adresini açınca doğrudan girer; PIN ya da link gerekmez. Bütün cihazları aynı defteri görür.</p>

      <div className="bolum"><h2>Koç PIN'i</h2></div>
      <form className="ot-pin" onSubmit={pinDegistir}>
        <label><span className="kucuk">Şu anki PIN</span><input type="password" inputMode="numeric" autoComplete="current-password" value={eski} onChange={(e) => setEski(e.target.value)} /></label>
        <label><span className="kucuk">Yeni PIN (en az 4 hane)</span><input type="password" inputMode="numeric" autoComplete="new-password" value={yeni} onChange={(e) => setYeni(e.target.value)} /></label>
        <Bas type="submit" className="dugme sade" disabled={!eski || !yeni}>PIN'i değiştir</Bas>
      </form>
      <p className="kucuk ot-not">PIN'i unutursan: Apps Script'te <b>kocPiniSifirla</b> fonksiyonunu bir kez çalıştır, sonra koç sayfasından yeni PIN belirle.</p>
    </>
  )
}
