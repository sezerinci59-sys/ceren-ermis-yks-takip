// Koç: öğrencinin girdiği bir çalışma kaydının sayılarını düzeltir ya da kaydı siler. Yüzde ve öncelik kayıtlardan hesaplandığı için kendiliğinden güncellenir.
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { AltPanel, Bas, SayiGir } from '../../bilesenler/ortak'
import { coklu } from '../../lib/depo'
import { bosSay } from '../../lib/hesap'
import type { Calisma, Degisiklik } from '../../lib/tipler'

const kaydetD = (satir: Partial<Calisma>): Degisiklik => ({ tip: 'kaydet', sekme: 'Calismalar', satir: satir as Record<string, unknown> })

export default function KayitDuzelt({ kayit, ad, kapat }: { kayit: Calisma | null; ad: string; kapat: () => void }) {
  return (
    <AltPanel acik={!!kayit} kapat={kapat} baslik={ad || 'Kayıt'}>
      {kayit && <Form key={kayit.id} c={kayit} kapat={kapat} />}
    </AltPanel>
  )
}

function Form({ c, kapat }: { c: Calisma; kapat: () => void }) {
  const [d, setD] = useState({ cozulen: c.cozulen, dogru: c.dogru, yanlis: c.yanlis, bos: bosSay(c) })
  const [onay, setOnay] = useState(false)
  useEffect(() => {
    if (!onay) return
    const t = setTimeout(() => setOnay(false), 4000)
    return () => clearTimeout(t)
  }, [onay])
  const toplam = d.dogru + d.yanlis + d.bos
  // Yalnız çözülen girilmiş kayıtlar da olur (doğru ve yanlış bilinmiyor)
  const tutuyor = toplam === d.cozulen || toplam === 0
  const degisti = d.cozulen !== c.cozulen || d.dogru !== c.dogru || d.yanlis !== c.yanlis || d.bos !== bosSay(c)

  const kaydet = () => {
    const eski = { id: c.id, cozulen: c.cozulen, dogru: c.dogru, yanlis: c.yanlis, bos: c.bos }
    coklu([kaydetD({ id: c.id, ...d })])
    toast('Kayıt düzeltildi', { action: { label: 'Geri al', onClick: () => coklu([kaydetD(eski)]) } })
    kapat()
  }
  const sil = () => {
    coklu([{ tip: 'sil', sekme: 'Calismalar', satir: { id: c.id } }])
    toast('Kayıt silindi', { action: { label: 'Geri al', onClick: () => coklu([kaydetD(c)]) } })
    kapat()
  }

  return (
    <div className="kd">
      <SayiGir etiket="Çözülen" deger={d.cozulen} degis={(n) => setD({ ...d, cozulen: n })} ad="cozulen" />
      <SayiGir etiket="Doğru" deger={d.dogru} degis={(n) => setD({ ...d, dogru: n })} ad="dogru" />
      <SayiGir etiket="Yanlış" deger={d.yanlis} degis={(n) => setD({ ...d, yanlis: n })} ad="yanlis" />
      <SayiGir etiket="Boş" deger={d.bos} degis={(n) => setD({ ...d, bos: n })} ad="bos" />
      {!tutuyor && <p className="kd-uyari" role="alert">Doğru, yanlış ve boş toplamı {toplam}, çözülen {d.cozulen}. İkisi aynı olmalı.</p>}
      <div className="panel-dugmeler">
        <Bas className={`dugme ${onay ? 'kirmizi' : 'sade'}`} onClick={() => (onay ? sil() : setOnay(true))}>{onay ? 'Evet, sil' : 'Kaydı sil'}</Bas>
        <Bas className="dugme dolu" disabled={!tutuyor || !degisti} onClick={kaydet}>Kaydet</Bas>
      </div>
    </div>
  )
}
