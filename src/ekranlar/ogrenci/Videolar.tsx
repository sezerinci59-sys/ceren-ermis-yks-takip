// Videolar: bu akşamın videosu, planındaki konular ve ders ders tüm konular.

import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AltPanel, Bas, YAY, YAY_YUMUSAK } from '../../bilesenler/ortak'
import { VideoOynatici, VideoSatir } from '../../bilesenler/VideoOynatici'
import { useVeri } from '../../lib/depo'
import { acikKonu, useAyarlar } from '../../lib/hesap'
import { aramaMetni, bugun, gunEkle, haftaBasi } from '../../lib/tarih'
import type { Konu, Sinav } from '../../lib/tipler'
import { ilkIzlenmemis, useIzlenenler, useVideoVeri, type VideoOge } from '../../lib/videolar'
import '../../stiller/konular.css'
import '../../stiller/videolar.css'

interface Oynat { video: VideoOge; konuId: string; planId?: string }

const BOS_YAZI = 'Bu konu için video bulunamadı. Koçun ekleyebilir.'

function KonuSatiri({ k, videolar, izlenen, acik, degis, oynat }: {
  k: Konu; videolar: VideoOge[]; izlenen: Set<string>; acik: boolean; degis: () => void; oynat: (o: Oynat) => void
}) {
  const azHareket = useReducedMotion()
  const izl = videolar.filter((x) => izlenen.has(x.id)).length
  return (
    <motion.li layout={azHareket ? false : 'position'} transition={YAY}>
      <Bas className="vd-konu-bas" aria-expanded={acik} onClick={degis}>
        <span className="vd-konu-ad">{k.konu}</span>
        <span className="vd-konu-sayi">
          {videolar.length === 0 ? <span className="silik">video yok</span> : `${videolar.length} video${izl ? `, ${izl} izlendi` : ''}`}
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M3 4.5l3 3 3-3" /></svg>
        </span>
      </Bas>
      <AnimatePresence initial={false}>
        {acik && (
          <motion.div className="vd-konu-icerik" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={YAY_YUMUSAK}>
            {videolar.length === 0 ? (
              <p className="vd-yok">{BOS_YAZI}</p>
            ) : (
              videolar.map((x) => <VideoSatir key={x.id} video={x} onAc={() => oynat({ video: x, konuId: k.id })} />)
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.li>
  )
}

export default function Videolar() {
  const v = useVeri()
  const git = useNavigate()
  const ayarlar = useAyarlar()
  const { konu: videosu } = useVideoVeri()
  const izlenen = useIzlenenler()
  const [sinav, setSinav] = useState<Sinav>('TYT')
  const [ara, setAra] = useState('')
  const [acikId, setAcikId] = useState<Set<string>>(new Set())
  const [oynayan, setOynayan] = useState<Oynat | null>(null)
  const son = useRef<Oynat | null>(null)
  if (oynayan) son.current = oynayan
  const gosterilen = son.current

  const konular = useMemo(() => new Map(v.Konular.map((k) => [k.id, k])), [v.Konular])
  const bugunStr = bugun()
  const haftaIlk = haftaBasi(bugunStr)
  const haftaSon = gunEkle(haftaIlk, 6)

  const planBloklari = useMemo(
    () => v.Plan.filter((b) => b.yayinlandi && b.durum !== 'atlandi' && b.konu_id && konular.has(b.konu_id) && acikKonu(konular.get(b.konu_id)!, ayarlar)),
    [v.Plan, konular, ayarlar],
  )

  // Bu akşam: bugünün video blokları, konunun ilk izlenmemiş videosu
  const aksam = useMemo(() => {
    const sonuc: { blokId: string; konu: Konu; video: VideoOge }[] = []
    const goruldu = new Set<string>()
    for (const b of planBloklari.filter((x) => x.tip === 'video' && x.tarih === bugunStr).sort((a, c) => a.baslangic_saati.localeCompare(c.baslangic_saati))) {
      if (goruldu.has(b.konu_id)) continue
      const video = ilkIzlenmemis(videosu(b.konu_id), izlenen)
      if (!video) continue
      goruldu.add(b.konu_id)
      sonuc.push({ blokId: b.id, konu: konular.get(b.konu_id)!, video })
    }
    return sonuc
  }, [planBloklari, videosu, izlenen, konular, bugunStr])

  const haftaKonulari = useMemo(() => {
    const ids: string[] = []
    for (const b of planBloklari) {
      if (b.tarih >= haftaIlk && b.tarih <= haftaSon && !ids.includes(b.konu_id)) ids.push(b.konu_id)
    }
    return ids.map((id) => konular.get(id)!)
  }, [planBloklari, haftaIlk, haftaSon, konular])

  const arama = aramaMetni(ara.trim())
  const gruplar = useMemo(() => {
    const sira: string[] = []
    const harita = new Map<string, Konu[]>()
    for (const k of v.Konular) {
      if (k.sinav !== sinav || !acikKonu(k, ayarlar)) continue
      if (arama && !aramaMetni(k.konu).includes(arama) && !aramaMetni(k.ders).includes(arama)) continue
      const l = harita.get(k.ders)
      if (l) l.push(k); else { harita.set(k.ders, [k]); sira.push(k.ders) }
    }
    return sira.map((ders) => ({ ders, konular: harita.get(ders)!.slice().sort((a, b) => a.sira - b.sira) }))
  }, [v.Konular, ayarlar, sinav, arama])

  const degis = (anahtar: string) => setAcikId((s) => {
    const y = new Set(s)
    if (y.has(anahtar)) y.delete(anahtar); else y.add(anahtar)
    return y
  })
  const oynat = (o: Oynat) => setOynayan(o)

  const satirlar = (liste: Konu[], onek: string) => (
    <ul className="cizgili vd-liste">
      {liste.map((k) => (
        <KonuSatiri key={`${onek}${k.id}`} k={k} videolar={videosu(k.id)} izlenen={izlenen} acik={acikId.has(`${onek}${k.id}`)} degis={() => degis(`${onek}${k.id}`)} oynat={oynat} />
      ))}
    </ul>
  )

  return (
    <div className="sayfa vd-sayfa">
      <header className="kareli vd-ust">
        <Bas className="vd-geri" onClick={() => git(-1)} aria-label="Geri dön">‹ geri</Bas>
        <h1 className="baslik-el vd-baslik-el">Videolar</h1>
        <div className="konu-sinav vd-sinav" role="group" aria-label="Sınav">
          {(['TYT', 'AYT'] as Sinav[]).map((s) => (
            <Bas key={s} className="konu-sinav-dugme" aria-pressed={sinav === s} onClick={() => setSinav(s)}>
              {s}
              {sinav === s && <motion.span layoutId="vd-sinav-cizgi" className="konu-sinav-cizgi" transition={YAY} />}
            </Bas>
          ))}
        </div>
      </header>

      {aksam.length > 0 && (
        <>
          <div className="bolum"><h2>Bu akşam</h2></div>
          <ul className="cizgili">
            {aksam.map((a) => (
              <li key={a.blokId}>
                <p className="kucuk" style={{ margin: '10px var(--kenar) 0' }}>{a.konu.konu}</p>
                <VideoSatir video={a.video} buyuk onAc={() => oynat({ video: a.video, konuId: a.konu.id, planId: a.blokId })} />
              </li>
            ))}
          </ul>
        </>
      )}

      {haftaKonulari.length > 0 && (
        <>
          <div className="bolum"><h2>Planındaki konular</h2><small>bu hafta</small></div>
          {satirlar(haftaKonulari, 'h-')}
        </>
      )}

      <div className="vd-ara">
        <input name="video-ara" type="search" inputMode="search" autoComplete="off" placeholder="Konu ara" aria-label="Konu ara" value={ara} onChange={(e) => setAra(e.target.value)} />
      </div>

      {gruplar.length === 0 && <p className="vd-bos">{v.Konular.length === 0 ? 'Konular yükleniyor.' : 'Bu aramaya uyan konu yok.'}</p>}
      {gruplar.map((g) => (
        <section key={g.ders} className="vd-ders">
          <div className="bolum"><h2>{g.ders}</h2></div>
          {satirlar(g.konular, 't-')}
        </section>
      ))}

      <AltPanel acik={!!oynayan} kapat={() => setOynayan(null)} baslik={(gosterilen && konular.get(gosterilen.konuId)?.konu) || 'Video'}>
        {gosterilen && <VideoOynatici video={gosterilen.video} konuId={gosterilen.konuId} planId={gosterilen.planId} />}
      </AltPanel>
    </div>
  )
}
