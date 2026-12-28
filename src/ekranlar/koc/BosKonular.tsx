// Koç: öğrencinin AYT matematik denemelerinde boş bıraktığı konular ve her konunun programdaki yeri.
import { useMemo } from 'react'
import { guncelPlan } from '../../lib/bekleyen'
import { bosDenemeler, bosYaniti } from '../../lib/bosKonular'
import { useVeri } from '../../lib/depo'
import { bugun, gunAy } from '../../lib/tarih'
import type { Konu, PlanBlok } from '../../lib/tipler'
import '../../stiller/bos-konular.css'

function yeri(k: Konu | undefined, plan: PlanBlok[], gun: string): string {
  if (!k) return ''
  if (k.durum === 'bitti' || k.durum === 'tekrarda' || plan.some((b) => b.konu_id === k.id && b.tip === 'konu' && b.durum === 'yapildi')) return 'işlendi'
  const ileri = plan.filter((b) => b.konu_id === k.id && b.tarih >= gun && b.durum === 'bekliyor').sort((x, y) => x.tarih.localeCompare(y.tarih))
  const ders = ileri.find((b) => b.tip === 'konu')
  if (ders) return `dersi ${gunAy(ders.tarih)}`
  const soru = ileri.find((b) => b.tip === 'soru' || b.tip === 'tekrar')
  return soru ? `soru çözümü ${gunAy(soru.tarih)}` : 'planda yok'
}

export default function BosKonular() {
  const v = useVeri()
  const denemeler = useMemo(() => bosDenemeler(v).slice(0, 3).map((d) => ({ ...d, yanit: bosYaniti(v, d.anahtar) })), [v])
  const konular = useMemo(() => new Map(v.Konular.map((k) => [k.id, k])), [v.Konular])
  const plan = useMemo(() => guncelPlan(v.Plan), [v.Plan])
  if (!denemeler.length) return null
  return (
    <section aria-labelledby="bk-b">
      <div className="oz-bolum"><h2 id="bk-b">Boş bıraktığı konular</h2><small>AYT matematik denemeleri</small></div>
      {denemeler.map((d) => {
        const yazilan = (d.yanit || []).reduce((t, x) => t + x.n, 0)
        return (
          <div key={d.anahtar} className="bk-deneme">
            <p><b>{gunAy(d.tarih)}</b>, {d.bos} boş. {d.yanit === null ? 'Konularını henüz yazmadı.' : !yazilan ? 'Yazmadan kapattı.' : yazilan < d.bos ? `${d.bos - yazilan} boşun konusunu yazmadı.` : ''}</p>
            {yazilan > 0 && (
              <ul className="cizgili bk-koc">
                {[...d.yanit!].sort((x, y) => y.n - x.n).map((x) => (
                  <li key={x.k}><span>{konular.get(x.k)?.konu || 'Konu'}</span><span>{x.n} boş</span><span className="kucuk">{yeri(konular.get(x.k), plan, bugun())}</span></li>
                ))}
              </ul>
            )}
          </div>
        )
      })}
    </section>
  )
}
