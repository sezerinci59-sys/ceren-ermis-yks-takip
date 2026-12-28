// MSÜ (Askerî Öğrenci Aday Belirleme Sınavı) başvuru hatırlatması. Tarihler ayarlarda, koç değiştirebilir.
// "Başvurdum" yanıtı KocNotlari'nda "ms~<sınav yılı>" kimliğiyle durur (hedef_tip 'istek': not listelerine karışmaz).
import type { Ayarlar } from './hesap'
import { gunAy, gunEkle, gunFarki } from './tarih'
import type { Degisiklik, KocNotu } from './tipler'

const ON_HABER = 7 // başvuru açılmadan kaç gün önce haber verilir
const kimlik = (a: Ayarlar) => `ms~${a.msu_tarihi.slice(0, 4)}`

export const msuBasvurdu = (notlar: KocNotu[], a: Ayarlar) => notlar.find((n) => n.id === kimlik(a))
export const msuBasvurdum = (a: Ayarlar): Degisiklik => {
  const simdi = new Date().toISOString()
  return { tip: 'kaydet', sekme: 'KocNotlari', satir: { id: kimlik(a), tarih: simdi, hedef_tip: 'istek', hedef: 'msu', metin: 'başvurdum', okundu_tarihi: simdi } }
}
export const msuBasvuruSil = (a: Ayarlar): Degisiklik => ({ tip: 'sil', sekme: 'KocNotlari', satir: { id: kimlik(a) } })

const kalan = (n: number) => (n === 0 ? 'bugün son gün' : `${n} gün kaldı`)

/** O gün gösterilecek hatırlatma; zamanı değilse null. acik: şu an başvurulabiliyor */
export function msuHatirlatma(a: Ayarlar, gun: string): { baslik: string; metin: string; acik: boolean } | null {
  const { msu_basvuru_bas: bas, msu_basvuru_son: son, msu_gec_basvuru: gec } = a
  if (gun < gunEkle(bas, -ON_HABER) || gun > (gec > son ? gec : son)) return null
  if (gun < bas) return { baslik: `MSÜ başvurusu ${gunAy(bas)} günü açılıyor`, metin: `Son gün ${gunAy(son)}.`, acik: false }
  if (gun <= son) return { baslik: 'MSÜ başvurusu açık', metin: `Son gün ${gunAy(son)}, ${kalan(gunFarki(gun, son))}. Ücreti yatırmadan başvuru tamamlanmıyor.`, acik: true }
  if (gun < gec) return { baslik: `MSÜ geç başvurusu ${gunAy(gec)} günü`, metin: 'Normal başvuru bitti. Geç başvuru yalnız o gün yapılıyor.', acik: false }
  return { baslik: 'MSÜ geç başvurusu bugün', metin: 'Son şans, yarın başvurulamıyor.', acik: true }
}
