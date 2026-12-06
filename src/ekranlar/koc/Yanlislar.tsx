// Koç paneli: yanlışlar galerisi. Süzgeç, ızgara, büyük görünüm (← → ile gezinme), koç yorumu ve çözüldü işareti.

import { AnimatePresence, motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Bas, YAY, YAY_YUMUSAK } from '../../bilesenler/ortak'
import { EkBuyuk, EkKucuk } from '../../bilesenler/EkOnizleme'
import { kaydet, useVeri } from '../../lib/depo'
import { bugun, gunEkle, noktali, trSirala } from '../../lib/tarih'
import type { Ek, Konu, Yanlis } from '../../lib/tipler'
import '../../stiller/koc-yanlislar.css'

const SAYFA = 60
const SEBEPLER = ['bilgi eksiği', 'dikkatsizlik', 'süre', 'yanlış okuma']

type Aralik = 'hepsi' | '7' | '30'
type DurumF = 'hepsi' | 'cozulmedi' | 'cozuldu'

interface Suzgec {
  sinav: '' | 'TYT' | 'AYT'
  ders: string
  konu: string
  sebep: string // '' hepsi, 'belirtilmemiş' ya da sebep adı
  aralik: Aralik
  durum: DurumF
}

const BOS_SUZGEC: Suzgec = { sinav: '', ders: '', konu: '', sebep: '', aralik: 'hepsi', durum: 'hepsi' }

const kapakEk = (y: Yanlis): Ek | undefined => y.dosyalar.find((e) => e.tip === 'foto') || y.dosyalar[0]

/* ---------- Ekran ---------- */

export default function Yanlislar() {
  const v = useVeri()
  const [params, setParams] = useSearchParams()
  const paramKonu = params.get('konu') || ''
  const [f, setF] = useState<Suzgec>({ ...BOS_SUZGEC, konu: paramKonu })
  const [goster, setGoster] = useState(SAYFA)
  const [dizi, setDizi] = useState<string[] | null>(null) // büyük görünüm açıkken sabit sıra
  const [aktifId, setAktifId] = useState<string | null>(null)
  const [ilkId, setIlkId] = useState<string | null>(null)
  const odakGeri = useRef<HTMLElement | null>(null)

  const konular = useMemo(() => new Map(v.Konular.map((k) => [k.id, k])), [v.Konular])

  // Adres çubuğundaki konu değişirse süzgece yansıt (konu açıldığında ders de seçilir)
  useEffect(() => {
    setF((o) => {
      if (o.konu === paramKonu && (!paramKonu || o.ders)) return o
      const k = konular.get(paramKonu)
      return { ...o, konu: paramKonu, ders: paramKonu ? k?.ders || o.ders : o.ders, sinav: paramKonu ? k?.sinav || o.sinav : o.sinav }
    })
  }, [paramKonu, konular])

  const guncelle = (p: Partial<Suzgec>) => {
    setGoster(SAYFA)
    setF((o) => ({ ...o, ...p }))
    if ('konu' in p) setParams(p.konu ? { konu: p.konu } : {}, { replace: true })
  }

  /* Seçenekler */
  const konuIdleri = useMemo(() => new Set(v.Yanlislar.map((y) => y.konu_id)), [v.Yanlislar])
  const dersler = useMemo(() => {
    const s = new Set<string>()
    for (const k of v.Konular) if (!f.sinav || k.sinav === f.sinav) s.add(k.ders)
    return [...s].sort(trSirala)
  }, [v.Konular, f.sinav])
  const konuSecenek = useMemo(() => {
    const liste = v.Konular.filter((k) => (!f.sinav || k.sinav === f.sinav) && (f.ders ? k.ders === f.ders : konuIdleri.has(k.id) || k.id === f.konu))
    return liste.sort((a, b) => a.sira - b.sira || trSirala(a.konu, b.konu))
  }, [v.Konular, f.sinav, f.ders, f.konu, konuIdleri])

  /* Süzülmüş liste: yeni -> eski */
  const liste = useMemo(() => {
    const bas = f.aralik === 'hepsi' ? '' : gunEkle(bugun(), -(Number(f.aralik) - 1))
    const sirali = v.Yanlislar.map((y, i) => ({ y, i }))
      .filter(({ y }) => {
        const k = konular.get(y.konu_id)
        if (f.sinav && k?.sinav !== f.sinav) return false
        if (f.ders && k?.ders !== f.ders) return false
        if (f.konu && y.konu_id !== f.konu) return false
        if (f.sebep && (y.sebep || 'belirtilmemiş') !== f.sebep) return false
        if (bas && y.tarih.slice(0, 10) < bas) return false
        if (f.durum === 'cozuldu' && !y.cozuldu) return false
        if (f.durum === 'cozulmedi' && y.cozuldu) return false
        return true
      })
      .sort((a, b) => (a.y.tarih < b.y.tarih ? 1 : a.y.tarih > b.y.tarih ? -1 : b.i - a.i))
    return sirali.map((x) => x.y)
  }, [v.Yanlislar, konular, f])

  const yanlisMap = useMemo(() => new Map(v.Yanlislar.map((y) => [y.id, y])), [v.Yanlislar])
  const aktif = aktifId ? yanlisMap.get(aktifId) || null : null
  const indeks = dizi && aktifId ? dizi.indexOf(aktifId) : -1

  /* Büyük görünüm */
  const ac = (y: Yanlis, e?: React.MouseEvent) => {
    odakGeri.current = (e?.currentTarget as HTMLElement) || (document.activeElement as HTMLElement)
    setDizi(liste.map((x) => x.id))
    setAktifId(y.id)
    setIlkId(y.id)
  }
  const kapat = useCallback(() => {
    setAktifId(null)
    setTimeout(() => { odakGeri.current?.focus?.({ preventScroll: true }); setDizi(null) }, 320)
  }, [])
  const git = useCallback((yon: 1 | -1) => {
    if (!dizi || !aktifId) return
    const i = dizi.indexOf(aktifId) + yon
    if (i < 0 || i >= dizi.length) return
    setAktifId(dizi[i])
    if (i >= goster) setGoster((g) => Math.max(g, i + 1))
    requestAnimationFrame(() => document.querySelector(`[data-yid="${dizi[i]}"]`)?.scrollIntoView({ block: 'nearest' }))
  }, [dizi, aktifId, goster])

  useEffect(() => {
    if (!aktifId) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); kapat(); return }
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      const el = e.target as HTMLElement
      if (el.closest('textarea, input, select, [contenteditable="true"]')) return
      e.preventDefault()
      git(e.key === 'ArrowRight' ? 1 : -1)
    }
    window.addEventListener('keydown', onKey)
    const eski = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = eski }
  }, [aktifId, kapat, git])

  const gorunen = liste.slice(0, goster)
  const suzgecVar = JSON.stringify(f) !== JSON.stringify(BOS_SUZGEC)

  return (
    <div className="koc-sayfa yg">
      <div className="koc-baslik">
        <h1>Yanlışlar</h1>
        <span className="yg-sayac" aria-live="polite">{liste.length} yanlış</span>
      </div>

      <div className="yg-suzgec">
        <div className="yg-alan">
          <span className="kucuk">Sınav</span>
          <div className="secim">
            {(['', 'TYT', 'AYT'] as const).map((s) => (
              <button key={s} aria-pressed={f.sinav === s} onClick={() => guncelle({ sinav: s, ders: '', konu: '' })}>{s || 'hepsi'}</button>
            ))}
          </div>
        </div>
        <label className="yg-alan">
          <span className="kucuk">Ders</span>
          <select value={f.ders} onChange={(e) => guncelle({ ders: e.target.value, konu: '' })}>
            <option value="">hepsi</option>
            {dersler.map((d) => <option key={d} value={d}>{d}</option>)}
          </select>
        </label>
        <label className="yg-alan yg-genis">
          <span className="kucuk">Konu</span>
          <select value={f.konu} onChange={(e) => guncelle({ konu: e.target.value })}>
            <option value="">{f.ders ? 'hepsi' : 'hepsi (yanlışı olanlar)'}</option>
            {konuSecenek.map((k: Konu) => <option key={k.id} value={k.id}>{k.konu}</option>)}
          </select>
        </label>
        <label className="yg-alan">
          <span className="kucuk">Sebep</span>
          <select value={f.sebep} onChange={(e) => guncelle({ sebep: e.target.value })}>
            <option value="">hepsi</option>
            {SEBEPLER.map((s) => <option key={s} value={s}>{s}</option>)}
            <option value="belirtilmemiş">belirtilmemiş</option>
          </select>
        </label>
        <div className="yg-alan">
          <span className="kucuk">Tarih</span>
          <div className="secim">
            {([['7', 'son 7 gün'], ['30', 'son 30 gün'], ['hepsi', 'hepsi']] as const).map(([k, ad]) => (
              <button key={k} aria-pressed={f.aralik === k} onClick={() => guncelle({ aralik: k })}>{ad}</button>
            ))}
          </div>
        </div>
        <div className="yg-alan">
          <span className="kucuk">Durum</span>
          <div className="secim">
            {([['cozulmedi', 'çözülmedi'], ['cozuldu', 'çözüldü'], ['hepsi', 'hepsi']] as const).map(([k, ad]) => (
              <button key={k} aria-pressed={f.durum === k} onClick={() => guncelle({ durum: k })}>{ad}</button>
            ))}
          </div>
        </div>
        {suzgecVar && <button className="kucuk yg-temizle" onClick={() => { guncelle({ ...BOS_SUZGEC }); setParams({}, { replace: true }) }}>süzgeçleri temizle</button>}
      </div>

      {liste.length === 0 ? (
        <p className="yg-bos">{v.Yanlislar.length === 0 ? 'Henüz yanlış kaydı yok.' : 'Bu süzgeçle eşleşen yanlış yok.'}</p>
      ) : (
        <ul className="yg-izgara">
          {gorunen.map((y) => {
            const k = konular.get(y.konu_id)
            const ek = kapakEk(y)
            const gizli = aktifId === y.id
            return (
              <li key={y.id} data-yid={y.id}>
                <Bas className="yg-oge" onClick={(e) => ac(y, e)} aria-label={`${k?.konu || 'Yanlış'}, ${noktali(y.tarih)}, ayrıntıyı aç`}>
                  <motion.span layoutId={`yg-${y.id}`} className="yg-resim" transition={YAY_YUMUSAK} style={gizli ? { visibility: 'hidden' } : undefined}>
                    {ek ? <EkKucuk ek={ek} /> : <span className="yg-kagit"><span>{k?.konu || 'Konu'}</span></span>}
                  </motion.span>
                  <span className="yg-konu">{k?.konu || 'Konu'}</span>
                  <span className="yg-alt kucuk">{noktali(y.tarih)}{y.sebep ? `, ${y.sebep}` : ''}</span>
                  <span className="yg-durum">
                    {y.cozuldu ? <span className="fos yesil">çözüldü</span> : <span className="fos kirmizi">çözülmedi</span>}
                    {y.koc_yorumu && <span className="kucuk yg-yorum">yorum var</span>}
                  </span>
                </Bas>
              </li>
            )
          })}
        </ul>
      )}

      {liste.length > goster && (
        <div className="yg-daha">
          <Bas className="dugme sade" onClick={() => setGoster((g) => g + SAYFA)}>Daha fazla göster ({liste.length - goster} kaldı)</Bas>
        </div>
      )}

      <AnimatePresence>
        {aktif && dizi && (
          <Buyuk
            key="buyuk"
            y={aktif}
            konu={konular.get(aktif.konu_id)}
            sira={indeks + 1}
            toplam={dizi.length}
            layoutId={ilkId === aktif.id ? `yg-${aktif.id}` : undefined}
            onceki={() => git(-1)}
            sonraki={() => git(1)}
            kapat={kapat}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

/* ---------- Büyük görünüm ---------- */

function Buyuk({ y, konu, sira, toplam, layoutId, onceki, sonraki, kapat }: {
  y: Yanlis; konu?: Konu; sira: number; toplam: number; layoutId?: string
  onceki: () => void; sonraki: () => void; kapat: () => void
}) {
  const [ekNo, setEkNo] = useState(0)
  const kapRef = useRef<HTMLDivElement>(null)
  useEffect(() => { setEkNo(0) }, [y.id])
  useEffect(() => { kapRef.current?.focus({ preventScroll: true }) }, [])
  const ek = y.dosyalar[Math.min(ekNo, y.dosyalar.length - 1)]

  return (
    <motion.div className="yg-ortu" initial={{}} animate={{}} exit={{}} transition={{ duration: 0.01 }}>
      <motion.div className="yg-perde" onClick={kapat} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
      <div className="yg-pano" role="dialog" aria-modal="true" aria-label="Yanlış ayrıntısı" tabIndex={-1} ref={kapRef}>
        <motion.div className="yg-zemin" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} />
        <div className="yg-sol">
          <motion.div layoutId={layoutId} className="yg-foto" transition={YAY_YUMUSAK}>
            {ek ? (
              <motion.div key={`${y.id}-${ek.id}`} className="yg-foto-ic" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.18 }}>
                <EkBuyuk ek={ek} />
              </motion.div>
            ) : (
              <div className="yg-foto-ic yg-foto-kagit"><span className="el">{konu?.konu || 'Konu'}</span><span className="kucuk">fotoğraf eklenmemiş</span></div>
            )}
          </motion.div>
          {y.dosyalar.length > 1 && (
            <motion.div className="yg-serit" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {y.dosyalar.map((e, i) => (
                <Bas key={e.id} className="yg-serit-oge" aria-pressed={i === ekNo} aria-label={`${i + 1}. ek`} onClick={() => setEkNo(i)}>
                  <EkKucuk ek={e} />
                </Bas>
              ))}
            </motion.div>
          )}
        </div>
        <motion.div className="yg-sag" initial={{ opacity: 0, x: 14 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={YAY_YUMUSAK}>
          <div className="yg-gezin">
            <Bas className="yg-gezin-dugme" onClick={onceki} disabled={sira <= 1} aria-label="Önceki yanlış (sol ok)">‹</Bas>
            <span className="kucuk">{sira} / {toplam}</span>
            <Bas className="yg-gezin-dugme" onClick={sonraki} disabled={sira >= toplam} aria-label="Sonraki yanlış (sağ ok)">›</Bas>
            <span className="yg-bosluk" />
            <Bas className="yg-kapat kucuk" onClick={kapat} aria-label="Kapat (Esc)">kapat</Bas>
          </div>
          <Ayrinti key={y.id} y={y} konu={konu} />
        </motion.div>
      </div>
    </motion.div>
  )
}

function Ayrinti({ y, konu }: { y: Yanlis; konu?: Konu }) {
  const [yorum, setYorum] = useState(y.koc_yorumu)
  const bekleyen = useRef<string | null>(null)
  const zamanlayici = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const id = y.id

  const yaz = useCallback(() => {
    clearTimeout(zamanlayici.current)
    if (bekleyen.current !== null) {
      kaydet('Yanlislar', { id, koc_yorumu: bekleyen.current })
      bekleyen.current = null
    }
  }, [id])
  // Başka yanlışa geçerken ya da kapanırken bekleyen yazıyı kaydet
  useEffect(() => yaz, [yaz])

  const kaynak = [y.kaynak, y.kaynak_adi].filter(Boolean).join(', ')

  return (
    <div className="yg-ayrinti">
      <h2 className="yg-baslik">{konu?.konu || 'Konu'}</h2>
      <p className="kucuk yg-ders">{konu ? (konu.ders.startsWith(konu.sinav) ? konu.ders : `${konu.sinav}, ${konu.ders}`) : ''}</p>

      <dl className="yg-bilgi">
        <div><dt className="kucuk">Tarih</dt><dd>{noktali(y.tarih)}</dd></div>
        <div><dt className="kucuk">Kaynak</dt><dd>{kaynak || <span className="silik">belirtilmemiş</span>}</dd></div>
        <div><dt className="kucuk">Sebep</dt><dd>{y.sebep || <span className="silik">belirtilmemiş</span>}</dd></div>
        <div><dt className="kucuk">Öğrencinin notu</dt><dd className="yg-not">{y.not || <span className="silik">not yazılmamış</span>}</dd></div>
      </dl>

      <label className="yg-yorum-alan">
        <span className="kucuk">Koç yorumu</span>
        <textarea
          rows={3}
          value={yorum}
          placeholder="Öğrenciye bir not bırak"
          onChange={(e) => {
            setYorum(e.target.value)
            bekleyen.current = e.target.value
            clearTimeout(zamanlayici.current)
            zamanlayici.current = setTimeout(yaz, 600)
          }}
          onBlur={yaz}
        />
      </label>

      <Bas className="yg-cozuldu" aria-pressed={y.cozuldu} onClick={() => kaydet('Yanlislar', { id, cozuldu: !y.cozuldu })}>
        <AnimatePresence initial={false}>
          {y.cozuldu && (
            <motion.span
              key="fos"
              className="yg-fos"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              exit={{ scaleX: 0, transition: { duration: 0.15 } }}
              transition={YAY}
            />
          )}
        </AnimatePresence>
        <span className="yg-cozuldu-yazi">{y.cozuldu ? 'Çözüldü' : 'Çözüldü olarak işaretle'}</span>
      </Bas>
      {!y.cozuldu && <p className="kucuk yg-cozulmedi"><span className="fos kirmizi">çözülmedi</span></p>}
    </div>
  )
}
