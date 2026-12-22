// Koç ayarları: öğrencinin telefonunu PIN'siz bağlama ve koç PIN'ini değiştirme.
import { useState } from 'react'
import { toast } from 'sonner'
import { Bas } from '../../bilesenler/ortak'
import { baglantiLinki, kocPinDegistirIstek, ogrenciBaglantisiIstek, ogrenciCihazlariniCikarIstek, PIN_EN_AZ, SunucuHatasi } from '../../lib/api'
import { durumAl } from '../../lib/depo'
import { noktali, isoGun } from '../../lib/tarih'

const anahtar = () => durumAl().oturum?.anahtar || ''

export default function OgrenciTelefonu() {
  const [link, setLink] = useState<{ adres: string; bitis: number } | null>(null)
  const [bekliyor, setBekliyor] = useState(false)
  const [cikarOnay, setCikarOnay] = useState(false)
  const [eski, setEski] = useState('')
  const [yeni, setYeni] = useState('')

  async function linkUret() {
    setBekliyor(true)
    try {
      const b = await ogrenciBaglantisiIstek(anahtar())
      setLink({ adres: baglantiLinki(b.baglanti), bitis: b.bitis })
    } catch {
      toast('Link üretilemedi. İnternet bağlantını kontrol et.')
    } finally {
      setBekliyor(false)
    }
  }

  async function paylas() {
    if (!link) return
    const metin = `YKS defterin: bu linki telefonunda bir kez aç, uygulama kendiliğinden bağlanır. ${link.adres}`
    if (navigator.share) {
      try { await navigator.share({ text: metin }); return } catch { /* vazgeçildi */ }
    }
    await navigator.clipboard?.writeText(link.adres)
    toast('Link kopyalandı. WhatsApp\'tan Ceren\'e gönderebilirsin.')
  }

  async function cikar() {
    try {
      await ogrenciCihazlariniCikarIstek(anahtar())
      toast('Bağlı telefonlar çıkarıldı. Yeniden bağlamak için yeni link üret.')
    } catch {
      toast('Çıkarılamadı. İnternet bağlantını kontrol et.')
    }
    setCikarOnay(false)
  }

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
      <div className="bolum"><h2>Öğrenci telefonu</h2></div>
      <div className="ot-alan">
        <p className="kucuk">
          Ceren PIN girmez. Buradan tek kullanımlık bir link üret, WhatsApp'tan gönder; Ceren telefonunda bir kez açınca uygulama bağlanır ve bir yıl açık kalır.
          Link 7 gün geçerli ve sadece bir kez çalışır; başkasına giderse kullanılmadan önce yenisini üretmen yeterli.
        </p>
        {!link ? (
          <Bas className="dugme dolu" disabled={bekliyor} onClick={linkUret}>{bekliyor ? 'Üretiliyor' : 'Bağlantı linki üret'}</Bas>
        ) : (
          <div className="ot-link">
            <input readOnly value={link.adres} onFocus={(e) => e.target.select()} aria-label="Bağlantı linki" />
            <div className="ot-dugmeler">
              <Bas className="dugme dolu" onClick={paylas}>Gönder</Bas>
              <Bas className="dugme sade" onClick={linkUret}>Yeni link</Bas>
            </div>
            <p className="kucuk">Son geçerlilik: {noktali(isoGun(new Date(link.bitis)))}. Tek kullanımlık.</p>
          </div>
        )}
        <div className="ot-cikar">
          {!cikarOnay
            ? <Bas className="dugme sade" onClick={() => setCikarOnay(true)}>Bağlı telefonları çıkar</Bas>
            : <><span className="kucuk">Ceren'in telefonu çıkış yapar, yeni link gerekir.</span> <Bas className="dugme kirmizi" onClick={cikar}>Evet, çıkar</Bas> <Bas className="dugme sade" onClick={() => setCikarOnay(false)}>Vazgeç</Bas></>}
        </div>
      </div>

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
