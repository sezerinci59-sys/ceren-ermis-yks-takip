import { beforeEach, describe, expect, it } from 'vitest'
import { sahteOrtamKur, type Ortam } from './sahte-google'
import { SEMA as ISTEMCI_SEMA, veriDuzelt } from '../../src/lib/sema'

let o: Ortam
let a: { ogrenci: string; koc: string }
beforeEach(() => { o = sahteOrtamKur(); a = o.hazir() })

const yaz = (anahtar: string, degisiklikler: unknown[]) => o.post({ islem: 'yaz', anahtar, degisiklikler })
const hepsi = (anahtar = a.koc) => o.post({ islem: 'hepsi', anahtar }).veri
const kaydet = (sekme: string, satir: Record<string, unknown>) => ({ tip: 'kaydet', sekme, satir })

describe('1 kurulum', () => {
  it('sekmeler, başlıklar, klasörler, PIN varsayılanları', () => {
    const o2 = sahteOrtamKur(); o2.ctx.kurulum()
    const t = o2.tablo()
    for (const [ad, sut] of Object.entries(o2.ctx.SEMA as Record<string, string[]>)) {
      const sh = t.getSheetByName(ad)!
      expect(sh, ad).toBeTruthy()
      expect(sh.getRange(1, 1, 1, sut.length).getValues()[0]).toEqual(sut)
      expect(sh.donduruldu).toBe(1)
    }
    expect(t.getSheetByName('Sayfa1')).toBeNull()
    expect(o2.ozellikler.get('OGRENCI_PIN')).toBe('DEGISTIR-1')
    expect(o2.ozellikler.get('KOC_PIN')).toBe('DEGISTIR-2')
    for (const k of ['KLASOR_ANA', 'KLASOR_YANLISLAR', 'KLASOR_KAYNAKLAR', 'KLASOR_DENEMELER']) expect(o2.ozellikler.get(k)).toBeTruthy()
    expect(o2.dosyalar.get(t.id)!.ebeveyn!.id).toBe(o2.ozellikler.get('KLASOR_ANA'))
  })
  it('ikinci çalıştırma idempotent, PIN ve veri bozulmaz', () => {
    yaz(a.koc, [kaydet('Istekler', { id: 'i1', metin: 'x' })])
    o.ozellikler.set('OGRENCI_PIN', 'benim')
    const oncekiOz = JSON.stringify([...o.ozellikler].filter(([k]) => !k.startsWith('OTURUM_')))
    const sekmeSayisi = o.tablo().getSheets().length
    o.ctx.kurulum()
    expect(o.tablo().getSheets().length).toBe(sekmeSayisi)
    expect(o.tablolar.size).toBe(1)
    expect(o.klasorler.size).toBe(1)
    expect(JSON.stringify([...o.ozellikler].filter(([k]) => !k.startsWith('OTURUM_')))).toBe(oncekiOz)
    expect(hepsi().Istekler).toHaveLength(1)
  })
})

describe('2 giris', () => {
  it('doğru PIN rol + anahtar döner', () => {
    const r = o.giris('1111'), k = o.giris('2222')
    expect(r).toMatchObject({ ok: true, rol: 'ogrenci' }); expect(r.anahtar.length).toBeGreaterThan(30)
    expect(k).toMatchObject({ ok: true, rol: 'koc' }); expect(r.bitis).toBeGreaterThan(Date.now())
  })
  it('yanlış PIN ve boş PIN: pin hatası', () => {
    expect(o.giris('0000')).toEqual({ ok: false, hata: 'pin' })
    expect(o.giris('')).toEqual({ ok: false, hata: 'pin' })
  })
  it('10 yanlıştan sonra cok_deneme (doğru PIN dahil)', () => {
    const t = sahteOrtamKur(); t.hazir(); t.onbellek.clear() // hazir() 2 başarılı giriş yaptı; sayaç sıfırlanır
    for (let i = 0; i < 10; i++) expect(t.giris('x' + i).hata).toBe('pin')
    expect(t.giris('x').hata).toBe('cok_deneme')
    expect(t.giris('1111').hata).toBe('cok_deneme')
  })
  it('başarılı girişler sayaca yazılmaz (öğrenci ve koç sık girse de kilitlenmez)', () => {
    const t = sahteOrtamKur(); t.hazir(); t.onbellek.clear()
    for (let i = 0; i < 20; i++) expect(t.giris(i % 2 ? '1111' : '2222').ok).toBe(true)
    for (let i = 0; i < 9; i++) t.giris('yanlis')
    expect(t.giris('1111').ok).toBe(true) // 9 yanlıştan sonra doğru PIN hâlâ girer
  })
})

describe('3 oturum', () => {
  it('anahtarsız / yanlış anahtar', () => {
    expect(o.post({ islem: 'hepsi' })).toEqual({ ok: false, hata: 'oturum' })
    expect(o.post({ islem: 'hepsi', anahtar: 'yanlis' })).toEqual({ ok: false, hata: 'oturum' })
  })
  it('süresi geçmiş anahtar reddedilir ve silinir', () => {
    o.ozellikler.set('OTURUM_eski', JSON.stringify({ rol: 'koc', bitis: Date.now() - 1 }))
    expect(o.post({ islem: 'hepsi', anahtar: 'eski' }).hata).toBe('oturum')
    expect(o.ozellikler.has('OTURUM_eski')).toBe(false)
  })
  it('cikis anahtarı geçersiz kılar', () => {
    expect(o.post({ islem: 'cikis', anahtar: a.ogrenci }).ok).toBe(true)
    expect(o.post({ islem: 'hepsi', anahtar: a.ogrenci }).hata).toBe('oturum')
    expect(o.post({ islem: 'hepsi', anahtar: a.koc }).ok).toBe(true)
  })
  it('bilinmeyen işlem ve bozuk JSON hata döner, patlamaz', () => {
    expect(o.post({ islem: 'x', anahtar: a.koc }).hata).toBe('bilinmeyen islem')
    expect(JSON.parse(o.ctx.doPost({ postData: { contents: '{bozuk' } }).getContent()).ok).toBe(false)
  })
})

describe('4 yaz + hepsi', () => {
  it('ekler, aynı id günceller (sadece verilen alanlar), siler', () => {
    yaz(a.koc, [kaydet('Calismalar', { id: 'c1', tarih: '2026-12-07', konu_id: 'k1', sure_dk: 30, dogru: 5, not: 'ilk' })])
    yaz(a.koc, [kaydet('Calismalar', { id: 'c1', dogru: 8 })])
    let c = hepsi().Calismalar
    expect(c).toHaveLength(1)
    expect(c[0]).toMatchObject({ id: 'c1', tarih: '2026-12-07', konu_id: 'k1', sure_dk: '30', dogru: '8', not: 'ilk' })
    yaz(a.koc, [kaydet('Calismalar', { id: 'c2' })])
    expect(hepsi().Calismalar).toHaveLength(2)
    yaz(a.koc, [{ tip: 'sil', sekme: 'Calismalar', satir: { id: 'c1' } }, { tip: 'sil', sekme: 'Calismalar', satir: { id: 'yok' } }])
    c = hepsi().Calismalar
    expect(c.map((x: any) => x.id)).toEqual(['c2'])
  })
  it('JSON alanları string saklanır ve veriDuzelt ile tipli okunur', () => {
    yaz(a.ogrenci, [
      kaydet('Yanlislar', { id: 'y1', konu_id: 'k', dosyalar: ['d1', 'd2'], cozuldu: true, tekrar_asamasi: 2 }),
      kaydet('Denemeler', { id: 'd1', tur: 'TYT', dersler: [{ ders: 'Mat', dogru: 10 }], yanlis_konular: [{ konu_id: 'k', adet: 2 }], toplam_net: 78.5 }),
    ])
    const ham = hepsi()
    const t = o.tablo()
    expect(typeof t.getSheetByName('Yanlislar')!.getRange(2, 7).getValues()[0][0]).toBe('string')
    expect(typeof t.getSheetByName('Denemeler')!.getRange(2, 5).getValues()[0][0]).toBe('string')
    const v: any = veriDuzelt(ham)
    expect(v.Yanlislar[0]).toMatchObject({ id: 'y1', dosyalar: ['d1', 'd2'], cozuldu: true, tekrar_asamasi: 2 })
    expect(v.Denemeler[0].dersler).toEqual([{ ders: 'Mat', dogru: 10 }])
    expect(v.Denemeler[0].yanlis_konular).toEqual([{ konu_id: 'k', adet: 2 }])
    expect(v.Denemeler[0].toplam_net).toBe(78.5)
    expect(v.Konular).toEqual([])
  })
  it('boş JSON alanı [] olur; null alan boş yazılır', () => {
    yaz(a.koc, [kaydet('Yanlislar', { id: 'y2', dosyalar: null })])
    expect((veriDuzelt(hepsi()) as any).Yanlislar[0].dosyalar).toEqual([])
  })
  it('Ayarlar: ilk sütun anahtar, id olarak kullanılır', () => {
    expect(o.ctx.SEMA.Ayarlar[0]).toBe('anahtar')
    yaz(a.koc, [kaydet('Ayarlar', { anahtar: 'tema', deger: 'a' })])
    yaz(a.koc, [kaydet('Ayarlar', { anahtar: 'tema', deger: 'b' }), kaydet('Ayarlar', { anahtar: 'x', deger: '1' })])
    expect(hepsi().Ayarlar).toEqual([{ anahtar: 'tema', deger: 'b' }, { anahtar: 'x', deger: '1' }])
    yaz(a.koc, [{ tip: 'sil', sekme: 'Ayarlar', satir: { anahtar: 'tema' } }])
    expect(hepsi().Ayarlar).toEqual([{ anahtar: 'x', deger: '1' }])
  })
  it('bilinmeyen sekme hata', () => {
    expect(yaz(a.koc, [kaydet('Yok', { id: '1' })]).ok).toBe(false)
  })
})

describe('5 yetki', () => {
  it('öğrenci Hedefler/DonemHedefleri yazamaz', () => {
    for (const s of ['Hedefler', 'DonemHedefleri']) {
      const r = yaz(a.ogrenci, [kaydet(s, { id: 'h1' })])
      expect(r.ok).toBe(false); expect(r.hata).toContain('yetki')
      expect(hepsi()[s]).toEqual([])
    }
  })
  it('öğrenci Ayarlar: yalnız izinli anahtarlar', () => {
    for (const k of ['tanisma_tamam', 'ogrenci_profili', 'konu_surumu', 'oto_taslak_plan']) {
      expect(yaz(a.ogrenci, [kaydet('Ayarlar', { anahtar: k, deger: '1' })]).ok, k).toBe(true)
    }
    for (const k of ['hedef_tarih', 'koc_ayari', 'oto_taslak', 'xoto_taslak_']) {
      expect(yaz(a.ogrenci, [kaydet('Ayarlar', { anahtar: k, deger: '1' })]).ok, k).toBe(false)
    }
  })
  it('reddedilen pakette hiçbir şey yazılmaz (atomik)', () => {
    const r = yaz(a.ogrenci, [kaydet('Istekler', { id: 'i' }), kaydet('Hedefler', { id: 'h' })])
    expect(r.ok).toBe(false); expect(hepsi().Istekler).toEqual([])
  })
  it('öğrenci Ayarlar anahtarsız satır: hata (çökmez)', () => {
    expect(yaz(a.ogrenci, [kaydet('Ayarlar', { deger: '1' })]).ok).toBe(false)
  })
  it('koç her sekmeye yazar', () => {
    for (const s of Object.keys(ISTEMCI_SEMA)) {
      const id = s === 'Ayarlar' ? { anahtar: 'a' } : { id: 'a' }
      expect(yaz(a.koc, [kaydet(s, id)]).ok, s).toBe(true)
    }
  })
})

describe('6 toplu yazma', () => {
  it('300 satır tek istekte, sonra karışık güncelle/sil/ekle', () => {
    const n = 300
    expect(yaz(a.koc, Array.from({ length: n }, (_, i) => kaydet('Konular', { id: 'k' + i, sira: i, konu: 'K' + i }))).ok).toBe(true)
    let k = hepsi().Konular
    expect(k).toHaveLength(n)
    expect(k.map((x: any) => x.id)).toEqual(Array.from({ length: n }, (_, i) => 'k' + i))
    const d: unknown[] = []
    for (let i = 0; i < n; i += 3) d.push({ tip: 'sil', sekme: 'Konular', satir: { id: 'k' + i } })
    for (let i = 1; i < n; i += 3) d.push(kaydet('Konular', { id: 'k' + i, durum: 'bitti' }))
    d.push(kaydet('Konular', { id: 'yeni', konu: 'Y' }))
    d.push({ tip: 'sil', sekme: 'Konular', satir: { id: 'yeni' } })
    d.push(kaydet('Konular', { id: 'yeni2' }))
    d.push(kaydet('Calismalar', { id: 'c' }))
    expect(yaz(a.koc, d).ok).toBe(true)
    k = hepsi().Konular
    expect(k).toHaveLength(200 + 1)
    expect(k.some((x: any) => Number(x.sira) % 3 === 0 && x.id !== 'yeni2')).toBe(false)
    expect(k.find((x: any) => x.id === 'k1')).toMatchObject({ durum: 'bitti', konu: 'K1' })
    expect(k[k.length - 1].id).toBe('yeni2')
    expect(hepsi().Calismalar).toHaveLength(1)
  })
  it('sil sonrası aynı istekte aynı id yeniden eklenirse', () => {
    yaz(a.koc, [kaydet('Istekler', { id: 'z', metin: 'eski' })])
    yaz(a.koc, [{ tip: 'sil', sekme: 'Istekler', satir: { id: 'z' } }, kaydet('Istekler', { id: 'z', metin: 'yeni' })])
    expect(hepsi().Istekler).toMatchObject([{ id: 'z', metin: 'yeni' }])
  })
  it('1000 satırı aşan veri (sekmenin varsayılan satır sınırı) yazılabilir', () => {
    const d = Array.from({ length: 1200 }, (_, i) => kaydet('Calismalar', { id: 'c' + i }))
    expect(yaz(a.koc, d).ok).toBe(true)
    expect(hepsi().Calismalar).toHaveLength(1200)
    expect(yaz(a.koc, [kaydet('Calismalar', { id: 'son' })]).ok).toBe(true)
    expect(hepsi().Calismalar).toHaveLength(1201)
  })
  it('kilit her yazmada bırakılır (hata olsa da)', () => {
    yaz(a.koc, [kaydet('Yok', {})])
    expect(yaz(a.koc, [kaydet('Istekler', { id: '1' })]).ok).toBe(true)
  })
})

describe('7 yukle', () => {
  const b64 = (n: number) => Buffer.alloc(n, 1).toString('base64')
  const yukle = (mime: string, n = 10, klasor = 'yanlislar') => o.post({ islem: 'yukle', anahtar: a.ogrenci, klasor, ad: 'a.bin', mime, base64: b64(n) })
  it('izinli türler', () => {
    for (const m of ['image/jpeg', 'image/png', 'image/webp', 'application/pdf', 'video/mp4', 'video/webm', 'video/quicktime']) {
      const r = yukle(m); expect(r.ok, m).toBe(true); expect(r.dosya_id).toBeTruthy()
    }
  })
  it('izinsiz tür / klasör reddedilir', () => {
    for (const m of ['image/gif', 'text/html', 'application/x-msdownload', 'image/jpegx', 'xapplication/pdf']) expect(yukle(m).ok, m).toBe(false)
    expect(yukle('image/png', 10, 'baska').ok).toBe(false)
  })
  it('paylaşım ANYONE_WITH_LINK/VIEW ve doğru klasör', () => {
    const r = yukle('image/png', 10, 'kaynaklar')
    const d = o.dosyalar.get(r.dosya_id)!
    expect(d.paylasim).toEqual({ access: 'ANYONE_WITH_LINK', permission: 'VIEW' })
    expect(d.ebeveyn!.id).toBe(o.ozellikler.get('KLASOR_KAYNAKLAR'))
    expect(d.blob!.mime).toBe('image/png')
  })
  it('26 MB sınırı', () => {
    expect(yukle('application/pdf', 26 * 1024 * 1024).ok).toBe(true)
    const r = yukle('application/pdf', 26 * 1024 * 1024 + 1)
    expect(r).toEqual({ ok: false, hata: 'dosya cok buyuk' })
  })
})

describe('8 SEMA eşleşmesi', () => {
  it('sekmeler ve sütun kümeleri istemciyle aynı', () => {
    const s = o.ctx.SEMA as Record<string, string[]>
    expect(Object.keys(s).sort()).toEqual(Object.keys(ISTEMCI_SEMA).sort())
    for (const ad of Object.keys(s)) expect([...s[ad]].sort(), ad).toEqual(Object.keys((ISTEMCI_SEMA as any)[ad]).sort())
  })
  it('sütun sırası da aynı', () => {
    for (const ad of Object.keys(o.ctx.SEMA)) expect(o.ctx.SEMA[ad]).toEqual(Object.keys((ISTEMCI_SEMA as any)[ad]))
  })
})

describe('9 hücre biçimi', () => {
  const alanlar = { id: 'p1', tarih: '2026-12-07', baslangic_saati: '09:00', bitis_saati: '10:30', hedef_soru: '40', sonraki_tekrar: '2026-12-10' }
  it('kurulumda tüm sütunlar metin biçimli', () => {
    const sh = o.tablo().getSheetByName('Plan')!
    expect(sh.hucre(5, 3).bicim).toBe('@')
  })
  it('yeni eklenen satırda tarih/saat metin kalır', () => {
    yaz(a.koc, [kaydet('Plan', alanlar)])
    expect(hepsi().Plan[0]).toMatchObject({ tarih: '2026-12-07', baslangic_saati: '09:00', bitis_saati: '10:30' })
  })
  it('güncellemede ve silme sonrası kayan satırlarda metin kalır', () => {
    yaz(a.koc, [kaydet('Plan', { ...alanlar, id: 'p0' }), kaydet('Plan', alanlar)])
    yaz(a.koc, [{ tip: 'sil', sekme: 'Plan', satir: { id: 'p0' } }, kaydet('Plan', { id: 'p1', baslangic_saati: '08:05' })])
    expect(hepsi().Plan[0]).toMatchObject({ id: 'p1', tarih: '2026-12-07', baslangic_saati: '08:05' })
  })
  it('1000. satırın ötesine eklenen satırlar da metin biçimli', () => {
    expect(yaz(a.koc, Array.from({ length: 1100 }, (_, i) => kaydet('Plan', { id: 'p' + i }))).ok).toBe(true)
    expect(yaz(a.koc, [kaydet('Plan', { id: 'son', baslangic_saati: '09:00' })]).ok).toBe(true)
    const p = hepsi().Plan
    expect(p[p.length - 1]).toMatchObject({ id: 'son', baslangic_saati: '09:00' })
  })
  it('mock kontrolü: biçimsiz hücreye "09:00" yazılırsa dönüşür (risk gerçek)', () => {
    const sh = o.tablo().getSheetByName('Plan')!
    sh.hucre(2000 > sh.maxRows ? 2 : 2, 1).bicim = 'Genel'
    sh.getRange(2, 1).setValues([['09:00']])
    expect(typeof sh.getRange(2, 1).getValues()[0][0]).toBe('object')
  })
})
