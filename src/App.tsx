import { AnimatePresence, motion } from 'motion/react'
import { lazy, Suspense } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Bas, SenkronIsareti, YAY } from './bilesenler/ortak'
import Giris from './ekranlar/Giris'
import Bugun from './ekranlar/ogrenci/Bugun'
import KonuDetay from './ekranlar/ogrenci/KonuDetay'
import Konular from './ekranlar/ogrenci/Konular'
import OgrenciAyarlar from './ekranlar/ogrenci/OgrenciAyarlar'
import Sayac from './ekranlar/ogrenci/Sayac'
import Tanisma from './ekranlar/ogrenci/Tanisma'
import YanlisEkle from './ekranlar/ogrenci/YanlisEkle'
import { useDurum } from './lib/depo'
import { useAyarlar } from './lib/hesap'

// Koç paneli ve grafikler ayrı dosyada; telefonda ilk açılış hafif kalsın
const KocKabuk = lazy(() => import('./ekranlar/koc/KocKabuk'))
const Denemeler = lazy(() => import('./ekranlar/ogrenci/Denemeler'))

export default function App() {
  const d = useDurum()
  if (!d.hazir) return null
  if (!d.oturum) return <Giris />
  return (
    <>
      <SenkronIsareti />
      <Routes>
        <Route path="/koc/*" element={d.oturum.rol === 'koc' ? <Suspense fallback={null}><KocKabuk /></Suspense> : <Navigate to="/" replace />} />
        <Route path="/*" element={d.oturum.rol === 'koc' && !sessionStorage.getItem('koc-ogrenci-gorunumu') ? <Navigate to="/koc" replace /> : <OgrenciKabuk />} />
      </Routes>
    </>
  )
}

/** Öğrenci tarafı: sayfalar + alt menü. Sayfa geçişleri hafif kaymayla. */
function OgrenciKabuk() {
  const konum = useLocation()
  // Konu detayı kendi içinde paylaşılan öğe geçişi kullanır; anahtar ana sekmeye göre
  const anahtar = konum.pathname.split('/')[1] || 'bugun'
  const d = useDurum()
  const a = useAyarlar()
  const kocGorunumu = d.oturum?.rol === 'koc'
  // Tanışma bitmeden öğrenci başka ekrana geçemez (sunucudan ilk veri gelene kadar bekler)
  if (!kocGorunumu && !a.tanisma_tamam && d.sonTazeleme > 0 && anahtar !== 'tanisma') return <Navigate to="/tanisma" replace />
  return (
    <div className="ogrenci-kabuk">
      {kocGorunumu && (
        <button className="koc-don kucuk" onClick={() => { sessionStorage.removeItem('koc-ogrenci-gorunumu'); location.hash = '#/koc' }}>
          Koç paneline dön
        </button>
      )}
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.main
          key={anahtar}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ ...YAY, opacity: { duration: 0.15 } }}
        >
          <Routes location={konum}>
            <Route path="/" element={<Bugun />} />
            <Route path="/konular" element={<Konular />} />
            <Route path="/konular/:id" element={<KonuDetay />} />
            <Route path="/ekle" element={<YanlisEkle />} />
            <Route path="/denemeler" element={<Suspense fallback={null}><Denemeler /></Suspense>} />
            <Route path="/sayac" element={<Sayac />} />
            <Route path="/tanisma" element={<Tanisma />} />
            <Route path="/ayarlar" element={<OgrenciAyarlar />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      {anahtar !== 'sayac' && anahtar !== 'tanisma' && <AltMenu />}
    </div>
  )
}

const SEKMELER = [
  { yol: '/', ad: 'Bugün' },
  { yol: '/konular', ad: 'Konular' },
  null, // ortadaki ekle düğmesi
  { yol: '/denemeler', ad: 'Denemeler' },
  { yol: '/sayac', ad: 'Sayaç' },
]

function AltMenu() {
  const git = useNavigate()
  const konum = useLocation()
  return (
    <nav className="alt-menu" aria-label="Ana menü">
      {SEKMELER.map((s) =>
        s ? (
          <NavLink key={s.yol} to={s.yol} end={s.yol === '/'} className={({ isActive }) => (isActive || (s.yol === '/konular' && konum.pathname.startsWith('/konular')) ? 'aktif' : '')}>
            {({ isActive }) => (
              <>
                {s.ad}
                {(isActive || (s.yol === '/konular' && konum.pathname.startsWith('/konular'))) && (
                  <motion.span layoutId="alt-menu-cizgi" className="alt-menu-cizgi" transition={YAY} />
                )}
              </>
            )}
          </NavLink>
        ) : (
          <Bas key="ekle" className="alt-menu-ekle" aria-label="Yanlış ekle" onClick={() => git('/ekle')}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>
          </Bas>
        ),
      )}
    </nav>
  )
}
