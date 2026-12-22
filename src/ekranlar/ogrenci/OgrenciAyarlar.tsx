// Öğrenci ayarları: tanışmayı tekrar aç, çıkış.

import { useNavigate } from 'react-router-dom'
import { Bas } from '../../bilesenler/ortak'
import { denemeModu } from '../../lib/api'
import { cikisYap, kaydet } from '../../lib/depo'
import { ayarSatiri } from '../../lib/hesap'
import '../../stiller/ogrenci-ayarlar.css'

export default function OgrenciAyarlar() {
  const git = useNavigate()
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

      <div className="bolum"><h2>Tanışma</h2></div>
      <div className="o-blok">
        <p className="kucuk">Kendini anlattığın ve konuları işaretlediğin ekranı baştan açar. Önceki işaretlerin durur.</p>
        <Bas className="o-baglanti" onClick={tanismaAc}>Tanışmayı tekrar aç</Bas>
      </div>

      <div className="bolum"><h2>Koçun ne görüyor</h2></div>
      <div className="o-blok">
        <p className="kucuk">Girdiğin her şeyi, uygulamaya ne zaman, hangi cihazdan girdiğini ve ne kadar açık tuttuğunu koçun görür.</p>
      </div>

      <div className="o-blok o-cikis">
        <Bas className="dugme sade" onClick={() => { void cikisYap() }}>Çıkış</Bas>
        {denemeModu && <p className="kucuk">Deneme modundasın: sunucu bağlı değil, veriler sadece bu cihazda duruyor.</p>}
      </div>
    </div>
  )
}
