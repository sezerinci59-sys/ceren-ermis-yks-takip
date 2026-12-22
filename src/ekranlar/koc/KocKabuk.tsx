// Koç paneli kabuğu: bilgisayar öncelikli, solda menü, sağda sayfa.
import '../../stiller/koc.css'
import { motion } from 'motion/react'
import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { YAY } from '../../bilesenler/ortak'
import { cikisYap, useDurum } from '../../lib/depo'
import { denemeModu } from '../../lib/api'
import DenemeHedef from './DenemeHedef'
import Girisler from './Girisler'
import Istekler from './Istekler'
import Kaynaklar from './Kaynaklar'
import KonuHaritasi from './KonuHaritasi'
import Notlar from './Notlar'
import { planIstegi, planIstekAcik } from '../../lib/planIstek'
import Oncelik from './Oncelik'
import Ozet from './Ozet'
import PlanDuzenleyici from './PlanDuzenleyici'
import Yanlislar from './Yanlislar'
import Ayarlar from './Ayarlar'

const MENU = [
  { yol: '', ad: 'Haftalık özet' },
  { yol: 'plan', ad: 'Plan' },
  { yol: 'yanlislar', ad: 'Yanlışlar' },
  { yol: 'konular', ad: 'Konu haritası' },
  { yol: 'oncelik', ad: 'Öncelik ayarı' },
  { yol: 'denemeler', ad: 'Denemeler ve hedef' },
  { yol: 'notlar', ad: 'Notlar' },
  { yol: 'kaynaklar', ad: 'Kaynaklar' },
  { yol: 'girisler', ad: 'Girişler' },
  { yol: 'istekler', ad: 'Geliştirme' },
  { yol: 'ayarlar', ad: 'Ayarlar' },
]

export default function KocKabuk() {
  const d = useDurum()
  const okunmamisYanlis = d.veri.Yanlislar.filter((y) => !y.cozuldu && !y.koc_yorumu).length
  const yeniIstek = d.veri.Istekler.filter((i) => i.durum === 'yeni' && !planIstegi(i)).length
  const planIstekleri = d.veri.Istekler.filter(planIstekAcik).length
  return (
    <div className="koc">
      <aside className="koc-menu">
        <div className="koc-logo">
          <span className="el">yks defteri</span>
          <small className="kucuk">koç paneli{denemeModu ? ', deneme modu' : ''}</small>
        </div>
        <nav>
          {MENU.map((m) => (
            <NavLink key={m.yol} to={`/koc/${m.yol}`} end={m.yol === ''} className={({ isActive }) => (isActive ? 'aktif' : '')}>
              {({ isActive }) => (
                <>
                  {isActive && <motion.span layoutId="koc-menu-isaret" className="koc-menu-isaret" transition={YAY} />}
                  <span>{m.ad}</span>
                  {m.yol === 'yanlislar' && okunmamisYanlis > 0 && <span className="koc-menu-sayi">{okunmamisYanlis}</span>}
                  {m.yol === 'plan' && planIstekleri > 0 && <span className="koc-menu-sayi">{planIstekleri}</span>}
                  {m.yol === 'istekler' && yeniIstek > 0 && <span className="koc-menu-sayi">{yeniIstek}</span>}
                </>
              )}
            </NavLink>
          ))}
        </nav>
        <div className="koc-menu-alt">
          <button className="kucuk" onClick={() => { sessionStorage.setItem('koc-ogrenci-gorunumu', '1'); location.hash = '#/' }}>Öğrenci ekranını gör</button>
          <button className="kucuk" onClick={cikisYap}>Çıkış</button>
        </div>
      </aside>
      <main className="koc-icerik">
        <Routes>
          <Route index element={<Ozet />} />
          <Route path="plan" element={<PlanDuzenleyici />} />
          <Route path="yanlislar" element={<Yanlislar />} />
          <Route path="konular" element={<KonuHaritasi />} />
          <Route path="oncelik" element={<Oncelik />} />
          <Route path="denemeler" element={<DenemeHedef />} />
          <Route path="notlar" element={<Notlar />} />
          <Route path="kaynaklar" element={<Kaynaklar />} />
          <Route path="istekler" element={<Istekler />} />
          <Route path="girisler" element={<Girisler />} />
          <Route path="ayarlar" element={<Ayarlar />} />
          <Route path="*" element={<Navigate to="/koc" replace />} />
        </Routes>
      </main>
    </div>
  )
}
