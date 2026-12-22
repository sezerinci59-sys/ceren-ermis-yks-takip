// Koç: öğrenci ne zaman, hangi cihazdan girdi, ne kadar açık tuttu.
import { useEffect, useMemo } from 'react'
import { tazele, useDurum } from '../../lib/depo'
import { bugun, goreceli, gunAdi, gunAy, gunEkle, isoGun } from '../../lib/tarih'
import type { GirisKaydi } from '../../lib/tipler'
import '../../stiller/koc-girisler.css'

const ACIK_MS = 150_000 // son kayıt bu kadar yeniyse uygulama şu an açık sayılır
const gun = (g: GirisKaydi) => isoGun(new Date(g.baslangic))
const saat = (iso: string) => new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')
export function sureYaz(dk: number): string {
  const d = Math.round(dk)
  if (d < 1) return '1 dk altı'
  return d < 60 ? `${d} dk` : `${Math.floor(d / 60)} sa${d % 60 ? ` ${d % 60} dk` : ''}`
}
const topla = (l: GirisKaydi[]) => l.reduce((t, g) => t + g.sure_dk, 0)

export default function Girisler() {
  const d = useDurum()
  // Süre kayıtları diğer cihazları uyandırmaz; bu sayfa açıkken yarım dakikada bir tazelenir
  useEffect(() => {
    void tazele()
    const t = setInterval(() => { if (document.visibilityState === 'visible') void tazele() }, 30_000)
    return () => clearInterval(t)
  }, [])
  const liste = useMemo(() => [...d.veri.Girisler].sort((a, b) => (a.baslangic < b.baslangic ? 1 : -1)), [d.veri.Girisler])
  const acik = liste.filter((g) => Date.now() - Date.parse(g.bitis) < ACIK_MS)
  const son = [...liste].sort((a, b) => (a.bitis < b.bitis ? 1 : -1))[0]
  const gunler = Array.from({ length: 7 }, (_, i) => gunEkle(bugun(), -i))
  const cihazlar = [...new Set(liste.map((g) => g.cihaz))]

  return (
    <div className="koc-sayfa ks ks-dar gr">
      <div className="koc-baslik">
        <h1>Girişler</h1>
        <span className="kucuk">Sadece ekranın açık olduğu süre sayılır.</span>
      </div>
      {!son ? <p className="ks-bos">Henüz giriş kaydı yok. Öğrenci uygulamayı açınca burada görünür.</p> : (
        <>
          <p className="gr-simdi">
            {acik.length ? <span className="fos yesil">Şu an açık: {[...new Set(acik.map((g) => g.cihaz))].join(', ')}</span> : <>Son giriş {goreceli(son.bitis)}, {son.cihaz}</>}
          </p>
          <div className="bolum"><h2>Son 7 gün</h2></div>
          <div className="gr-kaydir">
            <table className="gr-tablo">
              <thead><tr><th>Gün</th>{cihazlar.map((c) => <th key={c}>{c}</th>)}<th>Toplam</th></tr></thead>
              <tbody>
                {gunler.map((g) => {
                  const o = liste.filter((x) => gun(x) === g)
                  return (
                    <tr key={g}>
                      <td>{g === bugun() ? 'Bugün' : `${gunAdi(g)}, ${gunAy(g)}`}</td>
                      {cihazlar.map((c) => { const l = o.filter((x) => x.cihaz === c); return <td key={c}>{l.length ? sureYaz(topla(l)) : '-'}</td> })}
                      <td><b>{o.length ? sureYaz(topla(o)) : 'girmedi'}</b></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <div className="bolum"><h2>Tüm girişler</h2></div>
          <ul className="cizgili gr-liste">
            {liste.slice(0, 50).map((g) => (
              <li key={g.id}><span>{gun(g) === bugun() ? 'Bugün' : gunAy(gun(g))}, {saat(g.baslangic)} - {saat(g.bitis)}</span><span>{g.cihaz}</span><b>{sureYaz(g.sure_dk)}</b></li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
