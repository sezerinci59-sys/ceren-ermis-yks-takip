// Koç, Plan sayfası: öğrencinin programdaki değişiklik istekleri. Cevap yazılır, sonuç seçilir, görülüp görülmediği izlenir.
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Bas } from '../../../bilesenler/ortak'
import { kaydet, useVeri } from '../../../lib/depo'
import { cevapGoruldu } from '../../../lib/koctan'
import { planIstegi, planIstekAcik, planIstekYeri } from '../../../lib/planIstek'
import { bugun } from '../../../lib/tarih'
import type { Istek } from '../../../lib/tipler'

function AcikIstek({ i, git }: { i: Istek; git(i: Istek): void }) {
  const [cevap, setCevap] = useState(i.cevap)
  const bitir = (durum: 'yapildi' | 'olmaz') => {
    kaydet('Istekler', { id: i.id, durum, cevap: cevap.trim() })
    toast('Cevabın öğrencine gitti.')
  }
  return (
    <li>
      <p><b>Değişiklik isteği:</b> {i.metin}</p>
      <input className="pz-istek-cevap" value={cevap} onChange={(e) => setCevap(e.target.value)} placeholder="Cevap yaz (istersen)" aria-label="Öğrenciye cevap" />
      <span className="pz-istek-dugme">
        <Bas onClick={() => git(i)}>Düzenle</Bas>
        <Bas onClick={() => bitir('yapildi')}>Değiştirdim</Bas>
        <Bas onClick={() => bitir('olmaz')}>Olmaz</Bas>
      </span>
    </li>
  )
}

export default function PlanIstekleri({ git }: { git(i: Istek): void }) {
  const v = useVeri()
  const bugunStr = bugun()
  const hepsi = useMemo(() => v.Istekler.filter(planIstegi).sort((x, y) => (x.tarih < y.tarih ? -1 : 1)), [v.Istekler])
  const acik = hepsi.filter(planIstekAcik)
  // Cevaplananlar, istenen gün geçene kadar durur
  const biten = hepsi.filter((i) => !planIstekAcik(i) && planIstekYeri(i).tarih >= bugunStr)
  return (
    <>
      {acik.length > 0 && (
        <ul className="cizgili pz-istekler" aria-label="Değişiklik istekleri">
          {acik.map((i) => <AcikIstek key={i.id} i={i} git={git} />)}
        </ul>
      )}
      {biten.length > 0 && (
        <ul className="pz-biten kucuk" aria-label="Cevapladığın istekler">
          {biten.map((i) => (
            <li key={i.id}>
              {i.metin}. <b>{i.durum === 'yapildi' ? 'Değiştirdin' : 'Olmaz dedin'}{i.cevap.trim() ? `: ${i.cevap.trim()}` : ''}</b>,{' '}
              {cevapGoruldu(i, v.KocNotlari) ? <span className="fos yesil">gördü</span> : 'henüz görmedi'}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
