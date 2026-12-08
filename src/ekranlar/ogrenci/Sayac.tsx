// Odak sayacı: tam ekran, sade. Süre başlangıç zaman damgasından hesaplanır; durum localStorage'da durur.

import { motion } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { AltPanel, Bas, SayiGir, YAY } from '../../bilesenler/ortak'
import { coklu, kaydet, titret, useVeri, yeniId } from '../../lib/depo'
import { useAyarlar } from '../../lib/hesap'
import { bugun } from '../../lib/tarih'
import type { CalismaTip } from '../../lib/tipler'
import '../../stiller/sayac.css'

/* ---------- Kalıcı durum ---------- */

const ANAHTAR = 'odak-sayac'

interface SayacDurum {
  mod: 'calisma' | 'mola'
  baslangic: number
  sure_ms: number
  duraklatma_an: number | null
  toplam_duraklama_ms: number
  plan_id: string
  konu_id: string
}

function oku(): SayacDurum | null {
  try {
    const s = JSON.parse(localStorage.getItem(ANAHTAR) || 'null')
    if (s && typeof s.baslangic === 'number' && typeof s.sure_ms === 'number') return s as SayacDurum
  } catch { /* bozuk kayıt */ }
  return null
}

function yaz(s: SayacDurum | null) {
  try {
    if (s) localStorage.setItem(ANAHTAR, JSON.stringify(s))
    else localStorage.removeItem(ANAHTAR)
  } catch { /* dolu ya da kapalı */ }
}

/** Geçen çalışma süresi (ms), duraklamalar düşülmüş */
const gecen = (s: SayacDurum, simdi: number) => Math.max(0, (s.duraklatma_an ?? simdi) - s.baslangic - s.toplam_duraklama_ms)

const calismaTipi = (t?: string): CalismaTip => (t === 'konu' || t === 'soru' || t === 'tekrar' || t === 'deneme' ? t : 'konu')

const SECENEKLER = [25, 40, 50, 60]

/** Rakamlar sabit genişlikli kutularda: değişirken zıplamaz */
function Rakamlar({ ms }: { ms: number }) {
  const sn = Math.max(0, Math.ceil(ms / 1000))
  const yazi = `${String(Math.floor(sn / 60)).padStart(2, '0')}:${String(sn % 60).padStart(2, '0')}`
  return (
    <span className="sy-rakamlar" role="timer" aria-label={`${Math.floor(sn / 60)} dakika ${sn % 60} saniye`}>
      {yazi.split('').map((c, i) => (c === ':' ? <span key={i} className="sy-ayrac" aria-hidden>:</span> : <span key={i} className="sy-hane" aria-hidden>{c}</span>))}
    </span>
  )
}

/* ---------- Ekran ---------- */

export default function Sayac() {
  const v = useVeri()
  const a = useAyarlar()
  const git = useNavigate()
  const [params] = useSearchParams()
  const [st, setSt] = useState<SayacDurum | null>(() => oku())
  const [simdi, setSimdi] = useState(() => Date.now())
  const [secim, setSecim] = useState(a.odak_dk)
  const [secimAcik, setSecimAcik] = useState(false)
  const [sonKayit, setSonKayit] = useState<{ id: string; plan_id: string; konu_id: string; dk: number } | null>(null)
  const [soruAcik, setSoruAcik] = useState(false)

  const planId = st?.plan_id ?? params.get('plan') ?? ''
  const plan = useMemo(() => v.Plan.find((b) => b.id === planId), [v.Plan, planId])
  const konuId = st?.konu_id ?? plan?.konu_id ?? params.get('konu') ?? ''
  const konu = useMemo(() => v.Konular.find((k) => k.id === konuId), [v.Konular, konuId])
  const konuAdi = konu?.konu || plan?.serbest_gorev || 'Serbest çalışma'

  const yazDurum = useCallback((s: SayacDurum | null) => { yaz(s); setSt(s) }, [])

  /* Çalışma kaydı: Calismalar'a satır */
  const calismaKaydet = useCallback((s: SayacDurum, ms: number) => {
    const dk = Math.round(ms / 60000)
    if (dk < 1) return
    const p = v.Plan.find((b) => b.id === s.plan_id)
    const id = yeniId('c')
    kaydet('Calismalar', { id, tarih: bugun(), konu_id: s.konu_id || p?.konu_id || '', plan_id: s.plan_id, tip: calismaTipi(p?.tip), sure_dk: dk, cozulen: 0, dogru: 0, yanlis: 0, bos: 0, not: '' })
    setSonKayit({ id, plan_id: s.plan_id, konu_id: s.konu_id || p?.konu_id || '', dk })
    setSoruAcik(true)
  }, [v.Plan])

  /* Zamanı yeniden hesapla: çalışma bittiyse kaydet ve molaya geç, mola bittiyse sıfırla */
  const tikla = useCallback(() => {
    const t = Date.now()
    setSimdi(t)
    let s: SayacDurum | null = oku()
    if (!s || s.duraklatma_an) return
    let degisti = false
    while (s && !s.duraklatma_an && gecen(s, t) >= s.sure_ms) {
      const cur: SayacDurum = s
      const bitis: number = cur.baslangic + cur.toplam_duraklama_ms + cur.sure_ms
      if (cur.mod === 'calisma') {
        calismaKaydet(cur, cur.sure_ms)
        if (bitis + a.mola_dk * 60000 > t) titret([20, 60, 20])
        s = { ...cur, mod: 'mola', baslangic: bitis, sure_ms: a.mola_dk * 60000, duraklatma_an: null, toplam_duraklama_ms: 0 }
      } else {
        titret([20, 60, 20])
        toast('Mola bitti')
        s = null
      }
      degisti = true
      yaz(s)
    }
    if (degisti) setSt(s)
  }, [a.mola_dk, calismaKaydet])

  useEffect(() => {
    tikla()
    const t = setInterval(tikla, 250)
    const gorunur = () => { if (document.visibilityState === 'visible') tikla() }
    document.addEventListener('visibilitychange', gorunur)
    window.addEventListener('focus', gorunur)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', gorunur); window.removeEventListener('focus', gorunur) }
  }, [tikla])

  /* Ekran kapanmasın (destekleniyorsa) */
  const calisiyor = !!st && !st.duraklatma_an
  useEffect(() => {
    if (!calisiyor) return
    let kilit: { release: () => Promise<void> } | null = null
    let iptal = false
    const iste = async () => {
      try {
        const wl = (navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }).wakeLock
        if (!wl || document.visibilityState !== 'visible') return
        const k = await wl.request('screen')
        if (iptal) k.release().catch(() => {})
        else kilit = k
      } catch { /* sessizce geç */ }
    }
    iste()
    const gorunur = () => { if (document.visibilityState === 'visible') iste() }
    document.addEventListener('visibilitychange', gorunur)
    return () => { iptal = true; document.removeEventListener('visibilitychange', gorunur); kilit?.release().catch(() => {}) }
  }, [calisiyor])

  /* Düğmeler */
  const baslat = () => {
    const t = Date.now()
    setSecimAcik(false)
    yazDurum({ mod: 'calisma', baslangic: t, sure_ms: secim * 60000, duraklatma_an: null, toplam_duraklama_ms: 0, plan_id: params.get('plan') ?? '', konu_id: plan?.konu_id ?? params.get('konu') ?? '' })
  }
  const duraklat = () => st && yazDurum({ ...st, duraklatma_an: Date.now() })
  const devam = () => st && st.duraklatma_an && yazDurum({ ...st, toplam_duraklama_ms: st.toplam_duraklama_ms + (Date.now() - st.duraklatma_an), duraklatma_an: null })
  const bitir = () => {
    if (!st) return
    if (st.mod === 'calisma') calismaKaydet(st, gecen(st, Date.now()))
    yazDurum(null)
  }
  const kapat = () => {
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) git(-1)
    else git('/')
  }

  const kalan = st ? Math.max(0, st.sure_ms - gecen(st, simdi)) : secim * 60000
  const oran = st ? 1 - kalan / st.sure_ms : 0
  const duraklatildi = !!st?.duraklatma_an
  const etiket = st?.mod === 'mola' ? 'Mola' : 'Çalışma'

  return (
    <div className="sayac-ekran">
      <Bas className="sy-kapat" onClick={kapat}>Kapat</Bas>

      <div className="sy-orta">
        <div className="sy-konu">{konuAdi}</div>

        {st ? (
          <div className="sy-sayi"><Rakamlar ms={kalan} /></div>
        ) : (
          <Bas className="sy-sayi sy-sayi-dugme" onClick={() => setSecimAcik((x) => !x)} aria-label="Süreyi değiştir" aria-expanded={secimAcik}>
            <Rakamlar ms={secim * 60000} />
          </Bas>
        )}

        <div className="sy-etiket el">{etiket}{duraklatildi ? ', durdu' : ''}</div>

        <div className="sy-cizgi" aria-hidden>
          <motion.span className="sy-cizgi-dolu" style={{ transformOrigin: 'left' }} animate={{ scaleX: oran }} transition={{ duration: 0.25, ease: 'linear' }} />
        </div>

        <div className="sy-secenek">
          {!st && secimAcik && (
            <motion.div className="secim" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={YAY}>
              {SECENEKLER.map((n) => (
                <button key={n} aria-pressed={secim === n} onClick={() => { setSecim(n); setSecimAcik(false) }}>{n} dk</button>
              ))}
            </motion.div>
          )}
        </div>
      </div>

      <div className="sy-dugmeler">
        {!st && <Bas className="dugme dolu sy-buyuk" onClick={baslat}>Başla</Bas>}
        {st && (
          <>
            <Bas className="dugme sade" onClick={duraklatildi ? devam : duraklat}>{duraklatildi ? 'Devam' : 'Duraklat'}</Bas>
            <Bas className="dugme dolu" onClick={bitir}>Bitir</Bas>
          </>
        )}
      </div>

      <AltPanel acik={soruAcik} kapat={() => setSoruAcik(false)} baslik="Kaç soru çözdün?">
        {sonKayit && <SoruPanel kayit={sonKayit} kapat={() => setSoruAcik(false)} />}
      </AltPanel>
    </div>
  )
}

/* ---------- Kayıttan sonra: çözülen soru ---------- */

function SoruPanel({ kayit, kapat }: { kayit: { id: string; plan_id: string; konu_id: string; dk: number }; kapat: () => void }) {
  const v = useVeri()
  const [d, setD] = useState({ cozulen: 0, dogru: 0, yanlis: 0 })
  const blok = v.Plan.find((b) => b.id === kayit.plan_id)
  const konu = v.Konular.find((k) => k.id === kayit.konu_id)
  const bloguBitirebilir = !!blok && blok.durum !== 'yapildi'
  const [blokBitir, setBlokBitir] = useState(true)
  const bos = Math.max(0, d.cozulen - d.dogru - d.yanlis)

  const kaydetSoru = () => {
    const cozulen = Math.max(d.cozulen, d.dogru + d.yanlis)
    const ch: Parameters<typeof coklu>[0] = [
      { tip: 'kaydet', sekme: 'Calismalar', satir: { id: kayit.id, cozulen, dogru: d.dogru, yanlis: d.yanlis, bos: Math.max(0, cozulen - d.dogru - d.yanlis) } },
    ]
    const bitir = bloguBitirebilir && blokBitir
    if (bitir) {
      ch.push({ tip: 'kaydet', sekme: 'Plan', satir: { id: kayit.plan_id, durum: 'yapildi' } })
      if (konu && konu.durum === 'baslanmadi') ch.push({ tip: 'kaydet', sekme: 'Konular', satir: { id: konu.id, durum: 'calisiliyor', baslama_tarihi: bugun() } })
    }
    coklu(ch)
    kapat()
    toast(bitir ? 'Blok tamamlandı' : 'Kaydedildi')
  }

  return (
    <div className="sy-soru">
      <p className="kucuk">{kayit.dk} dk çalışma kaydedildi. Soru çözdüysen sayıları ekle, istersen geç.</p>
      <SayiGir etiket="Çözülen" deger={d.cozulen} degis={(n) => setD((x) => ({ ...x, cozulen: n }))} />
      <SayiGir etiket="Doğru" deger={d.dogru} degis={(n) => setD((x) => ({ ...x, dogru: n, cozulen: Math.max(x.cozulen, n + x.yanlis) }))} />
      <SayiGir etiket="Yanlış" deger={d.yanlis} degis={(n) => setD((x) => ({ ...x, yanlis: n, cozulen: Math.max(x.cozulen, x.dogru + n) }))} />
      <div className="sy-bos"><span className="kucuk">Boş</span><span>{bos}</span></div>
      {bloguBitirebilir && (
        <label className="sy-blok-bitti">
          <input type="checkbox" checked={blokBitir} onChange={(e) => setBlokBitir(e.target.checked)} />
          <span>Bu bloğu bitti say</span>
        </label>
      )}
      <div className="sy-panel-dugme">
        <Bas className="dugme sade" onClick={kapat}>Geç</Bas>
        <Bas className="dugme dolu" onClick={kaydetSoru}>Kaydet</Bas>
      </div>
    </div>
  )
}
