// Koç: öğrencinin uygulama için istekleri. Geliştirme listesi olarak da kullanılır.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Bas } from '../../bilesenler/ortak'
import { EkBuyuk } from '../../bilesenler/EkOnizleme'
import { kaydet, useVeri } from '../../lib/depo'
import { cevapGoruldu, cevaplandi } from '../../lib/koctan'
import { planIstegi } from '../../lib/planIstek'
import { goreceli } from '../../lib/tarih'
import type { Istek, IstekDurum } from '../../lib/tipler'
import '../../stiller/koc-istekler.css'

const DURUMLAR: { id: IstekDurum; ad: string }[] = [
  { id: 'yeni', ad: 'yeni' }, { id: 'okundu', ad: 'okundu' }, { id: 'yapildi', ad: 'yapıldı' }, { id: 'olmaz', ad: 'olmayacak' },
]

function Cevap({ istek }: { istek: Istek }) {
  const [m, setM] = useState(istek.cevap || '')
  const son = useRef(istek.cevap || '')
  const t = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(t.current), [])
  const degis = (y: string) => {
    setM(y)
    clearTimeout(t.current)
    t.current = setTimeout(() => { if (y !== son.current) { son.current = y; kaydet('Istekler', { id: istek.id, cevap: y }) } }, 600)
  }
  return (
    <label className="is-cevap">
      <span className="kucuk">Cevabın</span>
      <textarea rows={2} value={m} placeholder="Öğrenciye kısa bir cevap yaz" onChange={(e) => degis(e.target.value)} />
    </label>
  )
}

export default function Istekler() {
  const v = useVeri()
  const liste = useMemo(() => v.Istekler.filter((i) => !planIstegi(i)).sort((a, b) => (a.tarih < b.tarih ? 1 : -1)), [v.Istekler])
  return (
    <div className="koc-sayfa ks ks-dar is">
      <div className="koc-baslik">
        <h1>Geliştirme</h1>
        <span className="kucuk">Öğrencinin uygulama için istekleri. Geliştirme listesi olarak da kullanılır.</span>
      </div>
      {liste.length === 0 ? (
        <p className="ks-bos">Henüz istek yok.</p>
      ) : (
        <ul className="cizgili is-liste">
          {liste.map((i) => (
            <li key={i.id}>
              <div className="is-ust">
                <span className="kucuk">{goreceli(i.tarih)}</span>
                {i.durum === 'yeni' && <span className="fos kirmizi is-yeni">yeni</span>}
                {cevaplandi(i) && <span className="kucuk">{cevapGoruldu(i, v.KocNotlari) ? 'cevabını gördü' : 'cevabını henüz görmedi'}</span>}
              </div>
              {i.metin && <p className="is-metin">{i.metin}</p>}
              {i.dosyalar.length > 0 && <div className="is-ekler">{i.dosyalar.map((e) => <EkBuyuk key={e.id} ek={e} />)}</div>}
              <div className="secim" role="group" aria-label="Durum">
                {DURUMLAR.map((d) => (
                  <Bas key={d.id} aria-pressed={i.durum === d.id} onClick={() => i.durum !== d.id && kaydet('Istekler', { id: i.id, durum: d.id })}>{d.ad}</Bas>
                ))}
              </div>
              <Cevap istek={i} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
