// Konu anlatımı videosu: gömülü oynatıcı (VideoOynatici) ve liste satırı (VideoSatir).

import { Bas } from './ortak'
import { kisaSayi, kucukResimAdresi, sureYazi, useIzlenenler, videoIzledim, type VideoOge } from '../lib/videolar'
import '../stiller/videolar.css'

function ustBilgi(v: VideoOge): string {
  return [v.kanal, v.sure_sn ? sureYazi(v.sure_sn) : '', v.izlenme ? `${kisaSayi(v.izlenme)} izlenme` : ''].filter(Boolean).join(', ')
}

/** youtube-nocookie gömme, altında bilgi ve "İzledim" */
export function VideoOynatici({ video, konuId, planId, izlendiSonra }: { video: VideoOge; konuId: string; planId?: string; izlendiSonra?: () => void }) {
  const izlenen = useIzlenenler()
  const izlendi = izlenen.has(video.id)
  const izledim = () => {
    if (izlendi) return
    videoIzledim(video, konuId, planId)
    izlendiSonra?.()
  }
  return (
    <div className="vd-oynatici">
      <div className="ek-youtube">
        <iframe
          key={video.id}
          src={`https://www.youtube-nocookie.com/embed/${video.id}`}
          title={video.baslik}
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
      <h3 className="vd-baslik">{video.baslik}</h3>
      <p className="vd-meta">
        {video.kanal}
        {video.koc && <span className="vd-koc">koç ekledi</span>}
      </p>
      <p className="vd-meta">
        {[video.sure_sn ? sureYazi(video.sure_sn) : '', video.izlenme ? `${kisaSayi(video.izlenme)} izlenme` : '', video.begeni ? `${kisaSayi(video.begeni)} beğeni` : ''].filter(Boolean).join(', ')}
      </p>
      <div className="vd-eylem">
        {izlendi ? (
          <span className="fos yesil vd-izlendi">izlendi</span>
        ) : (
          <Bas className="dugme dolu" onClick={izledim}>İzledim</Bas>
        )}
      </div>
    </div>
  )
}

/** Küçük resim, başlık, kanal, süre ve izlenme. Dokununca onAc çağrılır. */
export function VideoSatir({ video, onAc, buyuk = false }: { video: VideoOge; onAc: () => void; buyuk?: boolean }) {
  const izlendi = useIzlenenler().has(video.id)
  return (
    <Bas className={`vd-satir ${buyuk ? 'buyuk' : ''}`} onClick={onAc} aria-label={`${video.baslik}${izlendi ? ', izlendi' : ''}`}>
      <span className="vd-kucuk">
        <img src={kucukResimAdresi(video.id)} alt="" loading="lazy" decoding="async" />
        {izlendi && <span className="vd-cizgi" aria-hidden />}
      </span>
      <span className="vd-yazi">
        <span className="vd-satir-baslik">{video.baslik}</span>
        <span className="vd-meta">{ustBilgi(video)}</span>
        <span className="vd-etiketler">
          {video.koc && <span className="vd-koc">koç ekledi</span>}
          {izlendi && <span className="fos yesil">izlendi</span>}
        </span>
      </span>
    </Bas>
  )
}
