// Sağdan açılan ince panel: plan bloğu ekleme ve düzenleme.
import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'
import { Bas, YAY_YUMUSAK } from '../../../bilesenler/ortak'
import { acikKonu, useAyarlar } from '../../../lib/hesap'
import { EK_KONU, gorevNotu, odulMu, PARAGRAF } from '../../../lib/program'
import { aramaMetni, noktali, trSirala, uzunGun } from '../../../lib/tarih'
import type { Konu, PlanBlok, PlanTip } from '../../../lib/tipler'
import { TIPLER, dk } from './ortak'

const dersYaz = (k: Konu) => (k.ders.startsWith(k.sinav) ? k.ders : `${k.sinav} ${k.ders}`)

export interface BlokTaslak { blok: PlanBlok; yeni: boolean }

interface Props {
  taslak: BlokTaslak
  konular: Konu[]
  kapat(): void
  kaydet(b: PlanBlok, yeni: boolean): void
  sil(id: string): void
  /** true: alttan açılan panelin (AltPanel) içinde, çerçevesiz ve başlıksız çizilir */
  altta?: boolean
}

export default function BlokForm({ taslak, konular, kapat, kaydet, sil, altta }: Props) {
  const a = useAyarlar()
  const [b, setB] = useState<PlanBlok>(taslak.blok)
  const [mod, setMod] = useState<'konu' | 'serbest'>(taslak.blok.konu_id || !taslak.blok.serbest_gorev ? 'konu' : 'serbest')
  const [not, setNot] = useState(() => gorevNotu(taslak.blok))
  const [ara, setAra] = useState('')
  const [silOnay, setSilOnay] = useState(false)
  const set = <K extends keyof PlanBlok>(k: K, v: PlanBlok[K]) => setB((x) => ({ ...x, [k]: v }))

  useEffect(() => {
    const t = (e: KeyboardEvent) => { if (e.key === 'Escape') kapat() }
    window.addEventListener('keydown', t)
    return () => window.removeEventListener('keydown', t)
  }, [kapat])
  useEffect(() => {
    if (!silOnay) return
    const t = setTimeout(() => setSilOnay(false), 4000)
    return () => clearTimeout(t)
  }, [silOnay])

  const secili = konular.find((k) => k.id === b.konu_id)
  const sonuclar = useMemo(() => {
    const q = aramaMetni(ara.trim())
    return konular
      .filter((k) => acikKonu(k, a))
      .filter((k) => !q || aramaMetni(`${k.konu} ${k.sinav} ${k.ders}`).includes(q))
      .sort((x, y) => (x.sinav === y.sinav ? 0 : x.sinav === 'TYT' ? -1 : 1) || trSirala(x.ders, y.ders) || x.sira - y.sira)
      .slice(0, 40)
  }, [ara, konular, a])

  const gecerli = dk(b.bitis_saati) > dk(b.baslangic_saati) && !!b.tarih && (mod === 'konu' ? true : !!b.serbest_gorev.trim())

  // Programın yazdığı görev adı (paragraf, ek konu, soru çözümü, gece konusu) iş taşınınca kaybolmasın
  const programGorevi = () => {
    const e = taslak.blok
    if (!e.konu_id || !e.serbest_gorev || gorevNotu(e) || e.tip !== b.tip) return ''
    return e.konu_id !== b.konu_id && [PARAGRAF, EK_KONU].includes(e.serbest_gorev) ? '' : e.serbest_gorev
  }

  const tamam = () => {
    if (!gecerli) return
    kaydet({ ...b, konu_id: mod === 'konu' ? b.konu_id : '', serbest_gorev: mod === 'serbest' ? b.serbest_gorev.trim() : not.trim() || programGorevi() }, taslak.yeni)
  }

  const icerik = (
    <>
      {!altta && (
        <div className="pz-panel-ust">
          <h2 className="baslik-el">{taslak.yeni ? 'Yeni blok' : 'Bloğu düzenle'}</h2>
          <Bas className="kucuk" onClick={kapat} aria-label="Paneli kapat">Kapat</Bas>
        </div>
      )}
      <p className="kucuk">{b.tarih ? uzunGun(b.tarih) : ''}, {b.yayinlandi ? 'yayında' : 'taslak'}{b.durum !== 'bekliyor' ? `, ${b.durum === 'yapildi' ? 'yapıldı' : b.durum === 'yapilamadi' ? 'yapamadı' : b.durum === 'atlandi' ? 'yapılmadı' : 'kaydırıldı'}` : ''}</p>

      <div className="pz-alan">
        <div className="secim" role="group" aria-label="Görev türü">
          <button aria-pressed={mod === 'konu'} onClick={() => setMod('konu')}>Konu</button>
          <button aria-pressed={mod === 'serbest'} onClick={() => setMod('serbest')}>Serbest görev</button>
        </div>
      </div>

      {mod === 'konu' ? (
        <div className="pz-alan">
          <label className="kucuk" htmlFor="pz-ara">Konu</label>
          {secili && <div className="pz-secili"><b>{secili.konu}</b><span className="kucuk">{dersYaz(secili)}</span></div>}
          <input id="pz-ara" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Konu ya da ders ara" autoComplete="off" />
          <ul className="cizgili pz-konu-liste" data-vaul-no-drag>
            {sonuclar.map((k) => (
              <li key={k.id}>
                <button className={k.id === b.konu_id ? 'secili' : ''} onClick={() => set('konu_id', k.id)}>
                  <span>{k.konu}</span><span className="kucuk">{dersYaz(k)}</span>
                </button>
              </li>
            ))}
            {!sonuclar.length && <li className="kucuk pz-bos">Eşleşen konu yok.</li>}
          </ul>
          {b.tip !== 'video' && <><label className="kucuk" htmlFor="pz-not">Not (öğrenci görür)</label><input id="pz-not" value={not} onChange={(e) => setNot(e.target.value)} placeholder="İsteğe bağlı" autoComplete="off" /></>}
        </div>
      ) : (
        <div className="pz-alan">
          <label className="kucuk" htmlFor="pz-serbest">Görev</label>
          <input id="pz-serbest" value={b.serbest_gorev} onChange={(e) => set('serbest_gorev', e.target.value)} placeholder="Örneğin: Paragraf denemesi" />
          {odulMu({ ...b, konu_id: '' }) && <p className="kucuk">Ödül iş sayılmaz: işaretlenmez, ceza yazılmaz.</p>}
        </div>
      )}

      <div className="pz-alan">
        <span className="kucuk">Tür</span>
        <div className="secim" role="group" aria-label="Blok türü">
          {TIPLER.map((t) => <button key={t} aria-pressed={b.tip === t} onClick={() => set('tip', t as PlanTip)}>{t}</button>)}
        </div>
      </div>

      <div className="pz-iki">
        <div className="pz-alan"><label className="kucuk" htmlFor="pz-tarih">Gün</label><input id="pz-tarih" type="date" value={b.tarih} onChange={(e) => set('tarih', e.target.value)} /></div>
        <div className="pz-alan"><label className="kucuk" htmlFor="pz-bas">Başlangıç</label><input id="pz-bas" type="time" step={900} value={b.baslangic_saati} onChange={(e) => set('baslangic_saati', e.target.value)} /></div>
        <div className="pz-alan"><label className="kucuk" htmlFor="pz-bit">Bitiş</label><input id="pz-bit" type="time" step={900} value={b.bitis_saati} onChange={(e) => set('bitis_saati', e.target.value)} /></div>
        <div className="pz-alan"><label className="kucuk" htmlFor="pz-soru">Hedef soru</label><input id="pz-soru" inputMode="numeric" value={b.hedef_soru || ''} placeholder="0" onChange={(e) => set('hedef_soru', Number(e.target.value.replace(/\D/g, '')) || 0)} /></div>
      </div>
      {dk(b.bitis_saati) <= dk(b.baslangic_saati) && <p className="pz-uyari">Bitiş saati başlangıçtan sonra olmalı.</p>}
      {b.tarih && <p className="kucuk silik">{noktali(b.tarih)}</p>}

      <div className="pz-panel-alt">
        <Bas className="dugme dolu" disabled={!gecerli} onClick={tamam}>Kaydet</Bas>
        <Bas className="dugme sade" onClick={kapat}>Vazgeç</Bas>
        {!taslak.yeni && (
          <Bas className={`dugme ${silOnay ? 'kirmizi' : 'sade'} pz-sil`} onClick={() => (silOnay ? sil(b.id) : setSilOnay(true))}>
            {silOnay ? 'Evet, sil' : 'Sil'}
          </Bas>
        )}
      </div>
    </>
  )

  if (altta) return <div className="pz-panel-govde" aria-label={taslak.yeni ? 'Yeni blok' : 'Bloğu düzenle'}>{icerik}</div>
  return (
    <motion.aside
      className="pz-panel"
      initial={{ x: 40, opacity: 0 }}
      animate={{ x: 0, opacity: 1 }}
      exit={{ x: 40, opacity: 0 }}
      transition={YAY_YUMUSAK}
      aria-label={taslak.yeni ? 'Yeni blok' : 'Bloğu düzenle'}
    >
      {icerik}
    </motion.aside>
  )
}
