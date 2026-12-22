import '@fontsource/fraunces/400.css'
import '@fontsource/fraunces/600.css'
import '@fontsource/ibm-plex-sans/400.css'
import '@fontsource/ibm-plex-sans/500.css'
import './stiller/temel.css'
import './stiller/bilesenler.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import { MotionConfig } from 'motion/react'
import App from './App'
import { baslat, tazelemeKuraliEkle } from './lib/depo'
import { gunSonuDegisiklikleri } from './lib/devir'
import { pazarTaslagi } from './lib/otoplan'
import { girisKaydiBaslat } from './lib/girisKaydi'

// Gün sonu: yapılmayan bloklara ceza, bekleyenleri ertesi güne aktar
tazelemeKuraliEkle((v) => gunSonuDegisiklikleri(v))
// Pazar: gelecek hafta boşsa taslak hafta (yayınlamak koçta)
tazelemeKuraliEkle((v) => pazarTaslagi(v))
baslat()
girisKaydiBaslat()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <App />
      </HashRouter>
      <Toaster position="top-center" visibleToasts={3} gap={6} offset={14} />
    </MotionConfig>
  </StrictMode>,
)
