// "25 boşun hangi konulardandı?" kartı: boşlu her AYT matematik denemesinden sonra Bugün ekranının başında çıkar.
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { AltPanel, Bas } from '../../bilesenler/ortak'
import { BOS_DERSLERI, bosYanitiSil, bosYanitla, type BosDeneme } from '../../lib/bosKonular'
import { coklu, useVeri } from '../../lib/depo'
import { acikKonu, useAyarlar } from '../../lib/hesap'
import { gunAy } from '../../lib/tarih'
import '../../stiller/bos-konular.css'

export default function BosKonuKarti({ deneme }: { deneme: BosDeneme }) {
  const v = useVeri()
  const a = useAyarlar()
  const [acik, setAcik] = useState(false)
  const [say, setSay] = useState<Record<string, number>>({})
  const dersler = useMemo(
    () => BOS_DERSLERI.map((ders) => ({ ders, konular: v.Konular.filter((k) => k.ders === ders && acikKonu(k, a)).sort((x, y) => x.sira - y.sira) })).filter((d) => d.konular.length),
    [v.Konular, a],
  )
  const toplam = Object.values(say).reduce((t, n) => t + n, 0)
  const kalan = Math.max(0, deneme.bos - toplam)
  const degis = (id: string, fark: 1 | -1) => setSay((s) => ({ ...s, [id]: Math.max(0, (s[id] || 0) + fark) }))

  const kapat = () => {
    coklu([bosYanitla(deneme.anahtar, [])])
    toast('Kapatıldı', { action: { label: 'Geri al', onClick: () => coklu([bosYanitiSil(deneme.anahtar)]) } })
  }
  const kaydet = () => {
    coklu([bosYanitla(deneme.anahtar, Object.entries(say).filter(([, n]) => n > 0).map(([k, n]) => ({ k, n })))])
    toast('Kaydedildi, koçun görecek')
  }

  return (
    <section className="bk-kart" aria-label="Boş bıraktığın konular">
      <div className="bk-ust">
        <h2 className="el">{deneme.bos} boşun hangi konulardandı?</h2>
        <Bas className="bk-kapat" aria-label="Yazmadan kapat" onClick={kapat}>×</Bas>
      </div>
      <p className="kucuk">{gunAy(deneme.tarih)} AYT matematik denemesi</p>
      <Bas className="dugme dolu bk-ac" onClick={() => setAcik(true)}>{toplam ? 'Devam et' : 'Konuları seç'}</Bas>

      <AltPanel acik={acik} kapat={() => setAcik(false)} baslik="Boş bıraktığın konular">
        <p className="bk-sayac" aria-live="polite"><b>{toplam} / {deneme.bos}</b> {kalan ? 'boş yazıldı. Hepsini hatırlamıyorsan bildiklerini yaz.' : 'boş yazıldı, tamam.'}</p>
        <div className="bk-liste" data-vaul-no-drag>
          {dersler.map((d) => (
            <div key={d.ders}>
              <h3 className="kucuk">{d.ders}</h3>
              <ul className="cizgili">
                {d.konular.map((k) => {
                  const n = say[k.id] || 0
                  return (
                    <li key={k.id} className={n ? 'secili' : ''}>
                      <span className="bk-ad">{k.konu}</span>
                      <Bas className="sayi-dugme" aria-label={`${k.konu} azalt`} disabled={!n} onClick={() => degis(k.id, -1)}>−</Bas>
                      <span className="bk-n" aria-label={`${k.konu}: ${n} boş`}>{n || ''}</span>
                      <Bas className="sayi-dugme" aria-label={`${k.konu} artır`} disabled={!kalan} onClick={() => degis(k.id, 1)}>+</Bas>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="panel-dugmeler">
          <Bas className="dugme sade" onClick={() => setAcik(false)}>Sonra</Bas>
          <Bas className="dugme dolu" disabled={!toplam} onClick={kaydet}>Kaydet</Bas>
        </div>
      </AltPanel>
    </section>
  )
}
