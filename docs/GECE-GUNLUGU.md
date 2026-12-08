# Gece geliştirme günlüğü

Kullanıcı uyurken 30 dakikada bir çalışan geliştirme turlarının kaydı. Her turda: ne yapıldı, ne test edildi, ne doğrulanamadı.

## İş listesi (öncelik sırasıyla)

Durum: [ ] bekliyor, [~] sürüyor, [x] bitti

### Devam eden (alt ajanlar)
- [x] Konu tamlık kontrolü (Sonnet): docs/KONU-TAMLIK-KONTROLU.md
- [x] Öğrenci: tanışma ekranı, ayarlar/istekler, Bugün'de video ve "dünden kaldı" (Sonnet)
- [x] Koç: ceza görünümü, İstekler sayfası, gece bloğu/ceza ayarları, profil (Sonnet)

### Sıradaki
- [x] Konu tamlık önerilerini uygula (emin olunanları; yeni konular sabit kimlikle eklenmeli, mevcut kimlikler değişmemeli)
- [x] KULLANIM.md: Ceren için tek sayfa kullanım rehberi
- [x] Lighthouse (telefon): performans, PWA, erişilebilirlik skorları
- [ ] 4x CPU yavaşlatma ile akıcılık testi (Konular listesi kaydırma, damga, panel açılışı)
- [x] Dosya boyutu: ana paket ~187 KB gzip; konular.json ve motion bölünebilir mi
- [ ] Tasarım yasak listesi denetimi (şartname bölüm 2), sonucu bu dosyaya
- [ ] Türkçe kontrolü: tarih biçimi, gün/ay adları, İ/ı dönüşümleri (otomatik test)

### Verimlilik fikirleri (kendi değerlendirmem)
1. [x] **Yanlış eklerken konu otomatik seçilsin:** şu anki plan bloğunun konusu varsayılan gelsin. En sık işlemde 1 dokunuş kazanç.
2. **Sayaç bitince blok kapanışı tek ekranda:** "Kaç soru çözdün?" panelinde "bloğu bitti say" varsayılan açık olsun.
3. [x] **"Şimdi" düğmesi:** Bugün ekranında şu anki bloğun yanında büyük "Başla"; panel açmadan sayaca gitsin.
4. [x] **Pazar gecesi taslak hafta:** koç girmese de Pazar akşamı gelecek hafta için taslak otomatik oluşsun (yayınlamak yine koçta).
5. [x] **Haftalık rapor metni:** koç özetinde "Metni kopyala" düğmesi: WhatsApp'a yapıştırılacak sade haftalık özet.
6. **Yanlış tekrarında foto büyük gelsin:** tekrar zamanı gelen yanlışta önce soru, cevap gizli; "çözebildim/çözemedim" tek dokunuş.

## Tur kayıtları

### Tur 1 (7 Aralık, 23.10 UTC)
- Limit yüzünden duran üç alt ajan (konu kontrolü, öğrenci ekranları, koç ekranları) kaldığı yerden devam ettirildi.
- KULLANIM.md yazıldı (Ceren için tek sayfa).
- Lighthouse, canlı site, telefon profili: **performans 82, erişilebilirlik 100, en iyi uygulamalar 100, SEO 90**. FCP 1,9 sn, LCP 2,1 sn, TBT 620 ms, CLS 0. Ölçüm bu sunucunun ağ katmanı üzerinden yapıldı; gerçek telefonda farklı çıkabilir.
- Konu listesi (63 KB) ana paketten ayrıldı, sadece ilk kurulumda yükleniyor. Ana paket 187 → 183 KB (gzip).
- Sıradaki: öğrenci ekranlarını tembel yükleme (App.tsx ajan bitince), sonra Lighthouse tekrar.

### Tur 2 (7 Aralık, 23.40 UTC)
- Üç alt ajan bitti, ekran görüntülerine bakıldı, derleme temiz, hepsi yayında:
  - **Tanışma ekranı:** önce "kendini anlat" (hedef, günlük saat, uyku saati, zorlandığı dersler, son netler), sonra ders ders "bilmiyorum / biraz / iyiyim" ve isteğe bağlı başarı yüzdesi. Cevaplar öncelik hesabına giriyor.
  - **Öğrenci ayarları:** istek/öneri gönderme, koçun cevabını görme, tanışmayı tekrar açma, çıkış.
  - **Bugün:** video blokları, "dünden kaldı" işareti, dünün ceza satırı.
  - **Koç:** haftalık özette ceza bölümü, plan takviminde ceza/yapılmadı/aktarıldı işaretleri, İstekler sayfası, gece bloğu ve ceza ayarları, öğrenci profili, konu haritasında tanışma özeti.
- **Konu tamlık kontrolü:** eksik ders/ünite yok. 2027 YKS 19-20 Haziran (ÖSYM duyurusu). 2026 ÖSYM AYT kitapçığına göre Tarih-1 kapsamı doğru. Ayrıntı: docs/KONU-TAMLIK-KONTROLU.md
- **Uygulanan (iki kaynakla desteklenen 3 öneri):** TYT Problemler 7 alt başlığa, TYT Fizik elektrik 2 başlığa, AYT Kimya denge 3 başlığa ayrıldı. Konu sayısı 272 → 281. Alt başlıkların ortalama soru sayısı eşit bölündü (tahmin, notta yazıyor).
- **Konu listesi sürümü:** konulara sabit kimlik verildi; cihazdaki eski liste açılışta kendiliğinden güncelleniyor (eksikler eklenir, öğrencinin durumuna dokunulmaz). Eski veriyle test edildi: 272 → 281, bitmiş konunun durumu korundu.
- **Uygulanmayan (tek kaynaklı, emin değil):** 6 eksik konu önerisi (ör. Sözcük Grupları, Geleneksel Türk Tiyatrosu), Cumhuriyet edebiyatının bölünmesi, TYT Tarih "Çağdaş Türk ve Dünya Tarihi"nin silinmesi. Koç kararı gerekir.
- **Hız:** Bugün dışındaki öğrenci ekranları ayrı parçalarda ve açılıştan sonra arka planda yükleniyor. Ana paket 183 → 171 KB (gzip).
- **Lighthouse (canlı, telefon, iki ölçüm):** performans **95 ve 98** (önce 82), TBT 20–30 ms (önce 620), LCP 2,0–2,6 sn, erişilebilirlik 100, en iyi uygulamalar 100, SEO 90.
- Doğrulanamayan: gerçek iPhone/iPad'de dokunmatik uzun basma ve kaydırma, gerçek Apps Script/Drive (kurulum bekliyor).

### Tur 3 (8 Aralık, ~00.00 UTC)
- **Video izleme yayında:** Videolar ekranı, konu detayında "Konu anlatımı", gece bloğunda oynatıcı, "İzledim" ile çalışma kaydı. Koçun eklediği YouTube linki listenin başında.
- **Video eşleme betiği** (YouTube'da Türkçe arama, alakasız/kısa/uzun eleme, izlenme × beğeni oranı sıralaması, konu başına 3 video): 131/281 konu bitti, sürüyor. Bitince src/veri/videolar.json'a konacak.
- **Puanlayıcı kuruldu** (docs/PUANLAMA.md, Opus denetçi). **İlk puan: 74/100** (1: 16, 2: 14, 3: 10, 4: 12, 5: 7, 6: 6, 7: 9). Ayrıntı: docs/PUANLAMA-GECMISI.md
- Düzeltilen (benim): **haksız ceza hatası** — hafta ortası oluşturulan plan geçmiş günleri içeriyordu, öğrenci görmediği bloklar için ceza alıyordu. Artık: geçmiş günlere plan yazılmıyor; bloklara yayın tarihi eklendi, kendi gününden sonra yayınlanan blok ceza almıyor; ceza puanı yuvarlaması düzeltildi; aktarılan bloklar sığmazsa sonraki güne geçiyor, çakışma yok. İki senaryoyla test edildi (0 haksız ceza, 0 çakışma, ikinci çalıştırmada 0 değişiklik).
- Verimlilik 1 yapıldı: **yanlış eklerken o anki plan bloğunun konusu seçili geliyor** (test: blok konusu otomatik seçildi).
- Sonnet ajanına verilen (sürüyor): Bugün'de "Şimdi" satırı ve plansız gün önerileri, dokunma alanları ≥ 44 px, kontrast, fosfor anlam tutarlılığı, damga anındaki takılma.
- Not: Apps Script şemasına Plan.yayin_tarihi eklendi (kurulumda yeni kod yapıştırılıp kurulum bir kez çalıştırılmalı).

### Tur 4 (8 Aralık, ~00.05 UTC)
- **Arayüz düzeltmeleri yayında** (puanlama tur 1 bulguları): Bugün'de "Şimdi / Sıradaki" satırı ve tek dokunuşla Başla/İzle; plansız günde öncelikli 3 konu önerisi; bugünün çalışma özeti; bütün dokunma alanları ≥ 44 px (7 ekranda axe temiz); okunacak soluk metinler koyulaştırıldı; "dünden kaldı" fosforsuz, kaydırma ipucu yeşil, konu haritasında öncelik kırmızı değil; damga anında uzun görev 13 → 1 (4x CPU yavaşlatma ölçümü). Ekranlar artık sadece veri değişince yeniden çiziliyor (senkron durumu değişince değil).
- **Videolar tamam:** 281 konunun hepsine toplam 835 Türkçe konu anlatımı eşlendi (YouTube araması, izlenme × beğeni oranı × alaka; KPSS/ALES/DGS videoları elendi; emojiler temizlendi). Yöntem: docs/VIDEO-SECIMI.md, betik: araclar/yt_esle.py. Gerçek veriyle konu detayında doğrulandı. Video verisi ayrı parça (40 KB gzip), açılışı yavaşlatmıyor.
- **Doğrulanamayan:** videoların içeriği izlenerek kontrol edilmedi (seçim başlık eşleşmesiyle); bu sunucudan YouTube küçük resim ve oynatıcı açılamıyor, telefonda görünmesi bekleniyor.
- Puanlama tur 2 başlatıldı.

### Tur 5 (8 Aralık, ~00.35 UTC)
- Puanlama tur 2 sürüyor (Opus denetçi).
- **Pazar taslağı:** Pazar günü gelecek hafta boşsa uygulama kendiliğinden taslak hafta hazırlıyor (47 blok; yayınlanmaz, koç yayınlar). Kimlikler sabit: iki cihaz aynı anda açsa aynı taslak çıkıyor, çift kayıt yok. Test: Pazar 47 blok, Pazartesi 0, hafta doluysa 0, iki çalıştırmada aynı kimlikler.
- **Raporu kopyala:** koç haftalık özetinde tek düğmeyle WhatsApp'a yapıştırılacak sade rapor (çalışma süresi, soru ve doğruluk, plan oranı, ceza, en çok yanlış 3 konu, son TYT/AYT denemesi). Pano içeriği Playwright ile okunarak doğrulandı.

### Tur 6 (8 Aralık, ~00.50 UTC)
- **Puanlama tur 2: 91/100** (tur 1: 74). Alanlar: tasarım 18, işlev 17, kullanım 14, performans 15, akıcılık 9, Türkçe/erişilebilirlik 9, veri 9. Tur 1 sorunlarının hepsi düzelmiş ya da büyük ölçüde düzelmiş (haksız ceza, Şimdi satırı, 44 px, fosfor anlamları, damga uzun görevleri, videolar).
- Tur 2 bulgularına göre düzeltilen:
  - **Ceza toplamı** blok blok yuvarlanmıyor; toplam dakikadan hesaplanıyor (örnek: 5,5 yerine doğru değer 5,7).
  - **Aktarma mesajı** artık gerçeği yazıyor: "Yapılmayanlar aktarıldı: 2 blok bugüne, 1 blok Perşembe gününe."
  - **Gün sonu sınırı:** aktarılan blok gece video bloğundan (yoksa 23.00'ten) önce bitmeli, sığmazsa sonraki güne; gece yarısına blok yığılmıyor. Test: 9 blokluk senaryoda çakışma 0.
  - **"dünden kaldı"** kırmızı değil, soluk mürekkep (kırmızı azaldı).
  - **Dokunma alanı:** "Konu ara" 346x44, Videolar "geri" 44x44 (ölçüldü).
  - **Giriş ekranında grafik paketi inmiyor:** arka plan ön yüklemesi sadece giriş yapılmışsa, grafik (Denemeler) sadece açılınca.
- **Düzeltilmeyen, bilinçli:** el yazısında "r" harfinin "n"ye benzemesi. Arşivdeki üç Mutlu sürümünde de aynı; bu, MEB bitişik eğik yazısının standart "r"si. Fontu kullanıcı seçti, değiştirilmedi.
- Not: yerel testte görünen 3 istek hatası i.ytimg.com (YouTube küçük resimleri) — bu sunucunun ağ kısıtı, telefonda sorun değil.

### Tur 7 (8 Aralık, ~01.10 UTC)
- **Puanlama tur 3: 92/100 — hedefe ulaşıldı** (tasarım 19, işlev 17, kullanım 13, performans 15, akıcılık 9, Türkçe/erişilebilirlik 9, veri 10). Lighthouse telefon performans 99.
- Payı sıfır olduğu için tur 3 bulguları da kapatıldı:
  - **Ceza toplamı** artık her yerde (Bugün, koç özeti, rapor) tek fonksiyondan: toplam yapılmayan dakika / 60 × saat başı ceza. Test: 7 × 50 dk = 5,8.
  - **Aktarma çığı yok:** bir blok en fazla bir kez aktarılıyor; aktarılan blok yine yapılmazsa ceza alır ama tekrar taşınmaz. Test edildi.
  - **Silinen otomatik taslak geri gelmiyor:** her hafta için bir kez üretiliyor (Ayarlar'da işaret). Aktarılan bloklar gelecek haftayı "dolu" saydırmıyor. Test edildi.
  - Koç özetinde yüzde "%75" biçiminde; rapor satırında yapılmayan süre ve ceza puanı birlikte; Videolar arama kutusu ve "Raporu kopyala" 44 px; plan bloklarında yarım kesilen satır yok.
- Apps Script: öğrenci "oto_taslak_" ayarını yazabiliyor (Code.gs güncellendi).

## Sabah özeti (8 Aralık, 07.30 TR)

**Not:** Oturumun sunucusu gece yenilendi; 03.31'den (TR) sonraki zamanlanmış turlar çalışmadı. Son iş 03.31'de yayınlanmıştı, kayıp yok.

### Gece bitenler (hepsi yayında)
- Tanışma ekranı, öğrenci ayarları ve istekler, koç İstekler sayfası
- Gece video bloğu (21.30–23.00), gün sonu ceza ve yapılmayanları aktarma (haksız ceza ve çığ düzeltildi)
- **281 konuya 835 Türkçe konu anlatımı videosu** (izlenme × beğeni × alaka), Videolar ekranı, uygulama içinde izleme
- Konu listesi kontrolü: eksik ders/ünite yok; 3 konu alt başlıklara ayrıldı (272 → 281)
- Bugün'de "Şimdi" satırı, plansız gün önerileri, yanlış eklerken o anki bloğun konusu seçili
- Pazar günü otomatik taslak hafta, koç özetinde "Raporu kopyala"
- KULLANIM.md (Ceren için), puanlama cetveli

### Puan geçmişi (bağımsız denetçi, docs/PUANLAMA-GECMISI.md)
74 → 91 → **92/100** (hedef 92). Son turun bulguları da düzeltildi; yeniden ölçülmedi.
Son canlı ölçüm (07.30): Lighthouse telefon **performans 99, erişilebilirlik 100, en iyi uygulamalar 100, SEO 90**; öğrenci ve koç ekranlarının hepsi hatasız açılıyor.

### Doğrulanamayanlar
- Gerçek iPhone/iPad'de dokunmatik kaydırma, uzun basma, titreşim, kamera.
- YouTube oynatma ve küçük resimler (bu sunucudan erişilemiyor); videoların içeriği izlenerek kontrol edilmedi.
- Gerçek Apps Script ve Drive (kurulum bekliyor).

### Senin kararın gerekenler
1. **Kurulum:** KURULUM.md 1–2. adımlar (Apps Script). Code.gs gece değişti, en güncelini yapıştır.
2. **Tek kaynaklı 6 konu önerisi** (docs/KONU-TAMLIK-KONTROLU.md): eklensin mi?
3. **El yazısında "r"** MEB bitişik yazısındaki gibi "n"ye benziyor; font kalsın mı?
