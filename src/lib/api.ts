// Apps Script sunucusuyla konuşan katman.
// VITE_API_URL boşsa "deneme modu": sunucu tarayıcının içinde taklit edilir (veri sadece bu cihazda).

import type { Degisiklik, Rol } from './tipler'
import { anahtarAlan, SEMA } from './sema'
import { API_ADRESI } from '../yapilandirma'

// VITE_DENEME=1 (testler): gerçek sunucuya hiç bağlanma, deneme modunda çalış
const URL_ = import.meta.env?.VITE_DENEME ? '' : (import.meta.env?.VITE_API_URL as string | undefined)?.trim() || API_ADRESI.trim()
export const denemeModu = !URL_

export const DENEME_PIN = { ogrenci: '1111', koc: '2222' }

export class SunucuHatasi extends Error {
  kod: string
  constructor(kod: string) { super(kod); this.kod = kod }
}

type Cevap = { ok: boolean; hata?: string; [k: string]: unknown }

async function istek(govde: Record<string, unknown>): Promise<Cevap> {
  if (denemeModu) return demoSunucu(govde)
  const r = await fetch(URL_, {
    method: 'POST',
    // text/plain: tarayıcı ön kontrol (CORS preflight) yapmaz, Apps Script ile sorunsuz çalışır
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(govde),
    redirect: 'follow',
  })
  if (!r.ok) throw new SunucuHatasi('ag')
  return r.json()
}

function kontrol(c: Cevap): Cevap {
  if (!c.ok) throw new SunucuHatasi(c.hata || 'bilinmeyen')
  return c
}

export type OturumCevabi = { rol: Rol; anahtar: string; bitis: number }
const oturumdan = (c: Cevap): OturumCevabi => ({ rol: c.rol as Rol, anahtar: c.anahtar as string, bitis: c.bitis as number })

/** Uygulamada PIN en az 4 hane; sunucu en az 6 karakter istediği için kısa PIN sabit bir ön ekle tamamlanır */
export const PIN_EN_AZ = 4
export const sunucuPini = (pin: string) => (pin.length < 6 ? `koc-${pin}` : pin)

/** Koç PIN'iyle giriş */
export async function girisIstek(pin: string): Promise<OturumCevabi> {
  return oturumdan(kontrol(await istek({ islem: 'giris', pin: denemeModu ? pin : sunucuPini(pin) })))
}

/** Sunucu durumu: koç PIN'i belirlenmiş mi? */
export async function durumIstek(): Promise<{ kocPinVar: boolean }> {
  const c = kontrol(await istek({ islem: 'durum' }))
  return { kocPinVar: !!c.kocPinVar }
}

/** Koç PIN'ini ilk kez belirle (sadece henüz yoksa) */
export async function kocPinBelirleIstek(pin: string): Promise<OturumCevabi> {
  return oturumdan(kontrol(await istek({ islem: 'kocPinBelirle', pin: sunucuPini(pin) })))
}

/** Öğrenci: adresi açan cihaz doğrudan girer */
export async function ogrenciAcIstek(): Promise<OturumCevabi> {
  return oturumdan(kontrol(await istek({ islem: 'ogrenciAc' })))
}

/** Öğrenci telefonu: bağlantı linkindeki kodla oturum aç (tek kullanımlık) */
export async function baglanIstek(baglanti: string): Promise<OturumCevabi> {
  return oturumdan(kontrol(await istek({ islem: 'baglan', baglanti })))
}

/** Koç: öğrenci telefonu için tek kullanımlık bağlantı kodu üret */
export async function ogrenciBaglantisiIstek(anahtar: string): Promise<{ baglanti: string; bitis: number }> {
  const c = kontrol(await istek({ islem: 'ogrenciBaglantisi', anahtar }))
  return { baglanti: c.baglanti as string, bitis: c.bitis as number }
}

/** Koç: bağlı bütün öğrenci telefonlarını çıkar */
export async function ogrenciCihazlariniCikarIstek(anahtar: string) {
  kontrol(await istek({ islem: 'ogrenciCihazlariniCikar', anahtar }))
}

/** Koç PIN'ini değiştir */
export async function kocPinDegistirIstek(anahtar: string, eski: string, yeni: string) {
  kontrol(await istek({ islem: 'kocPinDegistir', anahtar, eski: sunucuPini(eski), yeni: sunucuPini(yeni) }))
}

/** Öğrencinin telefonda açacağı bağlantı linki */
export function baglantiLinki(kod: string): string {
  return `${location.origin}${location.pathname}#/baglan/${kod}`
}

export async function hepsiIstek(anahtar: string) {
  const c = kontrol(await istek({ islem: 'hepsi', anahtar }))
  return { veri: c.veri as Record<string, Record<string, unknown>[]>, surum: surumden(c) }
}

/** Eski sunucu kodu sürüm göndermez: null */
const surumden = (c: Cevap) => (typeof c.surum === 'number' ? c.surum : null)

/** Veri sürümü: başka bir cihaz bir şey değiştirdi mi? (çok hafif istek) */
export async function surumIstek(anahtar: string): Promise<number | null> {
  return surumden(kontrol(await istek({ islem: 'surum', anahtar })))
}

export async function yazIstek(anahtar: string, degisiklikler: Degisiklik[]) {
  return surumden(kontrol(await istek({ islem: 'yaz', anahtar, degisiklikler })))
}

export async function yukleIstek(anahtar: string, d: { klasor: string; ad: string; mime: string; base64: string }) {
  const c = kontrol(await istek({ islem: 'yukle', anahtar, ...d }))
  return c.dosya_id as string
}

export async function cikisIstek(anahtar: string) {
  try { await istek({ islem: 'cikis', anahtar }) } catch { /* önemli değil */ }
}

/** Drive küçük resim adresi */
export const kucukResim = (driveId: string, en = 1200) => `https://drive.google.com/thumbnail?id=${driveId}&sz=w${en}`
export const driveAdres = (driveId: string) => `https://drive.google.com/file/d/${driveId}/view`

/* ---------------- Deneme modu sunucusu ---------------- */

const DEMO_ANAHTAR = 'yks-demo-sunucu'
const demoGecikme = () => new Promise((r) => setTimeout(r, 250 + Math.random() * 350))

function demoOku(): Record<string, Record<string, unknown>[]> {
  try { return JSON.parse(localStorage.getItem(DEMO_ANAHTAR) || '{}') } catch { return {} }
}

const demoSurum = () => Number(localStorage.getItem('yks-demo-surum') || 1)

async function demoSunucu(g: Record<string, unknown>): Promise<Cevap> {
  await demoGecikme()
  if (!navigator.onLine) throw new SunucuHatasi('ag')
  const islem = g.islem as string
  if (islem === 'giris') {
    const rol = g.pin === DENEME_PIN.ogrenci ? 'ogrenci' : g.pin === DENEME_PIN.koc ? 'koc' : null
    if (!rol) return { ok: false, hata: 'pin' }
    return { ok: true, rol, anahtar: `demo-${rol}`, bitis: Date.now() + 14 * 864e5 }
  }
  if (islem === 'durum') return { ok: true, kocPinVar: true }
  if (islem === 'kocPinBelirle') return { ok: false, hata: 'pin_var' }
  if (islem === 'baglan') {
    const kod = String(g.baglanti || '')
    const kullanilan = JSON.parse(localStorage.getItem('yks-demo-baglanti') || '[]') as string[]
    if (!kod.startsWith('demo') || kullanilan.includes(kod)) return { ok: false, hata: 'baglanti' }
    localStorage.setItem('yks-demo-baglanti', JSON.stringify([...kullanilan, kod]))
    return { ok: true, rol: 'ogrenci', anahtar: 'demo-ogrenci', bitis: Date.now() + 365 * 864e5 }
  }
  const anahtar = String(g.anahtar || '')
  if (!anahtar.startsWith('demo-')) return { ok: false, hata: 'oturum' }
  const db = demoOku()
  if (islem === 'surum') return { ok: true, surum: demoSurum() }
  if (islem === 'hepsi') {
    const v: Record<string, unknown[]> = {}
    for (const s of Object.keys(SEMA)) v[s] = db[s] || []
    return { ok: true, veri: v, surum: demoSurum() }
  }
  if (islem === 'yaz') {
    for (const d of g.degisiklikler as Degisiklik[]) {
      const k = anahtarAlan(d.sekme)
      const liste = (db[d.sekme] ||= [])
      const i = liste.findIndex((r) => r[k] === d.satir[k])
      if (d.tip === 'sil') { if (i >= 0) liste.splice(i, 1); continue }
      if (i >= 0) liste[i] = { ...liste[i], ...d.satir }
      else liste.push({ ...d.satir })
    }
    localStorage.setItem(DEMO_ANAHTAR, JSON.stringify(db))
    localStorage.setItem('yks-demo-surum', String(demoSurum() + 1))
    return { ok: true, surum: demoSurum() }
  }
  if (islem === 'yukle') {
    // Deneme modunda dosya Drive'a gitmez; tarayıcıda kalır.
    return { ok: true, dosya_id: '' }
  }
  if (islem === 'cikis') return { ok: true }
  if (islem === 'ogrenciBaglantisi') {
    if (anahtar !== 'demo-koc') return { ok: false, hata: 'yetki' }
    return { ok: true, baglanti: 'demo' + Math.random().toString(36).slice(2, 14), bitis: Date.now() + 7 * 864e5 }
  }
  if (islem === 'ogrenciCihazlariniCikar' || islem === 'kocPinDegistir') return anahtar === 'demo-koc' ? { ok: true } : { ok: false, hata: 'yetki' }
  return { ok: false, hata: 'bilinmeyen islem' }
}
