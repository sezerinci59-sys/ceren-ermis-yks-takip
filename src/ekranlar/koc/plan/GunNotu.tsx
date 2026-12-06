// Gün görünümünde o güne bırakılan koç notu.
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { Bas } from '../../../bilesenler/ortak'
import { kaydet, useVeri, yeniId } from '../../../lib/depo'
import { goreceli } from '../../../lib/tarih'
import { okunduYazi } from './ortak'

export default function GunNotu({ tarih }: { tarih: string }) {
  const v = useVeri()
  const [metin, setMetin] = useState('')
  const notlar = useMemo(
    () => v.KocNotlari.filter((n) => n.hedef_tip === 'gun' && n.hedef === tarih).sort((x, y) => y.tarih.localeCompare(x.tarih)),
    [v.KocNotlari, tarih],
  )
  const yaz = () => {
    const m = metin.trim()
    if (!m) return
    kaydet('KocNotlari', { id: yeniId('n'), tarih: new Date().toISOString(), hedef_tip: 'gun', hedef: tarih, metin: m, okundu_tarihi: '' })
    setMetin('')
    toast('Not bırakıldı.')
  }
  return (
    <aside className="pz-gun-notu">
      <div className="bolum" style={{ margin: '0 0 10px' }}><h2>Gün notu</h2></div>
      <textarea
        rows={4}
        value={metin}
        onChange={(e) => setMetin(e.target.value)}
        placeholder="Bu güne öğrenciye not yaz"
        aria-label="Gün notu"
        onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) yaz() }}
      />
      <Bas className="dugme dolu" disabled={!metin.trim()} onClick={yaz}>Notu bırak</Bas>
      <ul className="cizgili pz-not-liste">
        {notlar.map((n) => (
          <li key={n.id}>
            <p>{n.metin}</p>
            <small className="kucuk">{goreceli(n.tarih)}, {n.okundu_tarihi ? <span className="fos yesil">{okunduYazi(n.okundu_tarihi)}</span> : 'okunmadı'}</small>
          </li>
        ))}
        {!notlar.length && <li className="kucuk pz-bos">Bu güne henüz not yok.</li>}
      </ul>
    </aside>
  )
}
