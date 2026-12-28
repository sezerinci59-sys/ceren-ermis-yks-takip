// Ay görünümü: dönem hedefleri listesi ve takvim ızgarası.
import { useMemo, useState } from 'react'
import { Bas } from '../../../bilesenler/ortak'
import { kaydet, sil, yeniId } from '../../../lib/depo'
import { EK_KONU, odulMu } from '../../../lib/program'
import { gunEkle, gunden, haftaBasi, isoGun, noktali } from '../../../lib/tarih'
import type { Deneme, DonemHedefi, Konu, PlanBlok } from '../../../lib/tipler'
import { KISA_GUN } from './ortak'

/* ---------- Dönem hedefleri ---------- */

function DonemHedefleri({ liste }: { liste: DonemHedefi[] }) {
  const sirali = useMemo(() => liste.slice().sort((x, y) => x.tarih.localeCompare(y.tarih)), [liste])
  const [yTarih, setYTarih] = useState('')
  const [yMetin, setYMetin] = useState('')
  const [duzen, setDuzen] = useState<{ id: string; tarih: string; metin: string } | null>(null)
  const [silId, setSilId] = useState('')

  const ekle = () => {
    if (!yTarih || !yMetin.trim()) return
    kaydet('DonemHedefleri', { id: yeniId('d'), tarih: yTarih, metin: yMetin.trim(), tamam: false })
    setYTarih(''); setYMetin('')
  }

  return (
    <section className="pz-hedefler">
      <div className="bolum" style={{ margin: '0 0 8px' }}><h2>Dönem hedefleri</h2><small>{sirali.filter((h) => !h.tamam).length} açık</small></div>
      <ul className="cizgili">
        {sirali.map((h) => (
          <li key={h.id} className="pz-hedef-satir">
            {duzen?.id === h.id ? (
              <>
                <input type="date" value={duzen.tarih} onChange={(e) => setDuzen({ ...duzen, tarih: e.target.value })} aria-label="Hedef tarihi" className="pz-hedef-tarih" />
                <input value={duzen.metin} onChange={(e) => setDuzen({ ...duzen, metin: e.target.value })} aria-label="Hedef metni" autoFocus onKeyDown={(e) => { if (e.key === 'Enter') { kaydet('DonemHedefleri', { id: h.id, tarih: duzen.tarih, metin: duzen.metin.trim() }); setDuzen(null) } }} />
                <Bas className="kucuk pz-mini" onClick={() => { kaydet('DonemHedefleri', { id: h.id, tarih: duzen.tarih, metin: duzen.metin.trim() }); setDuzen(null) }}>Kaydet</Bas>
                <Bas className="kucuk pz-mini" onClick={() => setDuzen(null)}>Vazgeç</Bas>
              </>
            ) : (
              <>
                <span className="pz-hedef-tarih">{noktali(h.tarih)}</span>
                <Bas className="pz-hedef-metin" onClick={() => setDuzen({ id: h.id, tarih: h.tarih, metin: h.metin })} aria-label={`${h.metin}, düzenle`}>
                  <span className={h.tamam ? 'fos yesil' : ''}>{h.metin}</span>
                </Bas>
                <Bas className="kucuk pz-mini" aria-pressed={h.tamam} onClick={() => kaydet('DonemHedefleri', { id: h.id, tamam: !h.tamam })}>{h.tamam ? 'Geri al' : 'Tamamlandı'}</Bas>
                <Bas className="kucuk pz-mini" onClick={() => (silId === h.id ? (sil('DonemHedefleri', h.id), setSilId('')) : setSilId(h.id))}>{silId === h.id ? 'Evet, sil' : 'Sil'}</Bas>
              </>
            )}
          </li>
        ))}
        <li className="pz-hedef-satir ekle">
          <input type="date" value={yTarih} onChange={(e) => setYTarih(e.target.value)} aria-label="Yeni hedef tarihi" className="pz-hedef-tarih" />
          <input value={yMetin} onChange={(e) => setYMetin(e.target.value)} placeholder="Örneğin: TYT Matematik konuları bitecek" aria-label="Yeni hedef metni" onKeyDown={(e) => { if (e.key === 'Enter') ekle() }} />
          <Bas className="kucuk pz-mini" disabled={!yTarih || !yMetin.trim()} onClick={ekle}>Ekle</Bas>
        </li>
      </ul>
    </section>
  )
}

/* ---------- Takvim ---------- */

interface Props {
  ay: string // ayın herhangi bir günü
  bugun: string
  plan: PlanBlok[]
  konular: Map<string, Konu>
  denemeler: Deneme[]
  hedefler: DonemHedefi[]
  git(gun: string): void
}

export default function AyGorunum({ ay, bugun, plan, konular, denemeler, hedefler, git }: Props) {
  const d = gunden(ay)
  const ayNo = d.getMonth()
  const ilk = haftaBasi(isoGun(new Date(d.getFullYear(), ayNo, 1)))
  const gunler = useMemo(() => {
    const son = isoGun(new Date(d.getFullYear(), ayNo + 1, 0))
    const liste: string[] = []
    for (let g = ilk; g <= son || liste.length % 7 !== 0; g = gunEkle(g, 1)) liste.push(g)
    return liste
  }, [ilk, ayNo, d])

  const ozet = useMemo(() => {
    const m = new Map<string, { say: number; yapilan: number; deneme: Set<string>; konu: Set<string>; taslak: boolean }>()
    const al = (g: string) => { let x = m.get(g); if (!x) { x = { say: 0, yapilan: 0, deneme: new Set(), konu: new Set(), taslak: false }; m.set(g, x) } return x }
    for (const b of plan) {
      if (odulMu(b)) continue
      const x = al(b.tarih)
      if (b.durum !== 'kaydirildi') x.say++
      if (b.durum === 'yapildi') x.yapilan++
      if (!b.yayinlandi) x.taslak = true
      const k = konular.get(b.konu_id)
      if (k && b.tip === 'konu' && b.serbest_gorev !== EK_KONU && b.durum !== 'kaydirildi') x.konu.add(k.konu)
      if (b.tip === 'deneme') { const t = /^(TYT|AYT)/.exec(b.serbest_gorev); x.deneme.add(t ? t[1] : '') }
    }
    for (const n of denemeler) al(n.tarih).deneme.add(n.tur)
    return m
  }, [plan, konular, denemeler])
  const hedefGunleri = useMemo(() => {
    const m = new Map<string, DonemHedefi[]>()
    hedefler.filter((h) => !h.tamam).forEach((h) => m.set(h.tarih, [...(m.get(h.tarih) || []), h]))
    return m
  }, [hedefler])

  return (
    <div className="pz-ay">
      <DonemHedefleri liste={hedefler} />
      <div className="pz-ay-izgara" role="grid" aria-label="Aylık takvim">
        {KISA_GUN.map((g) => <div key={g} className="pz-ay-baslik el">{g}</div>)}
        {gunler.map((g) => {
          const o = ozet.get(g)
          const h = hedefGunleri.get(g)
          const oran = o && o.say ? o.yapilan / o.say : 0
          const dis = gunden(g).getMonth() !== ayNo
          return (
            <Bas
              key={g}
              className={`pz-ay-hucre ${dis ? 'dis' : ''} ${g === bugun ? 'bugun' : ''}`}
              onClick={() => git(g)}
              aria-label={`${noktali(g)}, ${o?.say || 0} blok${o?.konu.size ? `, ${[...o.konu].join(', ')}` : ''}${h ? ', dönem hedefi var' : ''}`}
            >
              <span className="pz-ay-gun">
                <span>{gunden(g).getDate()}</span>
                {h && <span className="pz-hedef-isaret" title={h.map((x) => x.metin).join(', ')} />}
              </span>
              {o && o.say > 0 && (
                <>
                  <span className="kucuk">{o.say} blok{o.yapilan ? `, ${o.yapilan} yapıldı` : ''}{o.taslak ? ', taslak' : ''}</span>
                  {o.konu.size > 0 && <span className="pz-ay-konular">{[...o.konu].map((k) => <span key={k}>{k}</span>)}</span>}
                  <span className="pz-ay-cubuk" aria-hidden><span style={{ transform: `scaleX(${oran})` }} /></span>
                </>
              )}
              {o && o.deneme.size > 0 && <span className="pz-ay-deneme">{[...o.deneme].map((t) => (t ? `${t} deneme` : 'deneme')).join(', ')}</span>}
            </Bas>
          )
        })}
      </div>
      <ul className="cizgili pz-ay-liste" aria-label="Ayın konuları">
        {gunler.filter((g) => gunden(g).getMonth() === ayNo && !!ozet.get(g)?.konu.size).map((g) => (
          <li key={g}><b>{gunden(g).getDate()} {KISA_GUN[(gunden(g).getDay() + 6) % 7]}</b><span>{[...ozet.get(g)!.konu].join(', ')}</span></li>
        ))}
      </ul>
    </div>
  )
}

