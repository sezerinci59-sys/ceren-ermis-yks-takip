// Haftalık program (öğrenci): koçun yayınladığı hafta, salt okunur. İşe ya da boş saate dokununca değişiklik istenir.
import '../../stiller/koc-plan.css'
import '../../stiller/program.css'
import { useCallback, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { AltPanel, Bas } from '../../bilesenler/ortak'
import { kaydet, sil, useVeri } from '../../lib/depo'
import { planIstegi, planIstekAcik, planIstekKimligi, planIstekYeri } from '../../lib/planIstek'
import { bugun, gunAy, gunEkle, haftaBasi, saatYaz, uzunGun } from '../../lib/tarih'
import type { Istek, PlanBlok } from '../../lib/tipler'
import Zaman from '../koc/plan/Zaman'
import { saat } from '../koc/plan/ortak'

interface Secim { tarih: string; hedef: string; ad: string; zaman: string; bos: boolean }

const IS_SECENEK = ['Başka saate alınsın', 'Başka güne alınsın', 'Konu değişsin', 'Süresi kısalsın', 'Kaldırılsın']
const BOS_SECENEK = ['Buraya soru çözümü', 'Buraya konu', 'Buraya tekrar']
const ANIM = new Map<string, number>()
const bosIs = () => {}

function IstekDurumu({ i }: { i: Istek }) {
  if (i.durum === 'yapildi') return <span className="fos yesil">değişti</span>
  if (i.durum === 'olmaz') return <span>olmadı</span>
  return <span>koçun bakacak</span>
}

function IstekFormu({ secim, acik, kapat }: { secim: Secim; acik?: Istek; kapat: () => void }) {
  const [ne, setNe] = useState('')
  const [not, setNot] = useState('')
  if (acik) {
    return (
      <div className="yaptim">
        <p className="kucuk panel-bilgi">{secim.zaman}</p>
        <p className="panel-bilgi">{acik.metin}</p>
        <p className="kucuk">Koçun bakacak.</p>
        <div className="panel-dugmeler">
          <Bas className="dugme sade" onClick={() => { sil('Istekler', acik.id); kapat(); toast('İstek geri alındı') }}>İsteği geri al</Bas>
          <Bas className="dugme dolu" onClick={kapat}>Tamam</Bas>
        </div>
      </div>
    )
  }
  const gonder = () => {
    const istek = [ne, not.trim()].filter(Boolean).join('. ')
    kaydet('Istekler', {
      id: planIstekKimligi(secim.tarih, secim.hedef), tarih: new Date().toISOString(),
      metin: `${secim.zaman}, ${secim.ad}: ${istek}`, durum: 'yeni', cevap: '', dosyalar: [],
    })
    kapat()
    toast('Koçuna gönderildi')
  }
  return (
    <div className="yaptim">
      <p className="kucuk panel-bilgi">{secim.zaman}</p>
      <p className="panel-bilgi" id="istek-baslik">Ne değişsin?</p>
      <div className="secim sebep-secim" role="group" aria-labelledby="istek-baslik">
        {(secim.bos ? BOS_SECENEK : IS_SECENEK).map((x) => <Bas key={x} aria-pressed={ne === x} onClick={() => setNe(ne === x ? '' : x)}>{x}</Bas>)}
      </div>
      <input className="not-giris" placeholder="Örneğin perşembe 19.00 olsun" value={not} onChange={(e) => setNot(e.target.value)} aria-label="İstediğini yaz" />
      <p className="kucuk">Koçun onaylayınca program değişir.</p>
      <div className="panel-dugmeler">
        <Bas className="dugme sade" onClick={kapat}>Vazgeç</Bas>
        <Bas className="dugme dolu" disabled={!ne && !not.trim()} onClick={gonder}>Gönder</Bas>
      </div>
    </div>
  )
}

export default function Program() {
  const v = useVeri()
  const bugunStr = bugun()
  const [hb, setHb] = useState(() => {
    // Bu haftada yapılacak iş kalmadıysa (ör. pazar) yayınlanmış gelecek hafta açılır
    const bu = haftaBasi(bugunStr), sonraki = gunEkle(bu, 7)
    const kalan = v.Plan.some((b) => b.yayinlandi && b.tarih >= bugunStr && b.tarih < sonraki)
    return !kalan && v.Plan.some((b) => b.yayinlandi && b.tarih >= sonraki && b.tarih < gunEkle(sonraki, 7)) ? sonraki : bu
  })
  const [secim, setSecim] = useState<Secim | null>(null)
  const son = useRef<Secim | null>(null)
  if (secim) son.current = secim
  const kapat = useCallback(() => setSecim(null), [])

  const konular = useMemo(() => new Map(v.Konular.map((k) => [k.id, k])), [v.Konular])
  const gunler = useMemo(() => Array.from({ length: 7 }, (_, i) => gunEkle(hb, i)), [hb])
  const bloklar = useMemo(() => v.Plan.filter((b) => b.yayinlandi && b.tarih >= hb && b.tarih <= gunEkle(hb, 6)), [v.Plan, hb])
  const istekler = useMemo(() => v.Istekler.filter(planIstegi).sort((x, y) => (x.tarih < y.tarih ? 1 : -1)), [v.Istekler])
  const istekli = useMemo(() => new Set(istekler.filter(planIstekAcik).map((i) => planIstekYeri(i).hedef)), [istekler])

  const ac = useCallback((b: PlanBlok) => {
    const ad = konular.get(b.konu_id)?.konu || b.serbest_gorev || 'Çalışma'
    setSecim({ tarih: b.tarih, hedef: b.id, ad, bos: false, zaman: `${uzunGun(b.tarih)}, ${b.tip === 'video' ? 'gece' : `${saatYaz(b.baslangic_saati)}-${saatYaz(b.bitis_saati)}`}` })
  }, [konular])
  const bosYer = useCallback((tarih: string, dakika: number) => {
    setSecim({ tarih, hedef: saat(dakika), ad: 'Boş saat', bos: true, zaman: `${uzunGun(tarih)}, ${saatYaz(saat(dakika))}` })
  }, [])

  const s = son.current
  const acikIstek = s ? istekler.find((i) => { const y = planIstekYeri(i); return planIstekAcik(i) && y.tarih === s.tarih && y.hedef === s.hedef }) : undefined

  return (
    <div className="sayfa program">
      <header className="ust kareli">
        <h1 className="baslik-el">Program</h1>
        <div className="pz-gezin">
          <Bas aria-label="Önceki hafta" onClick={() => setHb(gunEkle(hb, -7))}>‹</Bas>
          <span className="program-hafta">{gunAy(hb)} - {gunAy(gunEkle(hb, 6))}</span>
          <Bas aria-label="Sonraki hafta" onClick={() => setHb(gunEkle(hb, 7))}>›</Bas>
        </div>
      </header>
      <p className="kucuk program-ipucu">
        {bloklar.length ? 'Değişmesini istediğin işe ya da boş bir saate dokun.' : 'Bu haftanın programı henüz yayınlanmadı.'}
      </p>
      <Zaman gunler={gunler} bloklar={bloklar} konular={konular} bugun={bugunStr} anim={ANIM} ac={ac} yeni={bosYer} tasi={bosIs} saltOku istekli={istekli} />
      {istekler.length > 0 && (
        <>
          <div className="bolum"><h2>İsteklerin</h2></div>
          <ul className="cizgili program-istekler">
            {istekler.slice(0, 8).map((i) => (
              <li key={i.id}>
                <p>{i.metin}</p>
                <small className="kucuk"><IstekDurumu i={i} /></small>
                {i.cevap && <p className="el">{i.cevap}</p>}
              </li>
            ))}
          </ul>
        </>
      )}
      <AltPanel acik={!!secim} kapat={kapat} baslik={s?.ad ?? ''}>
        {s && <IstekFormu key={`${s.tarih}${s.hedef}`} secim={s} acik={acikIstek} kapat={kapat} />}
      </AltPanel>
    </div>
  )
}
