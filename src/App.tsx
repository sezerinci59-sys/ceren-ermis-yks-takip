import { AnimatePresence, motion } from 'motion/react'
import { lazy, memo, Suspense } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Bas, SenkronIsareti, YAY } from './bilesenler/ortak'
import Baglan from './ekranlar/Baglan'
import Giris from './ekranlar/Giris'
import Bugun from './ekranlar/ogrenci/Bugun'
import { durumAl, useDurum } from './lib/depo'
import { useAyarlar } from './lib/hesap'

// Koç paneli ve grafikler ayrı dosyada; telefonda ilk açılış hafif kalsın
const KocKabuk = lazy(() => import('./ekranlar/koc/KocKabuk'))
const Denemeler = lazy(() => import('./ekranlar/ogrenci/Denemeler'))

// Bugün dışındaki öğrenci ekranları ayrı dosyalarda: telefonda ilk açılış hızlı olsun.
// Açılıştan sonra boşta kalınca hepsi arka planda yüklenir; sekme geçişinde bekleme olmaz.
const yukleyiciler = {
  Program: () => import('./ekranlar/ogrenci/Program'),
  Konular: () => import('./ekranlar/ogrenci/Konular'),
  KonuDetay: () => import('./ekranlar/ogrenci/KonuDetay'),
  YanlisEkle: () => import('./ekranlar/ogrenci/YanlisEkle'),
  Sayac: () => import('./ekranlar/ogrenci/Sayac'),
  Tanisma: () => import('./ekranlar/ogrenci/Tanisma'),
  Gelistirme: () => import('./ekranlar/ogrenci/Gelistirme'),
  OgrenciAyarlar: () => import('./ekranlar/ogrenci/OgrenciAyarlar'),
  Denemeler: () => import('./ekranlar/ogrenci/Denemeler'),
  Videolar: () => import('./ekranlar/ogrenci/Videolar'),
}
const Program = lazy(yukleyiciler.Program)
const Konular = lazy(yukleyiciler.Konular)
const KonuDetay = lazy(yukleyiciler.KonuDetay)
const YanlisEkle = lazy(yukleyiciler.YanlisEkle)
const Sayac = lazy(yukleyiciler.Sayac)
const Tanisma = lazy(yukleyiciler.Tanisma)
const Gelistirme = lazy(yukleyiciler.Gelistirme)
const OgrenciAyarlar = lazy(yukleyiciler.OgrenciAyarlar)
const Videolar = lazy(yukleyiciler.Videolar)

if (typeof window !== 'undefined') {
  // Giriş yapılmamışsa ön yükleme yok; grafik kütüphanesi (Denemeler) sadece açılınca iner
  const onYukle = () => {
    if (!durumAl().oturum && location.hash.startsWith('#/koc')) return
    Object.entries(yukleyiciler).forEach(([ad, f]) => { if (ad !== 'Denemeler') f().catch(() => {}) })
  }
  const ric = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback
  window.addEventListener('load', () => (ric ? ric(onYukle, { timeout: 3000 }) : setTimeout(onYukle, 1500)))
}

export default function App() {
  const d = useDurum()
  // Adres değişince (ör. uygulama açıkken bağlantı linki açıldı) yeniden çizilsin
  const konum = useLocation()
  if (!d.hazir) return null
  if (!d.oturum) return konum.pathname.startsWith('/baglan/') ? <Baglan key={konum.pathname} /> : <Giris key={konum.pathname.startsWith('/koc') ? 'koc' : 'ogr'} />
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
  if (!kocGorunumu && !a.tanisma_tamam && d.sonTazeleme > 0 && anahtar !== 'tanisma') return <Navigate key={konum.key} to="/tanisma" replace />
  return (
    <div className={`ogrenci-kabuk ${anahtar === 'program' ? 'genis' : ''}`}>
      {kocGorunumu && (
        <button className="koc-don kucuk" onClick={() => { sessionStorage.removeItem('koc-ogrenci-gorunumu'); location.hash = '#/koc' }}>
          Koç paneline dön
        </button>
      )}
      <SayfaAlani konum={konum} anahtar={anahtar} />
      {anahtar !== 'sayac' && anahtar !== 'tanisma' && <AltMenu />}
    </div>
  )
}

/** Sayfa alanı bellekli: durum (senkron vb.) her değiştiğinde kabuk yeniden çizilse de sayfa ağacı yeniden çizilmez.
 *  Yoksa AnimatePresence her seferinde yeni bir varlık bağlamı üretip içindeki bütün motion öğelerini (konu satırları dahil) yeniden çizdiriyor. */
const SayfaAlani = memo(function SayfaAlani({ konum, anahtar }: { konum: ReturnType<typeof useLocation>; anahtar: string }) {
  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.main
        key={anahtar}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        transition={{ ...YAY, opacity: { duration: 0.15 } }}
      >
        <Suspense fallback={null}>
        <Routes location={konum}>
          <Route path="/" element={<Bugun />} />
          <Route path="/program" element={<Program />} />
          <Route path="/konular" element={<Konular />} />
          <Route path="/konular/:id" element={<KonuDetay />} />
          <Route path="/ekle" element={<YanlisEkle />} />
          <Route path="/denemeler" element={<Suspense fallback={null}><Denemeler /></Suspense>} />
          <Route path="/sayac" element={<Sayac />} />
          <Route path="/tanisma" element={<Tanisma />} />
          <Route path="/videolar" element={<Videolar />} />
          <Route path="/gelistirme" element={<Gelistirme />} />
          <Route path="/ayarlar" element={<OgrenciAyarlar />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
      </motion.main>
    </AnimatePresence>
  )
})

const SEKMELER = [
  { yol: '/', ad: 'Bugün' },
  { yol: '/program', ad: 'Program' },
  { yol: '/konular', ad: 'Konular' },
  null, // ortadaki ekle düğmesi
  { yol: '/denemeler', ad: 'Denemeler' },
  { yol: '/sayac', ad: 'Sayaç' },
  { yol: '/gelistirme', ad: 'Geliştir' },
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
