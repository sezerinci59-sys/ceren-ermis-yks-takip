// Öğrenci ayarları: istek ve öneri, tanışmayı tekrar aç, çıkış.

import { motion } from 'motion/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Bas, YAY_YUMUSAK } from '../../bilesenler/ortak'
import { denemeModu } from '../../lib/api'
import { cikisYap, kaydet, useVeri, yeniId } from '../../lib/depo'
import { ayarSatiri } from '../../lib/hesap'
import { goreceli } from '../../lib/tarih'
import type { Istek } from '../../lib/tipler'
import '../../stiller/ogrenci-ayarlar.css'

function Durum({ i }: { i: Istek }) {
  if (i.durum === 'yapildi') return <span className="fos yesil">yapıldı</span>
  if (i.durum === 'olmaz') return <span>olmayacak</span>
  if (i.durum === 'okundu') return <span>okundu</span>
  return <span>gönderildi</span>
}

export default function OgrenciAyarlar() {
  const v = useVeri()
  const git = useNavigate()
  const [metin, setMetin] = useState('')
  const istekler = useMemo(() => [...v.Istekler].sort((x, y) => (x.tarih < y.tarih ? 1 : -1)), [v.Istekler])

  const gonder = () => {
    const m = metin.trim()
    if (!m) return
    kaydet('Istekler', { id: yeniId('i'), tarih: new Date().toISOString(), metin: m, durum: 'yeni', cevap: '' })
    setMetin('')
    toast('Gönderildi')
  }
  const tanismaAc = () => {
    kaydet('Ayarlar', ayarSatiri('tanisma_tamam', false))
    git('/tanisma')
  }

  return (
    <div className="sayfa o-ayar">
      <header className="ust kareli">
        <Bas className="o-geri" onClick={() => git('/')}>Bugün</Bas>
        <h1 className="baslik-el">Ayarlar</h1>
      </header>

      <div className="bolum"><h2>İstek ve öneri</h2></div>
      <div className="o-istek-form">
        <p className="kucuk">Uygulamada olmasını ya da değişmesini istediğin ne varsa yaz, koçun görür.</p>
        <textarea rows={3} value={metin} onChange={(e) => setMetin(e.target.value)} aria-label="İstek ya da öneri" placeholder="Örneğin sayaçta mola sesi olsun" />
        <Bas className="dugme dolu" disabled={!metin.trim()} onClick={gonder}>Gönder</Bas>
      </div>
      {istekler.length > 0 && (
        <ul className="cizgili o-istekler">
          {istekler.map((i) => (
            <motion.li key={i.id} layout="position" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={YAY_YUMUSAK}>
              <p>{i.metin}</p>
              <small className="kucuk"><span>{goreceli(i.tarih)}</span><Durum i={i} /></small>
              {i.cevap && <p className="o-cevap el">{i.cevap}</p>}
            </motion.li>
          ))}
        </ul>
      )}

      <div className="bolum"><h2>Tanışma</h2></div>
      <div className="o-blok">
        <p className="kucuk">Kendini anlattığın ve konuları işaretlediğin ekranı baştan açar. Önceki işaretlerin durur.</p>
        <Bas className="o-baglanti" onClick={tanismaAc}>Tanışmayı tekrar aç</Bas>
      </div>

      <div className="o-blok o-cikis">
        <Bas className="dugme sade" onClick={() => { void cikisYap() }}>Çıkış</Bas>
        {denemeModu && <p className="kucuk">Deneme modundasın: sunucu bağlı değil, veriler sadece bu cihazda duruyor.</p>}
      </div>
    </div>
  )
}
