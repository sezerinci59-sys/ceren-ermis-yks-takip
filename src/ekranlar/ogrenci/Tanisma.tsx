// Tanışma: öğrenci kendini anlatır, konuları üç dokunuşluk seçimle işaretler.
// "İyiyim" konuyu bitirmiş saymaz; sadece önceliğini düşürür.

import { AnimatePresence, motion } from 'motion/react'
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bas, YAY, YAY_YUMUSAK } from '../../bilesenler/ortak'
import { coklu, kaydet, useVeri } from '../../lib/depo'
import { acikKonu, ayarSatiri, dersEtiket, SEVIYE_ADI, useAyarlar, type OgrenciProfili } from '../../lib/hesap'
import type { Konu } from '../../lib/tipler'
import '../../stiller/tanisma.css'

const FOSFOR = ['kirmizi', 'sari', 'yesil'] as const
const UZUN_BASMA_MS = 450

interface Ders { ad: string; konular: Konu[] }

const BOS_PROFIL: OgrenciProfili = { hedef: '', gunluk_saat: 0, uyku_saati: '', zor_dersler: [], son_tyt_net: null, son_ayt_net: null, not: '' }

const netMetin = (n: number | null) => (n === null || n === undefined ? '' : String(n).replace('.', ','))
const netSayi = (s: string): number | null => {
  const n = Number(s.replace(',', '.'))
  return s.trim() === '' || !Number.isFinite(n) ? null : Math.max(0, Math.min(200, n))
}

export default function Tanisma() {
  const v = useVeri()
  const a = useAyarlar()
  const git = useNavigate()
  const [adim, setAdim] = useState(-1) // -1 kendini anlat, 0..n-1 dersler, n özet
  const [yon, setYon] = useState(1)
  const [profil, setProfil] = useState<OgrenciProfili>(() => ({ ...BOS_PROFIL, ...(a.ogrenci_profili || {}) }))
  const ustRef = useRef<HTMLDivElement>(null)

  const dersler = useMemo<Ders[]>(() => {
    const harita = new Map<string, Ders>()
    for (const k of v.Konular) {
      if (!acikKonu(k, a)) continue
      const ad = dersEtiket(k)
      if (!harita.has(ad)) harita.set(ad, { ad, konular: [] })
      harita.get(ad)!.konular.push(k)
    }
    const liste = [...harita.values()]
    for (const d of liste) d.konular.sort((x, y) => x.sira - y.sira)
    return liste
  }, [v.Konular, a])

  const n = dersler.length
  const git_ = (yeni: number) => {
    setYon(yeni > adim ? 1 : -1)
    setAdim(yeni)
    window.scrollTo({ top: 0 })
  }

  const profilKaydet = () => kaydet('Ayarlar', ayarSatiri('ogrenci_profili', profil))
  const bitir = () => {
    profilKaydet()
    kaydet('Ayarlar', ayarSatiri('tanisma_tamam', true))
    git('/', { replace: true })
  }

  const ilerleme = adim < 0 ? 0 : n === 0 ? 1 : Math.min(1, (adim + 1) / (n + 1))
  const ders = adim >= 0 && adim < n ? dersler[adim] : undefined

  return (
    <div className="sayfa tanisma" ref={ustRef}>
      <div className="tn-ince" aria-hidden><motion.span animate={{ scaleX: ilerleme }} transition={YAY_YUMUSAK} /></div>
      <header className="tn-ust kareli">
        <div>
          <h1 className="baslik-el">{adim < 0 ? 'Kendini anlat' : adim < n ? 'Konuları işaretle' : 'Hazırsın'}</h1>
          <p className="kucuk tn-ders-sayac">
            {adim < 0 ? 'Hepsi isteğe bağlı, istediğini doldur.' : ders ? `${ders.ad}, ${adim + 1}/${n} ders` : 'Son adım'}
          </p>
        </div>
        <Bas className="tn-sonra" onClick={bitir}>Sonra devam et</Bas>
      </header>

      <AnimatePresence mode="popLayout" custom={yon} initial={false}>
        <motion.div
          key={adim}
          className="tn-sayfa"
          custom={yon}
          variants={{
            gir: (y: number) => ({ x: y * 56, opacity: 0 }),
            dur: { x: 0, opacity: 1 },
            cik: (y: number) => ({ x: y * -56, opacity: 0 }),
          }}
          initial="gir"
          animate="dur"
          exit="cik"
          transition={{ ...YAY_YUMUSAK, opacity: { duration: 0.18 } }}
        >
          {adim < 0 && <Profil profil={profil} set={setProfil} dersler={dersler.map((d) => d.ad)} ileri={() => { profilKaydet(); git_(0) }} />}
          {ders && <DersSayfasi ders={ders} son={adim === n - 1} geri={() => git_(adim - 1)} ileri={() => git_(adim + 1)} />}
          {adim >= n && adim >= 0 && <Ozet dersler={dersler} geri={() => git_(Math.max(-1, n - 1))} bitir={bitir} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/* ---------- Adım 1: kendini anlat ---------- */

function Profil({ profil, set, dersler, ileri }: { profil: OgrenciProfili; set: (p: OgrenciProfili) => void; dersler: string[]; ileri: () => void }) {
  const g = (p: Partial<OgrenciProfili>) => set({ ...profil, ...p })
  const zor = (ad: string) => g({ zor_dersler: profil.zor_dersler.includes(ad) ? profil.zor_dersler.filter((x) => x !== ad) : [...profil.zor_dersler, ad] })
  return (
    <div className="tn-icerik">
      <label className="tn-alan">
        <span className="tn-etiket">Hedefin ne? <small>bölüm ya da üniversite</small></span>
        <input value={profil.hedef} onChange={(e) => g({ hedef: e.target.value })} placeholder="Örneğin işletme, İstanbul" autoComplete="off" />
      </label>

      <div className="tn-alan">
        <span className="tn-etiket" id="tn-saat">Günde kaç saat çalışabilirsin?</span>
        <div className="tn-saatler" role="group" aria-labelledby="tn-saat">
          {Array.from({ length: 13 }, (_, i) => i + 2).map((s) => (
            <Bas key={s} className="tn-saat" aria-pressed={profil.gunluk_saat === s} onClick={() => g({ gunluk_saat: profil.gunluk_saat === s ? 0 : s })}>
              <span className="el">{s}</span>
            </Bas>
          ))}
        </div>
      </div>

      <label className="tn-alan">
        <span className="tn-etiket">Genelde kaçta yatarsın?</span>
        <input type="time" value={profil.uyku_saati} onChange={(e) => g({ uyku_saati: e.target.value })} />
      </label>

      <div className="tn-alan">
        <span className="tn-etiket" id="tn-zor">En çok zorlandığın dersler</span>
        <div className="secim tn-zor" role="group" aria-labelledby="tn-zor">
          {dersler.map((d) => (
            <Bas key={d} aria-pressed={profil.zor_dersler.includes(d)} onClick={() => zor(d)}>{d}</Bas>
          ))}
        </div>
      </div>

      <div className="tn-alan">
        <span className="tn-etiket">Son netlerin <small>varsa</small></span>
        <div className="tn-iki">
          <label><span className="kucuk">TYT</span><input inputMode="decimal" value={netMetin(profil.son_tyt_net)} onChange={(e) => g({ son_tyt_net: netSayi(e.target.value) })} placeholder="net" /></label>
          <label><span className="kucuk">AYT</span><input inputMode="decimal" value={netMetin(profil.son_ayt_net)} onChange={(e) => g({ son_ayt_net: netSayi(e.target.value) })} placeholder="net" /></label>
        </div>
      </div>

      <label className="tn-alan">
        <span className="tn-etiket">Kendinden bahset</span>
        <textarea rows={3} value={profil.not} onChange={(e) => g({ not: e.target.value })} placeholder="Nasıl çalışırsın, neler zor geliyor, koçun bilsin istediğin ne varsa" />
      </label>

      <div className="tn-alt-bar tek">
        <Bas className="dugme dolu" onClick={ileri}>Konulara geç</Bas>
      </div>
    </div>
  )
}

/* ---------- Adım 2: ders sayfası ---------- */

function DersSayfasi({ ders, son, geri, ileri }: { ders: Ders; son: boolean; geri: () => void; ileri: () => void }) {
  const isaretli = ders.konular.some((k) => k.seviye >= 0)
  const toplu = (s: number) => coklu(ders.konular.map((k) => ({ tip: 'kaydet' as const, sekme: 'Konular' as const, satir: { id: k.id, seviye: s } })))
  return (
    <div className="tn-icerik">
      <p className="tn-not">İşaretlerin plana yön verir; konuyu bitirmiş saymaz.</p>
      <div className="tn-toplu">
        <span className="kucuk">Hepsi:</span>
        {SEVIYE_ADI.map((ad, s) => <Bas key={ad} className="tn-toplu-dugme" onClick={() => toplu(s)}>{ad}</Bas>)}
      </div>
      <ul className="cizgili tn-liste">
        {ders.konular.map((k) => <KonuSatir key={k.id} k={k} />)}
      </ul>
      <div className="tn-alt-bar">
        <Bas className="dugme sade" onClick={geri}>Geri</Bas>
        <Bas className="tn-atla" onClick={ileri}>Bu dersi atla</Bas>
        <Bas className="dugme dolu" disabled={!isaretli} onClick={ileri}>{son ? 'Bitir' : 'Sonraki ders'}</Bas>
      </div>
    </div>
  )
}

const KonuSatir = memo(function KonuSatir({ k }: { k: Konu }) {
  const [yuzdeAcik, setYuzdeAcik] = useState(false)
  const zaman = useRef<number | undefined>(undefined)
  const bas = useRef({ x: 0, y: 0 })
  const sec = (s: number) => kaydet('Konular', { id: k.id, seviye: k.seviye === s ? -1 : s })
  const yuzde = k.baslangic_basari
  const iptal = () => window.clearTimeout(zaman.current)
  const fos = k.seviye >= 0 ? `fos ${FOSFOR[k.seviye]}` : ''
  return (
    <li className="tn-konu">
      <div
        className="tn-konu-ad"
        onPointerDown={(e) => { bas.current = { x: e.clientX, y: e.clientY }; iptal(); zaman.current = window.setTimeout(() => setYuzdeAcik(true), UZUN_BASMA_MS) }}
        onPointerMove={(e) => { if (Math.abs(e.clientX - bas.current.x) > 8 || Math.abs(e.clientY - bas.current.y) > 8) iptal() }}
        onPointerUp={iptal}
        onPointerLeave={iptal}
        onPointerCancel={iptal}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span className={fos}>{k.konu}</span>
        {yuzde !== null && yuzde !== undefined && <span className="kucuk tn-yuzde-ozet">%{yuzde}</span>}
      </div>
      <div className="tn-secenek">
        <div className="tn-uc" role="group" aria-label={`${k.konu} seviyesi`}>
          {SEVIYE_ADI.map((ad, s) => (
            <Bas key={ad} aria-pressed={k.seviye === s} onClick={() => sec(s)}>{ad}</Bas>
          ))}
        </div>
        <Bas className="tn-yuzde-dugme" aria-label={`${k.konu} için başarı yüzdesi gir`} aria-expanded={yuzdeAcik} onClick={() => setYuzdeAcik((x) => !x)}>%</Bas>
      </div>
      <AnimatePresence initial={false}>
        {yuzdeAcik && (
          <motion.label className="tn-yuzde-alan" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={YAY}>
            <span className="kucuk">Bu konuda başarın yaklaşık % kaç?</span>
            <input
              inputMode="numeric"
              autoFocus
              aria-label="Başarı yüzdesi"
              value={yuzde === null || yuzde === undefined ? '' : String(yuzde)}
              placeholder="0 - 100"
              onChange={(e) => {
                const s = e.target.value.replace(/\D/g, '')
                kaydet('Konular', { id: k.id, baslangic_basari: s === '' ? null : Math.min(100, Number(s)) })
              }}
            />
          </motion.label>
        )}
      </AnimatePresence>
    </li>
  )
})

/* ---------- Son adım ---------- */

function Ozet({ dersler, geri, bitir }: { dersler: Ders[]; geri: () => void; bitir: () => void }) {
  const say = useMemo(() => {
    const t = [0, 0, 0]
    let bos = 0
    for (const d of dersler) for (const k of d.konular) { if (k.seviye >= 0 && k.seviye <= 2) t[k.seviye]++; else bos++ }
    return { bil: t[0], biraz: t[1], iyi: t[2], bos }
  }, [dersler])
  const [dolu, setDolu] = useState(false)
  useEffect(() => { setDolu(true) }, [])
  return (
    <div className="tn-icerik">
      <p className="tn-ozet el">
        {say.iyi} konu iyi, {say.biraz} biraz, {say.bil} bilmiyorum
      </p>
      {say.bos > 0 && <p className="kucuk">{say.bos} konuyu işaretlemedin, onlar koçun planında nötr kalır.</p>}
      <p className="tn-not" style={{ opacity: dolu ? 1 : 0 }}>İşaretlerin plana yön verir; konuyu bitirmiş saymaz. İstediğin zaman ayarlardan tanışmayı tekrar açabilirsin.</p>
      <div className="tn-alt-bar">
        <Bas className="dugme sade" onClick={geri}>Geri</Bas>
        <Bas className="dugme dolu" onClick={bitir}>Başla</Bas>
      </div>
    </div>
  )
}
