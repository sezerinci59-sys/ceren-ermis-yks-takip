// Koç: denemeler ve hedef kıyası. Net gelişim grafikleri, hedef bölüm, ders ders hedef ve geçen yıl ortalaması.

import { useEffect, useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { toast } from 'sonner'
import { Bas } from '../../bilesenler/ortak'
import { kaydet, useVeri } from '../../lib/depo'
import { DENEME_DERSLERI, denemeNet, dersNet, netYaz } from '../../lib/hesap'
import { noktali } from '../../lib/tarih'
import { eskidenYeniye, zayifDersler } from '../../lib/denemeAnaliz'
import { DenemeAnaliz } from '../ogrenci/Denemeler'
import type { Deneme, Hedef, Sinav } from '../../lib/tipler'
import '../../stiller/koc-sayfalar.css'

const TONLAR = ['#5b6478', '#8a7b5c', '#52706a', '#8d6a76', '#6a7d94', '#8b8450', '#625e82', '#80615a', '#4f6f80']
const MUREKKEP = '#1e2433'
const KIRMIZI = '#b8312f'
const CIZGI = '#d9d0bd'
const SOLUK = '#6b6a66'

const gunAy = (s: string) => noktali(s).slice(0, 5)
const eskidenYeni = (l: Deneme[]) => l.map((d, i) => ({ d, i })).sort((a, b) => (a.d.tarih === b.d.tarih ? a.i - b.i : a.d.tarih < b.d.tarih ? -1 : 1)).map((x) => x.d)

/** Bir dersin ya da toplamın son 3 denemedeki ortalama neti (veri yoksa null) */
function son3Ort(denemeler: Deneme[], ders: string): number | null {
  const son = eskidenYeni(denemeler).slice(-3)
  const n: number[] = []
  for (const d of son) {
    if (ders === 'Toplam') n.push(denemeNet(d))
    else {
      const x = d.dersler.find((s) => s.ders === ders)
      if (x) n.push(dersNet(x))
    }
  }
  return n.length ? Math.round((n.reduce((a, b) => a + b, 0) / n.length) * 100) / 100 : null
}

/* ---------- Grafik ---------- */

interface Nokta { id: string; tarih: string; yayin: string; [ders: string]: string | number }
interface Secim { ad: string; renk: string }

function IpUcu({ active, payload, secimler }: { active?: boolean; payload?: { payload: Nokta }[]; secimler: Secim[] }) {
  if (!active || !payload?.length) return null
  const n = payload[0].payload
  return (
    <div className="ks-ipucu">
      <div className="ks-ipucu-ust">{noktali(n.tarih)}{n.yayin ? `, ${n.yayin}` : ''}</div>
      {secimler.map((s) => (
        <div key={s.ad} className="ks-ipucu-satir">
          <span>{s.ad}</span>
          <b style={{ color: s.renk }}>{netYaz(Number(n[s.ad] ?? 0))}</b>
        </div>
      ))}
    </div>
  )
}

function Grafik({ tur, denemeler, hedefler }: { tur: Sinav; denemeler: Deneme[]; hedefler: Hedef[] }) {
  const dersler = DENEME_DERSLERI[tur].map((d) => d.ders)
  const [secili, setSecili] = useState<string[]>(['Toplam'])

  const veri: Nokta[] = useMemo(
    () => eskidenYeni(denemeler).map((d) => {
      const n: Nokta = { id: d.id, tarih: d.tarih, yayin: d.yayin, Toplam: denemeNet(d) }
      for (const x of d.dersler) n[x.ders] = dersNet(x)
      return n
    }),
    [denemeler],
  )

  const dersSecili = secili.filter((s) => s !== 'Toplam')
  const renkDers = (ad: string) => (dersSecili.length === 1 ? KIRMIZI : TONLAR[dersler.indexOf(ad) % TONLAR.length])
  const secimler: Secim[] = secili.map((ad) => ({ ad, renk: ad === 'Toplam' ? MUREKKEP : renkDers(ad) }))

  const deger = (ad: string, alan: 'hedef_net' | 'bolum_net') => {
    const t = hedefler.find((h) => h.ders === ad)?.[alan]
    if (t) return t
    if (ad === 'Toplam') return hedefler.filter((h) => dersler.includes(h.ders)).reduce((s, h) => s + h[alan], 0)
    return 0
  }
  const cizgiler = secimler.map((s) => ({ ...s, hedef: deger(s.ad, 'hedef_net'), bolum: deger(s.ad, 'bolum_net') }))
  const etiketli = (ad: string) => ad === 'Toplam' || secimler.length === 1

  const enBuyuk = Math.max(
    10,
    ...veri.flatMap((n) => secimler.map((s) => Number(n[s.ad] ?? 0))),
    ...cizgiler.flatMap((c) => [c.hedef, c.bolum]),
  )
  const adim = enBuyuk <= 50 ? 10 : 20
  const ust = Math.ceil(enBuyuk / adim) * adim
  const ticks = Array.from({ length: ust / adim + 1 }, (_, i) => i * adim)
  const degistir = (ad: string) => setSecili((s) => (s.includes(ad) ? (s.length > 1 ? s.filter((x) => x !== ad) : s) : [...s, ad]))

  return (
    <div>
      {veri.length === 0 ? (
        <p className="ks-bos">Henüz {tur} denemesi yok. Öğrenci ilk denemeyi girince grafik burada çizilir.</p>
      ) : (
        <div className="ks-grafik-alan" role="img" aria-label={`${tur} deneme netlerinin gelişim grafiği`}>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={veri} margin={{ top: 12, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={CIZGI} strokeOpacity={0.55} vertical={false} />
              <XAxis
                dataKey="id"
                tickFormatter={(id: string) => gunAy(veri.find((n) => n.id === id)?.tarih || '')}
                tick={{ fontSize: 12, fill: SOLUK }} tickLine={false} axisLine={{ stroke: CIZGI }}
                interval="preserveStartEnd" minTickGap={28} padding={{ left: 10, right: 10 }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: SOLUK }} tickLine={false} axisLine={false} width={34}
                domain={[0, ust]} ticks={ticks} allowDecimals={false}
              />
              <Tooltip content={<IpUcu secimler={secimler} />} cursor={{ stroke: CIZGI, strokeWidth: 1 }} isAnimationActive={false} />
              {cizgiler.map((c) => c.hedef > 0 && (
                <ReferenceLine
                  key={'h' + c.ad} y={c.hedef} stroke={c.renk} strokeDasharray="6 4" strokeWidth={1.3}
                  label={etiketli(c.ad) ? { value: `hedef ${netYaz(c.hedef)}`, position: 'insideTopRight', fontSize: 11, fill: SOLUK } : undefined}
                />
              ))}
              {cizgiler.map((c) => c.bolum > 0 && (
                <ReferenceLine
                  key={'b' + c.ad} y={c.bolum} stroke={c.renk} strokeDasharray="1.5 4" strokeLinecap="round" strokeWidth={2.2}
                  label={etiketli(c.ad) ? { value: `bölüm ortalaması ${netYaz(c.bolum)}`, position: 'insideBottomRight', fontSize: 11, fill: SOLUK } : undefined}
                />
              ))}
              {secimler.map((s) => (
                <Line
                  key={s.ad} type="monotone" dataKey={s.ad} stroke={s.renk} strokeWidth={s.ad === 'Toplam' ? 2.2 : 1.7}
                  dot={{ r: 2.8, fill: s.renk, stroke: s.renk }} activeDot={{ r: 4.5, fill: s.renk, stroke: s.renk }}
                  isAnimationActive={false}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="ks-anahtar" aria-hidden>
        <span><i />net</span>
        <span><i className="hedef" />hedef</span>
        <span><i className="bolum" />bölüm ortalaması</span>
      </div>
      <div className="ks-dersler" role="group" aria-label="Grafikte gösterilecek dersler">
        {['Toplam', ...dersler].map((ad) => {
          const acik = secili.includes(ad)
          const renk = !acik ? '#6b6a66' : ad === 'Toplam' ? MUREKKEP : renkDers(ad)
          return (
            <Bas key={ad} className="ks-ders-dugme" aria-pressed={acik} onClick={() => degistir(ad)}>
              <span className="ks-ders-cizgi" style={{ borderColor: renk }} aria-hidden />
              {ad}
            </Bas>
          )
        })}
      </div>
    </div>
  )
}

/* ---------- Hedef tablosu ---------- */

function NetGiris({ deger, enFazla, etiket, kaydetFn }: { deger: number; enFazla: number; etiket: string; kaydetFn: (n: number) => void }) {
  const yaz = (n: number) => (n ? String(n).replace('.', ',') : '')
  const [m, setM] = useState(yaz(deger))
  useEffect(() => setM(yaz(deger)), [deger])
  const bitir = () => {
    if (m.trim() === '') { if (deger !== 0) kaydetFn(0); return }
    const n = Number(m.replace(',', '.'))
    if (!Number.isFinite(n) || n < 0) { setM(yaz(deger)); return }
    if (n > enFazla) { toast(`${etiket} için en fazla ${enFazla} net girilebilir.`); setM(yaz(deger)); return }
    const y = Math.round(n * 100) / 100
    if (y !== deger) kaydetFn(y)
    setM(yaz(y))
  }
  return (
    <input
      inputMode="decimal" value={m} placeholder="-" aria-label={etiket}
      onChange={(e) => setM(e.target.value)} onBlur={bitir} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  )
}

function HedefTablo({ tur, denemeler, hedefler }: { tur: Sinav; denemeler: Deneme[]; hedefler: Hedef[] }) {
  const satirlar = [...DENEME_DERSLERI[tur], { ders: 'Toplam', soru: DENEME_DERSLERI[tur].reduce((t, d) => t + d.soru, 0) }]

  const yaz = (ders: string, alan: 'hedef_net' | 'bolum_net', n: number) => {
    const mevcut = hedefler.find((h) => h.ders === ders)
    kaydet('Hedefler', {
      id: `${tur}-${ders}`, sinav: tur, ders,
      hedef_net: alan === 'hedef_net' ? n : mevcut?.hedef_net ?? 0,
      bolum_net: alan === 'bolum_net' ? n : mevcut?.bolum_net ?? 0,
    })
  }

  return (
    <ul className="cizgili ks-hedef-tablo">
      <li className="ks-baslik-satir">
        <span>Ders</span><span className="ks-sag">Hedef net</span><span className="ks-sag">Geçen yıl</span><span className="ks-sag">Son 3</span><span className="ks-sag">Hedefe kalan</span>
      </li>
      {satirlar.map(({ ders, soru }) => {
        const h = hedefler.find((x) => x.ders === ders)
        const hedef = h?.hedef_net ?? 0
        const ort = son3Ort(denemeler, ders)
        let kalan: React.ReactNode = <span className="silik">-</span>
        if (ort === null) kalan = <span className="silik">deneme yok</span>
        else if (!hedef) kalan = <span className="silik">hedef girilmedi</span>
        else if (ort >= hedef) kalan = <span className="fos yesil">hedefte</span>
        else kalan = <b>{netYaz(Math.round((hedef - ort) * 100) / 100)} net kaldı</b>
        return (
          <li key={ders} className={ders === 'Toplam' ? 'ks-toplam' : ''}>
            <span>{ders}</span>
            <NetGiris deger={hedef} enFazla={soru} etiket={`${tur} ${ders} hedef net`} kaydetFn={(n) => yaz(ders, 'hedef_net', n)} />
            <NetGiris deger={h?.bolum_net ?? 0} enFazla={soru} etiket={`${tur} ${ders} geçen yıl yerleşenlerin ortalama neti`} kaydetFn={(n) => yaz(ders, 'bolum_net', n)} />
            <span className="ks-sag">{ort === null ? '-' : netYaz(ort)}</span>
            <span className="ks-kalan">{kalan}</span>
          </li>
        )
      })}
    </ul>
  )
}

/* ---------- Özet satırı ve deneme listesi ---------- */

function Ozet({ denemeler, hedefler }: { denemeler: Deneme[]; hedefler: Hedef[] }) {
  const ort = son3Ort(denemeler, 'Toplam')
  const z = useMemo(() => zayifDersler(denemeler, hedefler), [denemeler, hedefler])
  if (ort === null) return null
  const n = Math.min(3, denemeler.length)
  return (
    <p className="ks-dh-ozet">
      <span>Son {n === 3 ? '3 deneme' : `${n} deneme`} ortalaması <b>{netYaz(ort)} net</b></span>
      {z.oranla.length > 0 && <span>, en zayıf {z.oranla.length === 1 ? 'ders' : `${z.oranla.length} ders`}: <b>{z.oranla.map((x) => x.ders).join(', ')}</b></span>}
    </p>
  )
}

function DenemeListe({ denemeler, secili, sec }: { denemeler: Deneme[]; secili: string; sec: (d: Deneme) => void }) {
  const liste = [...eskidenYeniye(denemeler)].reverse()
  if (liste.length === 0) return null
  return (
    <ul className="cizgili ks-dh-liste">
      {liste.map((d) => (
        <li key={d.id} className={secili === d.id ? 'secili' : ''}>
          <span className="ks-dh-tarih">{noktali(d.tarih)}</span>
          <span className="ks-dh-yayin">{d.yayin || 'yayın yok'}</span>
          <b className="ks-dh-net">{netYaz(denemeNet(d))}</b>
          <Bas className="ks-dh-analiz" aria-pressed={secili === d.id} aria-label={`${noktali(d.tarih)} denemesinin analizi`} onClick={() => sec(d)}>analiz</Bas>
        </li>
      ))}
    </ul>
  )
}

/* ---------- Ekran ---------- */

export default function DenemeHedef() {
  const v = useVeri()
  const kayitli = useMemo(() => {
    const r = v.Ayarlar.find((a) => a.anahtar === 'hedef_bolum')
    if (!r) return ''
    try { return String(JSON.parse(r.deger) ?? '') } catch { return r.deger }
  }, [v.Ayarlar])
  const [analizId, setAnalizId] = useState('')
  const analizDeneme = useMemo(() => v.Denemeler.find((d) => d.id === analizId) || null, [v.Denemeler, analizId])
  useEffect(() => {
    if (analizId && window.innerWidth < 1100) document.querySelector('.ks-dh-yan')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [analizId])
  const [bolum, setBolum] = useState(kayitli)
  useEffect(() => setBolum(kayitli), [kayitli])
  const bolumKaydet = () => {
    const m = bolum.trim()
    if (m !== kayitli) { kaydet('Ayarlar', { anahtar: 'hedef_bolum', deger: JSON.stringify(m) }); toast('Kaydedildi', { id: 'ayar-kaydedildi' }) }
  }

  return (
    <div className="koc-sayfa ks ks-genis">
      <div className="koc-baslik">
        <h1>Denemeler ve hedef</h1>
        <span className="kucuk">{v.Denemeler.length} deneme</span>
      </div>

      <div className="bolum" style={{ marginTop: 6 }}><h2>Hedef bölüm</h2></div>
      <div className="ks-bolum-giris">
        <input
          value={bolum} placeholder="Örneğin Ankara Üniversitesi, Hukuk" aria-label="Hedef bölüm"
          onChange={(e) => setBolum(e.target.value)} onBlur={bolumKaydet} onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
      </div>
      <p className="ks-aciklama">
        YÖK Atlas'tan bakıp elle gir: hedef bölümün sayfasında geçen yıl yerleşenlerin ortalama netleri yazıyor. Aşağıdaki tabloda her ders için hedef neti ve bu ortalamayı yaz.{' '}
        <a className="baglanti" href="https://yokatlas.yok.gov.tr/" target="_blank" rel="noreferrer">YÖK Atlas'ı aç</a>
      </p>

      <div className={`ks-dh-yerlesim ${analizDeneme ? 'analizli' : ''}`}>
      <div className="ks-iki">
        {(['TYT', 'AYT'] as Sinav[]).map((tur) => {
          const denemeler = v.Denemeler.filter((d) => d.tur === tur)
          const hedefler = v.Hedefler.filter((h) => h.sinav === tur)
          return (
            <section key={tur}>
              <div className="bolum"><h2>{tur} net gelişimi</h2><small>{denemeler.length} deneme</small></div>
              <Ozet denemeler={denemeler} hedefler={hedefler} />
              <Grafik tur={tur} denemeler={denemeler} hedefler={hedefler} />
              <DenemeListe denemeler={denemeler} secili={analizId} sec={(d) => setAnalizId(d.id === analizId ? '' : d.id)} />
              <div className="bolum" style={{ marginTop: 22 }}><h2>{tur} hedefe kalan</h2><small>son 3 denemenin ortalaması</small></div>
              <HedefTablo tur={tur} denemeler={denemeler} hedefler={hedefler} />
            </section>
          )
        })}
      </div>
      {analizDeneme && (
        <aside className="ks-dh-yan" aria-label="Deneme analizi">
          <Bas className="ks-dh-kapat" onClick={() => setAnalizId('')}>kapat</Bas>
          <DenemeAnaliz d={analizDeneme} />
        </aside>
      )}
      </div>
    </div>
  )
}
