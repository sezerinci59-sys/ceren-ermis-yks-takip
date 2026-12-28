// Plan oluşturucu, gün sonu ceza/aktarma, kendiliğinden taslak
import { describe, expect, it } from 'vitest'
import konular from '../src/veri/konular.json'
import { gunSonuDegisiklikleri } from '../src/lib/devir'
import { VARSAYILAN_AYAR } from '../src/lib/hesap'
import { otoTaslak } from '../src/lib/otoplan'
import { bitisTahmini, EK_KONU, PARAGRAF, programHaftasi, tumProgram, telafiDoldur, telafiGunu } from '../src/lib/program'
import { gunEkle } from '../src/lib/tarih'
import { veriDuzelt } from '../src/lib/sema'
import type { PlanBlok } from '../src/lib/tipler'

const K = (konular as Record<string, unknown>[]).map((k) => ({ ...k, durum: 'baslanmadi' }))
const veri = (ek: Record<string, unknown[]> = {}) => veriDuzelt({ Konular: K, ...ek } as never)
const P = (id: string, tarih: string, b: string, e: string, durum = 'bekliyor', yayin = '2026-12-01', tip = 'konu') =>
  ({ id, tarih, baslangic_saati: b, bitis_saati: e, konu_id: 'k001', tip, durum, yayinlandi: true, yayin_tarihi: yayin })

describe('haftalık program', () => {
  const v = veri()
  const uret = (vv = v, gun = '2026-12-07', pzt = '2026-12-07', simdiDk = 0) => programHaftasi(vv, VARSAYILAN_AYAR, { haftaBasi: pzt, bugun: gun, simdiDk, onEk: 'o' })
  const bloklar = uret()
  const ders = (id: string) => v.Konular.find((k) => k.id === id)!.ders
  const SAY = /Matematik|Geometri|Fizik|Kimya|Biyoloji/
  const gunun = (l: PlanBlok[], g: number, bas: string, bit: string) => l.filter((b) => b.tarih === gunEkle('2026-12-07', g) && b.baslangic_saati >= bas && b.baslangic_saati < bit)
  it('10-13 düzeni: beş deneme, cumartesi inceleme, pazar boş', () => {
    const s = [0, 1, 2, 3, 4, 5].map((g) => gunun(bloklar, g, '10:00', '13:00'))
    expect(s.every((x) => x.length === 1 && x[0].baslangic_saati === '10:00' && x[0].bitis_saati === '13:00')).toBe(true)
    expect(s.map((x) => x[0].tip)).toEqual(['deneme', 'deneme', 'deneme', 'deneme', 'deneme', 'analiz'])
    ;['Dershane', 'TYT sözel', 'AYT sayısal', 'AYT sözel', 'TYT sayısal', 'Dershane'].forEach((m, i) => expect(s[i][0].serbest_gorev).toContain(m))
    expect(gunun(bloklar, 6, '00:00', '21:00')).toHaveLength(0)
  })
  it('gece konusu sıradaki iş gününün 14.00 konusudur; pazartesininki cumartesi gecesi', () => {
    for (let g = 0; g < 5; g++) expect(gunun(bloklar, g, '21:00', '24:00').map((b) => b.konu_id)).toEqual(gunun(bloklar, g + 1, '14:00', '16:00').map((b) => b.konu_id))
    expect(bloklar.some((b) => b.tarih === '2026-12-13')).toBe(false) // pazar izin
    const iki = uret(veri({ Plan: bloklar }), '2026-12-13', '2026-12-14')
    const cmt = gunun(bloklar, 5, '21:00', '24:00')
    expect(cmt.length).toBeGreaterThan(0)
    expect(gunun(iki, 7, '14:00', '16:00').map((b) => b.konu_id)).toEqual(cmt.map((b) => b.konu_id))
  })
  it('telafi cuması normal gün düzeninde ama yeni konu yok; kırmızı kalan konu o gün gelir', () => {
    expect(['2027-01-01', '2027-01-08', '2027-01-15', '2026-12-25', '2026-12-11'].map(telafiGunu)).toEqual([true, false, true, false, false])
    const l = uret(v, '2026-12-28', '2026-12-28').map((b) => ({ ...b, yayinlandi: true, durum: b.tarih < '2027-01-01' ? 'yapildi' as const : b.durum }))
    const cuma = l.filter((b) => b.tarih === '2027-01-01')
    expect([...new Set(cuma.map((b) => b.tip))].sort()).toEqual(['deneme', 'soru', 'video'])
    expect(new Set(cuma.map((b) => b.baslangic_saati)).size).toBeGreaterThanOrEqual(4)
    expect(cuma.some((b) => /telafi/i.test(b.serbest_gorev))).toBe(false)
    expect(telafiDoldur(veri({ Plan: l }), '2027-01-01')).toHaveLength(0)
    // salı 14.00 dersi kırmızı (videosu izlenmişti)
    const kirik = l.filter((b) => b.tarih === '2026-12-29' && b.tip === 'konu' && b.baslangic_saati < '16:00').map((b) => b.id)
    const vv = veri({ Plan: l.map((b) => (kirik.includes(b.id) ? { ...b, durum: 'atlandi' } : b)) })
    // Salı konusunun 16.30 pekiştirmesi yapıldıysa konu zaten çalışılmış sayılır; onu da kaldır
    const ids = l.filter((b) => kirik.includes(b.id)).map((b) => b.konu_id)
    vv.Plan = vv.Plan.filter((b) => !(b.tip === 'soru' && ids.includes(b.konu_id)))
    const d = telafiDoldur(vv, '2027-01-01')
    expect(d.map((x) => x.satir.konu_id)).toEqual(ids)
    expect(telafiDoldur(vv, '2027-01-08')).toHaveLength(0)
    const sonra = veri({ Plan: vv.Plan.map((b) => ({ ...b, ...(d.find((x) => x.satir.id === b.id)?.satir ?? {}) })) })
    expect(telafiDoldur(sonra, '2027-01-01')).toHaveLength(0)
  })
  it('16.30, 14.00 çalışmasının tersi; 1 ya da 2 konu', () => {
    for (let g = 0; g < 6; g++) {
      const o = gunun(bloklar, g, '14:00', '16:00'), i = gunun(bloklar, g, '16:30', '18:30').filter((b) => b.serbest_gorev !== PARAGRAF)
      for (const l of [o, i]) { expect([1, 2]).toContain(l.length); expect(new Set(l.map((b) => SAY.test(ders(b.konu_id)))).size).toBe(1) }
      expect(SAY.test(ders(o[0].konu_id))).not.toBe(SAY.test(ders(i[0].konu_id)))
      expect(o[o.length - 1].bitis_saati).toBe('16:00'); expect(i[i.length - 1].bitis_saati).toBe('18:30')
    }
  })
  it('iyiyim dediği konu anlatıma konmaz, soruya konur', () => {
    const iyi = veri({ Konular: K.map((k, i) => ({ ...k, seviye: i % 3 === 0 ? 2 : 1 })) })
    const l = uret(iyi), sev = (id: string) => iyi.Konular.find((k) => k.id === id)!.seviye
    expect(l.filter((b) => b.tip === 'konu' || b.tip === 'video').every((b) => sev(b.konu_id) !== 2)).toBe(true)
    expect(l.filter((b) => b.tip === 'soru').some((b) => sev(b.konu_id) === 2)).toBe(true)
  })
  it('kırmızı kalan konu yeniden programa girer, verilmiş konu girmez', () => {
    const o = gunun(bloklar, 0, '14:00', '16:00')[0]
    const sonraki = (durum: string) => uret(veri({ Plan: [{ ...o, durum }] }), '2026-12-08').filter((b) => b.tip === 'konu').map((b) => b.konu_id)
    expect(sonraki('yapilamadi')).toContain(o.konu_id)
    expect(sonraki('yapildi')).not.toContain(o.konu_id)
  })
  it('felsefe ve din ana sıraya girmez; haftada bir ek konu, ceza ve aktarma yok', () => {
    const ekDers = bloklar.filter((b) => b.konu_id && /Felsefe|Din/.test(ders(b.konu_id)))
    expect(ekDers).toHaveLength(1)
    expect(ekDers[0]).toMatchObject({ serbest_gorev: EK_KONU, tarih: '2026-12-09' })
    const d = gunSonuDegisiklikleri(veri({ Plan: [{ ...ekDers[0], yayinlandi: true, yayin_tarihi: '2026-12-01' }] }), '2026-12-10')
    expect(d).toEqual([{ tip: 'kaydet', sekme: 'Plan', satir: { id: ekDers[0].id, durum: 'atlandi' } }])
  })
  it('geçmiş gün ve bugünün geçmiş saatleri yazılmaz', () => {
    const l = uret(v, '2026-12-09', '2026-12-07', 20 * 60)
    expect(l.some((b) => b.tarih < '2026-12-09')).toBe(false)
    expect(l.filter((b) => b.tarih === '2026-12-09').every((b) => b.tip === 'video')).toBe(true)
  })
  it('hafta hafta gidince bütün konular sınavdan önce biter, konu iki kez anlatılmaz', () => {
    let plan: PlanBlok[] = [], pzt = '2026-12-21'
    for (; pzt < '2027-06-14'; pzt = gunEkle(pzt, 7)) {
      const y = uret(veri({ Plan: plan }), pzt, pzt)
      if (!y.some((b) => b.tip === 'konu' && b.serbest_gorev !== EK_KONU)) break
      plan = [...plan, ...y.map((b) => ({ ...b, durum: 'yapildi' as const }))]
    }
    const ana = plan.filter((b) => b.tip === 'konu' && b.serbest_gorev !== EK_KONU).map((b) => b.konu_id)
    expect(new Set(ana).size).toBe(ana.length)
    const konu = [...ana, ...plan.filter((b) => b.serbest_gorev === EK_KONU).map((b) => b.konu_id)]
    const eksik = v.Konular.filter((k) => !k.varsayilan_kapali && k.id !== 'k101' && !konu.includes(k.id))
    expect(plan.filter((b) => b.tip === 'konu' && b.serbest_gorev !== EK_KONU).every((b) => b.tarih <= '2027-04-30')).toBe(true)
    expect(bitisTahmini(v, VARSAYILAN_AYAR, '2026-12-21')! <= '2027-04-30').toBe(true)
    expect(eksik.map((k) => k.konu)).toEqual([])
  })
})

describe('sonuna kadar program', () => {
  const uygula = (plan: PlanBlok[], d: { tip: string; satir: Record<string, unknown> }[]) => {
    const m = new Map(plan.map((b) => [b.id, b]))
    for (const x of d) { if (x.tip === 'sil') m.delete(String(x.satir.id)); else m.set(String(x.satir.id), x.satir as unknown as PlanBlok) }
    return [...m.values()]
  }
  const GUN = '2026-12-21'
  const v0 = veri()
  const ilk = tumProgram(v0, VARSAYILAN_AYAR, { bugun: GUN })
  const plan = uygula([], ilk.degisiklikler)
  it('bütün konular bir kez, hedeften önce; hepsi taslak; tekrar basınca değişiklik yok', () => {
    const ana = plan.filter((b) => b.tip === 'konu' && b.serbest_gorev !== EK_KONU).map((b) => b.konu_id)
    expect(new Set(ana).size).toBe(ana.length)
    const hepsi = v0.Konular.filter((k) => !k.varsayilan_kapali && k.id !== 'k101' && !/Felsefe|Din/.test(k.ders))
    expect(hepsi.filter((k) => !ana.includes(k.id)).map((k) => k.konu)).toEqual([])
    expect(ilk.son <= '2027-04-30').toBe(true)
    expect(plan.every((b) => !b.yayinlandi)).toBe(true)
    expect(tumProgram(veri({ Plan: plan }), VARSAYILAN_AYAR, { bugun: GUN }).degisiklikler).toEqual([])
  })
  it('haftada üç paragraf; gün saatleri uzamaz, iş çakışmaz, 14.00 ve 16.30 hiç boş kalmaz', () => {
    const gunler = [...new Set(plan.map((b) => b.tarih))]
    for (const t of gunler) {
      const l = plan.filter((b) => b.tarih === t && b.tip !== 'video').sort((x, y) => x.baslangic_saati.localeCompare(y.baslangic_saati))
      for (let i = 1; i < l.length; i++) expect(l[i].baslangic_saati >= l[i - 1].bitis_saati, t).toBe(true)
      expect(l.filter((b) => b.serbest_gorev !== EK_KONU).at(-1)!.bitis_saati, t).toBe('18:30')
      expect(l.some((b) => b.baslangic_saati === '14:00') && l.some((b) => b.baslangic_saati === '16:30'), t).toBe(true)
    }
    const par = plan.filter((b) => b.serbest_gorev === PARAGRAF)
    expect(par.length).toBe((gunler.length / 6) * 3)
    expect(plan.filter((b) => b.konu_id === par[0].konu_id && b.tip === 'soru' && b.serbest_gorev !== PARAGRAF)).toEqual([])
    expect(par[0]).toMatchObject({ baslangic_saati: '16:30', bitis_saati: '17:00', hedef_soru: 20, tip: 'soru' })
  })
  it('yayınlanmış haftaya ve koçun elle değiştirdiğine dokunmaz; kırmızı kalan konu ileride yeniden gelir', () => {
    const yayin = plan.map((b) => (b.tarih <= '2026-12-27' ? { ...b, yayinlandi: true, yayin_tarihi: GUN, durum: 'yapildi' as const } : b))
    const kirik = yayin.find((b) => b.tarih === '2026-12-24' && b.tip === 'konu')!
    const elle = plan.find((b) => b.tarih === '2027-01-06' && b.tip === 'konu' && b.serbest_gorev === '')!
    const p2 = yayin
      .map((b) => (b.id === kirik.id ? { ...b, durum: 'atlandi' as const } : b.id === elle.id ? { ...b, id: 'pelle' } : b))
      .filter((b) => !(b.konu_id === kirik.konu_id && b.id !== kirik.id && b.yayinlandi))
    const d = tumProgram(veri({ Plan: p2 }), VARSAYILAN_AYAR, { bugun: '2026-12-27' }).degisiklikler
    const son = uygula(p2, d)
    expect(d.some((x) => String(x.satir.id) === 'pelle')).toBe(false)
    expect(d.filter((x) => p2.some((b) => b.id === x.satir.id && b.yayinlandi))).toEqual([])
    expect(son.filter((b) => b.konu_id === kirik.konu_id && b.tip === 'konu' && !b.yayinlandi)).toHaveLength(1)
    expect(son.filter((b) => b.konu_id === elle.konu_id && b.tip === 'konu')).toHaveLength(1)
  })
  it('paragraf yapılmazsa ceza var, aktarma yok', () => {
    const p = plan.find((b) => b.serbest_gorev === PARAGRAF)!
    const d = gunSonuDegisiklikleri(veri({ Plan: [{ ...p, yayinlandi: true, yayin_tarihi: p.tarih }] }), gunEkle(p.tarih, 1))
    expect(d.filter((x) => x.sekme === 'Cezalar')).toHaveLength(1)
    expect(d.some((x) => String(x.satir.id).endsWith('-d'))).toBe(false)
  })
})

describe('gün sonu ceza ve aktarma', () => {
  it('geç yayınlanan geçmiş blok cezasız ve aktarılmaz', () => {
    const d = gunSonuDegisiklikleri(veri({ Plan: [P('a', '2026-12-03', '09:00', '09:50', 'bekliyor', '2026-12-06')] }), '2026-12-06')
    expect(d.filter((x) => x.sekme === 'Cezalar')).toHaveLength(0)
    expect(d.filter((x) => String(x.satir.id).endsWith('-d'))).toHaveLength(0)
  })
  it('yapılmayan blok ceza alır ve ertesi güne aktarılır; ikinci çalıştırmada değişiklik yok', () => {
    const v = veri({ Plan: [P('b', '2026-12-07', '10:00', '11:00')] })
    const d = gunSonuDegisiklikleri(v, '2026-12-08')
    expect(d.find((x) => x.sekme === 'Cezalar')?.satir).toMatchObject({ id: 'z-b', dk: 60, puan: 1 })
    expect(d.find((x) => x.satir.id === 'b-d')?.satir).toMatchObject({ tarih: '2026-12-08', durum: 'bekliyor' })
    const sonra = veri({
      Plan: [{ ...P('b', '2026-12-07', '10:00', '11:00'), durum: 'atlandi' }, d.find((x) => x.satir.id === 'b-d')!.satir],
      Cezalar: [d.find((x) => x.sekme === 'Cezalar')!.satir],
    })
    expect(gunSonuDegisiklikleri(sonra, '2026-12-08')).toHaveLength(0)
  })
  it('aktarılmış blok tekrar aktarılmaz (çığ yok)', () => {
    const d = gunSonuDegisiklikleri(veri({ Plan: [P('x-d', '2026-12-05', '17:00', '17:50')] }), '2026-12-06')
    expect(d.filter((x) => x.sekme === 'Cezalar')).toHaveLength(1)
    expect(d.some((x) => String(x.satir.id).endsWith('-d-d'))).toBe(false)
  })
  it('deneme ve analiz aktarılmaz, ceza alır', () => {
    const d = gunSonuDegisiklikleri(veri({ Plan: [P('dn', '2026-12-08', '09:00', '11:45', 'bekliyor', '2026-12-01', 'deneme')] }), '2026-12-09')
    expect(d.filter((x) => x.sekme === 'Cezalar')).toHaveLength(1)
    expect(d.some((x) => x.satir.id === 'dn-d')).toBe(false)
  })
  it('aktarma haftayı aşmaz, boş yarım güne (Pazar) gitmez', () => {
    // Cumartesi 12.12'de: Cuma'dan kalan blok Cumartesiye sığar; Pazar (boş yarım gün) ve gelecek hafta yasak
    const p: unknown[] = [P('c', '2026-12-11', '10:00', '10:50')]
    for (let i = 0; i < 14; i++) p.push(P('s' + i, '2026-12-12', `${String(9 + i).padStart(2, '0')}:00`, `${String(9 + i).padStart(2, '0')}:59`))
    const d = gunSonuDegisiklikleri(veri({ Plan: p }), '2026-12-12')
    expect(d.filter((x) => x.sekme === 'Cezalar')).toHaveLength(1)
    expect(d.some((x) => x.satir.id === 'c-d')).toBe(false) // Cumartesi dolu, Pazar yasak, gelecek hafta yasak
  })
  it('aktarılan bloklar çakışmaz ve gece bloğundan önce biter', () => {
    const p: unknown[] = []
    for (let i = 0; i < 9; i++) p.push(P('b' + i, '2026-12-07', `${String(9 + i).padStart(2, '0')}:00`, `${String(9 + i).padStart(2, '0')}:50`))
    for (let i = 0; i < 8; i++) p.push(P('t' + i, '2026-12-08', `${String(9 + i).padStart(2, '0')}:00`, `${String(9 + i).padStart(2, '0')}:50`))
    p.push(P('g', '2026-12-08', '21:30', '23:00', 'bekliyor', '2026-12-01', 'video'))
    const d = gunSonuDegisiklikleri(veri({ Plan: p }), '2026-12-08')
    const kopya = d.filter((x) => String(x.satir.id).endsWith('-d')).map((x) => x.satir as unknown as PlanBlok)
    expect(kopya.length).toBeGreaterThan(0)
    for (const k of kopya) expect(k.tarih <= '2026-12-13', 'hafta içinde kalmalı').toBe(true)
    const hepsi = [...(p as PlanBlok[]).filter((b) => b.tarih >= '2026-12-08'), ...kopya]
    for (const x of hepsi) for (const y of hepsi) {
      if (x !== y && x.tarih === y.tarih) expect(x.baslangic_saati < y.bitis_saati && y.baslangic_saati < x.bitis_saati, `${x.id}/${y.id}`).toBe(false)
    }
    for (const k of kopya.filter((b) => b.tarih === '2026-12-08')) expect(k.bitis_saati <= '21:30').toBe(true)
  })
})

describe('kırmızı işaret', () => {
  it('yapamadım: ceza alır, açıklaması ayrı, konu aktarılır; gece işi aktarılmaz', () => {
    const d = gunSonuDegisiklikleri(veri({ Plan: [P('k', '2026-12-07', '14:00', '16:00', 'yapilamadi'), P('g', '2026-12-07', '21:30', '22:30', 'yapilamadi', '2026-12-01', 'video')] }), '2026-12-08')
    expect(d.find((x) => x.satir.id === 'z-k')?.satir).toMatchObject({ puan: 2, aciklama: 'yapamadı' })
    expect(d.some((x) => x.satir.id === 'k-d')).toBe(true)
    expect(d.some((x) => x.satir.id === 'g-d')).toBe(false)
  })
})

describe('kendiliğinden taslak', () => {
  const tanis = [{ anahtar: 'tanisma_tamam', deger: 'true' }]
  it('Pazar gelecek hafta; yayınlanmamış ve iki cihazda aynı', () => {
    const a = otoTaslak(veri(), '2026-12-13', 600)
    expect(a.filter((x) => x.sekme === 'Plan').length).toBeGreaterThan(20)
    expect(a.some((x) => x.sekme === 'Plan' && (x.satir.yayinlandi || String(x.satir.tarih) < '2026-12-14'))).toBe(false)
    expect(JSON.stringify(a)).toBe(JSON.stringify(otoTaslak(veri(), '2026-12-13', 600)))
  })
  it('hafta içi yalnız tanışma bitince ve kalan günlere', () => {
    expect(otoTaslak(veri(), '2026-12-15', 600)).toHaveLength(0)
    const d = otoTaslak(veri({ Ayarlar: tanis }), '2026-12-15', 23 * 60).filter((x) => x.sekme === 'Plan')
    expect(d.length).toBeGreaterThan(15)
    expect(d.every((x) => String(x.satir.tarih) > '2026-12-15')).toBe(true)
  })
  it('dolu haftaya ya da koçun sildiği haftaya dokunmaz', () => {
    expect(otoTaslak(veri({ Plan: [P('e', '2026-12-14', '09:00', '12:00')] }), '2026-12-13', 600)).toHaveLength(0)
    expect(otoTaslak(veri({ Ayarlar: [{ anahtar: 'oto_taslak_2026-12-14', deger: 'true' }] }), '2026-12-13', 600)).toHaveLength(0)
  })
})

describe('ödül', () => {
  const odul = { id: 'x1', tarih: '2026-12-08', baslangic_saati: '19:00', bitis_saati: '23:00', konu_id: '', serbest_gorev: 'Ödül: bu akşam serbestsin', tip: 'serbest', durum: 'bekliyor', yayinlandi: true, yayin_tarihi: '2026-12-01' }
  it('ceza almaz, kapanmaz, aktarılmaz', () => {
    expect(gunSonuDegisiklikleri(veri({ Plan: [odul] }), '2026-12-09')).toEqual([])
    expect(gunSonuDegisiklikleri(veri({ Plan: [{ ...odul, serbest_gorev: 'Kitap oku' }] }), '2026-12-09').some((d) => d.sekme === 'Cezalar')).toBe(true)
  })
})
