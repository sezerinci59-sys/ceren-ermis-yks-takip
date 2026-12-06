# Ekran yazım kuralları (alt ajanlar için)

Proje: Ceren Ermiş YKS Takip. Mezun bir öğrencinin (EA, YKS 2027) telefonda kullandığı çalışma defteri, ayrıca koç paneli.
Tam şartname: `docs/SARTNAME.md`. Önce onu oku, sonra bu dosyayı.

## Kesin kurallar

1. **Yapay zeka yapmış gibi görünmeyecek.** YASAK: gradyan, neon, buzlu cam, gölgeli yuvarlak beyaz kartlar, emoji, sparkle/robot/beyin ikonu,
   "AI / akıllı / asistan / öneri motoru" kelimeleri, pazarlama dili ("Hedeflerine ulaş!"), motivasyon pop-up'ı, her başlığa ikon, simetrik 3'lü kart.
   Kutu yerine **çizgi ve boşluk** kullan. Liste = `<ul className="cizgili">`.
2. **Defter kimliği** (`src/stiller/temel.css` değişkenleri ve sınıfları):
   - Zemin `--kagit`, yazı `--murekkep`, tek vurgu `--kirmizi` (sadece önemli yerde).
   - Başlıklar ve büyük rakamlar el yazısı: `.baslik-el`, `.el` (font: Mutlu). Bölüm başlığı: `<div className="bolum"><h2>Başlık</h2><small>sağ bilgi</small></div>`.
   - Gövde, konu adları, sayılar: IBM Plex Sans (varsayılan). Sayılar `tabular-nums` (zaten body'de).
   - Mutlu fontunda `·` (orta nokta) bozuk çıkar; el yazısı metinde kullanma. Genel olarak virgül tercih et.
   - **Üç fosfor, her birinin tek anlamı var:** `<span className="fos yesil">` yapıldı/bitti/çözüldü, `fos sari` tekrar zamanı, `fos kirmizi` yanlış/çözülmedi.
   - Kareli doku `.kareli` sadece ekran üst başlığında, her yerde değil.
   - İkon gerekiyorsa `@phosphor-icons/react`, `weight="light"`, az kullan.
3. **Akıcılık:**
   - Tüm basılabilir öğeler `Bas` bileşeni (`src/bilesenler/ortak.tsx`): basınca 0.97'ye küçülür, yayla döner.
   - Animasyonlar `motion/react` ile, yay tabanlı (`YAY`, `YAY_YUMUSAK`). Sadece `transform` ve `opacity` anime et. Yükseklik animasyonu gerekirse `layout` kullan.
   - Alttan panel: `AltPanel` (vaul tabanlı, aşağı çekince kapanır).
   - Bildirim: `toast('...')` (`sonner`), kısa, sade cümle.
   - Titreşim: `titret()` (`src/lib/depo.ts`), sadece konu bitirme ve yanlış kaydetmede.
   - Dönen yükleme çarkı YOK. Her işlem iyimser: `kaydet()` çağır, ekran anında güncellenir, gönderim arka planda.
4. **Veri** (`src/lib/depo.ts`, `src/lib/tipler.ts`, `src/lib/hesap.ts`):
   - Okuma: `const v = useVeri()` → `v.Konular`, `v.Calismalar`, `v.Yanlislar`, `v.Denemeler`, `v.Plan`, `v.Kaynaklar`, `v.KocNotlari`, `v.Hedefler`, `v.DonemHedefleri`. Hesapları `useMemo` ile yap.
   - Yazma: `kaydet('Sekme', { id, ...alanlar })` (yoksa ekler, varsa sadece verilen alanları günceller), `sil('Sekme', id)`, çoklu için `coklu([...])`. Yeni kimlik: `yeniId('y')`.
   - Ayarlar: `useAyarlar()`. Öncelik puanı: `useOncelik()` → `Map<konuId, {puan,...}>`.
   - Tekrar: `konuBittiGuncelleme`, `konuTekrarYapildi`, `yanlisIlkTekrar`, `yanlisTekrarSonucu`, `tekrarZamaniGeldi` (hesap.ts).
   - Net: `net(d, y)`, `denemeNet`, `netYaz`, `DENEME_DERSLERI`.
   - Öğrenci sadece `yayinlandi === true` plan bloklarını görür.
   - Kapalı testler: `acikKonu(konu, ayarlar)` false ise öğrenci o konuyu görmez.
   - Dosya: `dosyaKuyrugaEkle(blob, {...})` yerelde saklar ve arka planda yükler; önizleme için `yerelDosya(ekId)` ya da `kucukResim(drive_id)` (api.ts).
5. **Tarih/metin** (`src/lib/tarih.ts`): veri `yyyy-aa-gg`, ekranda `noktali()` (gg.aa.yyyy), `uzunGun()` ("Pazar, 6 Aralık"), `saatYaz()` ("13.30"), `goreceli()` ("dün 22.14").
   Büyük/küçük harf için `buyuk()`/`kucuk()` (Türkçe İ/ı). Arama için `aramaMetni()`.
6. **Türkçe arayüz metni** doğal ve günlük olsun, çeviri kokmasın. "Kaydet", "Yaptım", "Kaydır", "Vazgeç". Sen değil "sen" diliyle, samimi ama sade.
7. **Erişilebilirlik:** dokunma alanı en az 44px, `aria-label` gereken yerde, renk tek başına anlam taşımasın (fosforun yanında metin de olsun).
8. Yeni CSS'i kendi ekranına ait dosyaya yaz: `src/stiller/<ekran>.css`, ekran dosyasında import et. Ortak dosyalara (`temel.css`, `bilesenler.css`, `ortak.tsx`, `lib/*`) dokunma; ihtiyaç varsa raporunda yaz.
9. Bitince `npx tsc -b` ve `npx vite build` hatasız geçmeli.
