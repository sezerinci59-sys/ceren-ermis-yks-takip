// Öğrenci telefonu: koçun gönderdiği linki açınca (#/baglan/<kod>) telefon bağlanır.
import { motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { SunucuHatasi } from '../lib/api'
import { baglan } from '../lib/depo'

export default function Baglan() {
  const kod = location.hash.replace(/^#\/baglan\//, '').split(/[/?]/)[0]
  const [hata, setHata] = useState('')
  const basladi = useRef(false)

  useEffect(() => {
    if (basladi.current) return
    basladi.current = true
    // Bağlanınca yönlendirmeyi App yapar (tanışma ya da Bugün); burada ikinci bir yönlendirme boş sayfaya yol açıyordu
    baglan(kod)
      .catch((e) => {
        const k = e instanceof SunucuHatasi ? e.kod : 'ag'
        setHata(k === 'ag'
          ? 'Sunucuya ulaşılamadı. İnternete bağlanınca linki tekrar aç.'
          : 'Bu link kullanılmış ya da süresi dolmuş. Koçundan yeni link iste.')
      })
  }, [kod])

  return (
    <div className="giris kareli">
      <motion.div className="giris-form" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 className="el giris-baslik">yks defteri</h1>
        <p className="giris-aciklama">{hata || 'Telefon bağlanıyor'}</p>
      </motion.div>
    </div>
  )
}
