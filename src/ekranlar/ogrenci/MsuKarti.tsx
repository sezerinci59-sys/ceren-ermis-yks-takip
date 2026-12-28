// Bugün ekranında MSÜ başvuru hatırlatması: "Başvurdum" denene ya da süre bitene kadar durur.
import { toast } from 'sonner'
import { Bas } from '../../bilesenler/ortak'
import { coklu, useVeri } from '../../lib/depo'
import { useAyarlar } from '../../lib/hesap'
import { msuBasvurdu, msuBasvurdum, msuBasvuruSil, msuHatirlatma } from '../../lib/msu'
import '../../stiller/msu.css'

export default function MsuKarti({ bugun }: { bugun: string }) {
  const v = useVeri()
  const a = useAyarlar()
  const h = msuHatirlatma(a, bugun)
  if (!h || msuBasvurdu(v.KocNotlari, a)) return null
  const basvurdum = () => {
    coklu([msuBasvurdum(a)])
    toast('Kaydedildi, koçun görecek', { action: { label: 'Geri al', onClick: () => coklu([msuBasvuruSil(a)]) } })
  }
  return (
    <section className="msu-kart" aria-label="MSÜ başvurusu">
      <h2 className="el">{h.baslik}</h2>
      <p className="kucuk">{h.metin}</p>
      {h.acik && (
        <div className="msu-dugmeler">
          <a className="dugme sade" href="https://ais.osym.gov.tr" target="_blank" rel="noreferrer">ÖSYM sayfasını aç</a>
          <Bas className="dugme dolu" onClick={basvurdum}>Başvurdum</Bas>
        </div>
      )}
    </section>
  )
}
