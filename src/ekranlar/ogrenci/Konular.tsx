// Konular: ders ders gruplu liste. İmza anı: konuyu kaydırarak ya da uzun basarak bitirmek.

import { motion, useAnimationControls, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { memo, useCallback, useLayoutEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { Bas, Damga, YAY, YAY_YUMUSAK } from '../../bilesenler/ortak'
import { kaydet, titret, useVeri } from '../../lib/depo'
import { acikKonu, konuBittiGuncelleme, konuIlerleme, tekrarZamaniGeldi, useAyarlar, type Ayarlar } from '../../lib/hesap'
import { aramaMetni, bugun, gunEkle, noktali } from '../../lib/tarih'
import type { Calisma, Konu, KonuDurum, Sinav } from '../../lib/tipler'
import '../../stiller/konular.css'
import '../../stiller/videolar.css'

export const DURUM_YAZI: Record<KonuDurum, string> = {
  baslanmadi: 'başlanmadı',
  calisiliyor: 'çalışılıyor',
  bitti: 'bitti',
  tekrarda: 'tekrarda',
}

export const bittiMi = (k: Konu) => k.durum === 'bitti' || k.durum === 'tekrarda'

/** Konuyu bitirir: titreşim, kayıt, bildirim ve "Geri al". Liste ve detay ortak kullanır. */
export function konuyuBitir(k: Konu, ayarlar: Ayarlar) {
  const g = konuBittiGuncelleme(ayarlar)
  const eski = { durum: k.durum, bitis_tarihi: k.bitis_tarihi, tekrar_asamasi: k.tekrar_asamasi, sonraki_tekrar: k.sonraki_tekrar }
  titret(18)
  kaydet('Konular', { id: k.id, ...g })
  toast(`${k.konu} bitti. İlk tekrar ${noktali(g.sonraki_tekrar || '')}`, {
    action: { label: 'Geri al', onClick: () => kaydet('Konular', { id: k.id, ...eski }) },
  })
}

/* ---------- Ekran durumu (sekme değişince kaybolmasın) ---------- */

const SINAV_ANAHTAR = 'konular-sinav'
const kapaliGruplar = new Set<string>()
let sonKaydirma = 0

function sinavOku(): Sinav {
  try { return sessionStorage.getItem(SINAV_ANAHTAR) === 'AYT' ? 'AYT' : 'TYT' } catch { return 'TYT' }
}

type Filtre = 'hepsi' | 'bitmeyen' | 'tekrar'
const FILTRELER: { id: Filtre; ad: string }[] = [
  { id: 'hepsi', ad: 'Hepsi' },
  { id: 'bitmeyen', ad: 'Bitmeyenler' },
  { id: 'tekrar', ad: 'Tekrarda' },
]

const BITIR_ESIK = -90
const UZUN_BASMA_MS = 450

/* ---------- Konu satırı ---------- */

interface SatirProps {
  k: Konu
  ilerleme: number
  yanlis: number
  onBitir: (k: Konu) => void
  onAc: (id: string) => void
}

const KonuSatir = memo(function KonuSatir({ k, ilerleme, yanlis, onBitir, onAc }: SatirProps) {
  const bitti = bittiMi(k)
  const tekrar = tekrarZamaniGeldi(k.sonraki_tekrar)
  const azHareket = useReducedMotion()
  const x = useMotionValue(0)
  const ipucu = useTransform(x, [-120, -40, 0], [1, 0.35, 0])
  const kontrol = useAnimationControls()
  const [basiliyor, setBasiliyor] = useState(false)
  const [taze, setTaze] = useState(false)
  const zaman = useRef<number | undefined>(undefined)
  const baslangic = useRef({ x: 0, y: 0 })
  const yutulan = useRef(false) // kaydırma ya da uzun basma sonrası dokunuşu say(ma)

  const iptal = useCallback(() => {
    window.clearTimeout(zaman.current)
    setBasiliyor(false)
  }, [])

  const tetikle = useCallback(() => {
    yutulan.current = true
    setTaze(true)
    onBitir(k)
    if (!azHareket) {
      // Damga basılırken satır 1-2px aşağı "çarpar"
      window.setTimeout(() => { void kontrol.start({ y: [0, 2.5, -1, 0], transition: { duration: 0.3, ease: 'easeOut' } }) }, 90)
    }
  }, [k, onBitir, azHareket, kontrol])

  const basinca = (e: ReactPointerEvent) => {
    yutulan.current = false
    if (bitti) return
    baslangic.current = { x: e.clientX, y: e.clientY }
    setBasiliyor(true)
    window.clearTimeout(zaman.current)
    zaman.current = window.setTimeout(() => { setBasiliyor(false); tetikle() }, UZUN_BASMA_MS)
  }

  const hareketEdince = (e: ReactPointerEvent) => {
    if (!basiliyor) return
    if (Math.abs(e.clientX - baslangic.current.x) > 8 || Math.abs(e.clientY - baslangic.current.y) > 8) iptal()
  }

  return (
    <li className="konu-li">
      {!bitti && (
        <motion.div className="konu-ipucu" style={{ opacity: ipucu }} aria-hidden>
          <span>Bitti</span>
        </motion.div>
      )}
      <motion.div
        className="konu-satir"
        role="link"
        tabIndex={0}
        style={{ x }}
        drag={bitti ? false : 'x'}
        dragDirectionLock
        dragConstraints={{ left: -140, right: 0 }}
        dragElastic={{ left: 0.1, right: 0 }}
        dragSnapToOrigin
        dragTransition={{ bounceStiffness: 600, bounceDamping: 30 }}
        animate={{ scale: basiliyor && !azHareket ? 0.975 : 1 }}
        transition={YAY}
        onPointerDown={basinca}
        onPointerMove={hareketEdince}
        onPointerUp={iptal}
        onPointerCancel={iptal}
        onPointerLeave={iptal}
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={() => { yutulan.current = true; iptal() }}
        onDragEnd={(_, bilgi) => { if (!bitti && bilgi.offset.x < BITIR_ESIK) tetikle() }}
        onTap={() => { if (!yutulan.current) onAc(k.id) }}
        onKeyDown={(e) => { if (e.key === 'Enter') onAc(k.id) }}
      >
        <motion.div className="konu-ic" animate={kontrol}>
          <div className="konu-sol">
            <span className="konu-ad">
              {bitti && (
                <motion.span
                  className="konu-ad-fos"
                  aria-hidden
                  initial={taze && !azHareket ? { scaleX: 0 } : false}
                  animate={{ scaleX: 1 }}
                  transition={{ ...YAY_YUMUSAK, delay: taze ? 0.12 : 0 }}
                >
                  <span className="fos yesil">{k.konu}</span>
                </motion.span>
              )}
              <motion.span layoutId={`konu-${k.id}`} className="konu-ad-metin">{k.konu}</motion.span>
            </span>
            <span className="konu-cizgi" aria-hidden>
              <span style={{ transform: `scaleX(${ilerleme})` }} />
            </span>
            {(yanlis > 0 || tekrar) && (
              <span className="konu-etiketler">
                {yanlis > 0 && <span className="fos kirmizi">{yanlis} yanlış</span>}
                {tekrar && <span className="fos sari">tekrar zamanı</span>}
              </span>
            )}
          </div>
          <span className="konu-durum">{DURUM_YAZI[k.durum]}</span>
          <Damga goster={bitti} animasyonlu={taze} className="konu-damga" />
        </motion.div>
        <motion.span
          className="konu-dolum"
          aria-hidden
          initial={false}
          animate={{ scaleX: basiliyor ? 1 : 0 }}
          transition={basiliyor ? { duration: UZUN_BASMA_MS / 1000, ease: 'linear' } : { duration: 0.12 }}
        />
      </motion.div>
    </li>
  )
})

/* ---------- Ekran ---------- */

interface Grup { ders: string; konular: Konu[]; toplam: number; biten: number }

export default function Konular() {
  const v = useVeri()
  const ayarlar = useAyarlar()
  const git = useNavigate()
  const azHareket = useReducedMotion()
  const [sinav, setSinav] = useState<Sinav>(sinavOku)
  const [ara, setAra] = useState('')
  const [filtre, setFiltre] = useState<Filtre>('hepsi')
  const [, yenile] = useState(0)
  const ilkCizim = useRef(true)

  useLayoutEffect(() => {
    window.scrollTo(0, sonKaydirma)
    ilkCizim.current = false
  }, [])

  const sinavSec = (s: Sinav) => {
    setSinav(s)
    try { sessionStorage.setItem(SINAV_ANAHTAR, s) } catch { /* özel mod */ }
  }

  const calismaGrup = useMemo(() => {
    const m = new Map<string, Calisma[]>()
    for (const c of v.Calismalar) {
      const l = m.get(c.konu_id)
      if (l) l.push(c); else m.set(c.konu_id, [c])
    }
    return m
  }, [v.Calismalar])

  const yanlisSayi = useMemo(() => {
    const sinir = gunEkle(bugun(), -30)
    const m = new Map<string, number>()
    for (const y of v.Yanlislar) {
      if (!y.cozuldu && y.tarih >= sinir) m.set(y.konu_id, (m.get(y.konu_id) || 0) + 1)
    }
    return m
  }, [v.Yanlislar])

  // Ders sırası: konu listesindeki ilk görülme sırası
  const gruplar = useMemo<Grup[]>(() => {
    const sira: string[] = []
    const harita = new Map<string, Konu[]>()
    for (const k of v.Konular) {
      if (k.sinav !== sinav || !acikKonu(k, ayarlar)) continue
      const l = harita.get(k.ders)
      if (l) l.push(k)
      else { harita.set(k.ders, [k]); sira.push(k.ders) }
    }
    return sira.map((ders) => {
      const konular = harita.get(ders)!.slice().sort((a, b) => a.sira - b.sira)
      return { ders, konular, toplam: konular.length, biten: konular.filter(bittiMi).length }
    })
  }, [v.Konular, ayarlar, sinav])

  const toplam = gruplar.reduce((t, g) => t + g.toplam, 0)
  const biten = gruplar.reduce((t, g) => t + g.biten, 0)

  const arama = aramaMetni(ara.trim())
  const suzuluyor = arama !== '' || filtre !== 'hepsi'

  const gorunen = useMemo(() => {
    return gruplar
      .map((g) => ({
        ...g,
        konular: g.konular.filter((k) => {
          if (filtre === 'bitmeyen' && bittiMi(k)) return false
          if (filtre === 'tekrar' && !(k.durum === 'tekrarda' || tekrarZamaniGeldi(k.sonraki_tekrar))) return false
          if (arama && !aramaMetni(k.konu).includes(arama) && !aramaMetni(g.ders).includes(arama)) return false
          return true
        }),
      }))
      .filter((g) => g.konular.length > 0)
  }, [gruplar, filtre, arama])

  const bitir = useCallback((k: Konu) => konuyuBitir(k, ayarlar), [ayarlar])
  const ac = useCallback((id: string) => {
    sonKaydirma = window.scrollY
    git(`/konular/${id}`)
  }, [git])

  const katla = (ders: string) => {
    const anahtar = `${sinav}|${ders}`
    if (kapaliGruplar.has(anahtar)) kapaliGruplar.delete(anahtar); else kapaliGruplar.add(anahtar)
    yenile((n) => n + 1)
  }

  return (
    <div className="sayfa konu-sayfa">
      <header className="kareli konu-ust">
        <Bas className="video-link" onClick={() => git('/videolar')}>videolar</Bas>
        <h1 className="baslik-el konu-baslik">Konular</h1>
        <div className="konu-sinav" role="group" aria-label="Sınav">
          {(['TYT', 'AYT'] as Sinav[]).map((s) => (
            <Bas key={s} className="konu-sinav-dugme" aria-pressed={sinav === s} onClick={() => sinavSec(s)}>
              {s}
              {sinav === s && <motion.span layoutId="konu-sinav-cizgi" className="konu-sinav-cizgi" transition={YAY} />}
            </Bas>
          ))}
        </div>
      </header>

      <div className="konu-ozet">
        <p>
          <span className="el konu-ozet-sayi">{sinav}: {biten} / {toplam}</span> konu bitti
        </p>
        <div className="konu-ince" aria-hidden>
          <motion.span initial={false} animate={{ scaleX: toplam ? biten / toplam : 0 }} transition={YAY_YUMUSAK} />
        </div>
      </div>

      <div className="konu-ara">
        <input
          name="konu-ara"
          type="search"
          inputMode="search"
          autoComplete="off"
          placeholder="Konu ara"
          aria-label="Konu ara"
          value={ara}
          onChange={(e) => setAra(e.target.value)}
        />
        <div className="secim" role="group" aria-label="Filtre">
          {FILTRELER.map((f) => (
            <button key={f.id} aria-pressed={filtre === f.id} onClick={() => setFiltre(f.id)}>{f.ad}</button>
          ))}
        </div>
      </div>

      {gorunen.length === 0 && (
        <p className="konu-bos kucuk">
          {toplam === 0 ? 'Konular yükleniyor.' : 'Bu aramaya uyan konu yok.'}
        </p>
      )}

      {gorunen.map((g) => {
        const kapali = !suzuluyor && kapaliGruplar.has(`${sinav}|${g.ders}`)
        return (
          <motion.section key={g.ders} className="konu-grup" layout={azHareket ? false : 'position'} transition={YAY}>
            <Bas className="konu-grup-baslik" aria-expanded={!kapali} onClick={() => katla(g.ders)}>
              <h2 className="el">{g.ders}</h2>
              <span className="konu-grup-sayi">
                {g.biten} / {g.toplam}
                <svg className="konu-ok" data-acik={!kapali} width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M3 4.5l3 3 3-3" />
                </svg>
              </span>
            </Bas>
            {!kapali && (
              <motion.ul
                className="cizgili konu-liste"
                initial={ilkCizim.current ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={YAY_YUMUSAK}
              >
                {g.konular.map((k) => (
                  <KonuSatir
                    key={k.id}
                    k={k}
                    ilerleme={konuIlerleme(k, calismaGrup.get(k.id) || [])}
                    yanlis={yanlisSayi.get(k.id) || 0}
                    onBitir={bitir}
                    onAc={ac}
                  />
                ))}
              </motion.ul>
            )}
          </motion.section>
        )
      })}
    </div>
  )
}
