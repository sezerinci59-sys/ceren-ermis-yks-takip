// Öğrencinin programdaki bir iş ya da boş saat için değişiklik isteği.
// Istekler sekmesinde durur; kimliği "pr~<gün>~<blok id ya da saat>~<rastgele>" (tabloya sütun eklememek için).
import type { Istek } from './tipler'

const ON = 'pr~'

export const planIstekKimligi = (tarih: string, hedef: string) => `${ON}${tarih}~${hedef}~${Math.random().toString(36).slice(2, 8)}`
export const planIstegi = (i: Pick<Istek, 'id'>) => i.id.startsWith(ON)
/** tarih: istenen gün; hedef: blok kimliği ya da boş yer için "14:00" */
export function planIstekYeri(i: Pick<Istek, 'id'>): { tarih: string; hedef: string } {
  const [, tarih = '', hedef = ''] = i.id.split('~')
  return { tarih, hedef }
}
export const planIstekAcik = (i: Istek) => planIstegi(i) && (i.durum === 'yeni' || i.durum === 'okundu')
