# Puanlama geçmişi

### Tur 1, 2026-12-07 23:35 UTC
Toplam: 74/100  (1: 16/20, 2: 14/20, 3: 10/15, 4: 12/15, 5: 7/10, 6: 6/10, 7: 9/10)

Ölçülen sürüm: canlı site. Ölçüm sırasında yayın değişti: önce index-i2k-5dQs.js, sonra 8186a4e (video) ile index-vIiEH91z.js. Video akışı ve son Lighthouse yeni sürümde tekrarlandı. Betikler ve ekran görüntüleri: /tmp/claude-0/s/147428197107/scratchpad/denetci/ (ekran/ altında).

Kanıtlar:
- **1 Tasarım:** Hesaplanmış stillerde (Bugün, Konular, Denemeler, Ekle) gradyan olarak yalnızca kareli doku ve fosfor çizgisi var. backdrop-filter yok, emoji yok. Tek gölge koç notundaki 1 px'lik çizgi. Fontlar IBM Plex Sans, Mutlu ve damgada Fraunces; Inter yok. Ekranlar defter kimliğinde ve tutarlı, şablon görünümü yok (a-05, a-06, k-ozet, k-plan-yayinli). Eksiler:
  - Kırmızı fosfor "yanlış/çözülmedi" dışında da kullanılıyor: "dünden kaldı" etiketi, sola kaydırınca çıkan kırmızı "Bitti" yazısı (bitti anlamı yeşildir) ve konu haritasındaki kırmızı öncelik dolgusu (k-ogr-bugun-plan-full, a-07, k-konular). −3.
  - Mutlu fontunda "r" harfi "n" gibi okunuyor: "yks defteni", "Ayarlan", "İstek ve öneni", "Konulan". −1.
- **2 İşlev:** Bu akışlar uçtan uca çalıştı:
  - Giriş, ardından tanışmaya yönlendirme, 15 ders ve özet ("41 iyi, 79 biraz, 53 bilmiyorum").
  - Hızlı kayıt: Calismalar satırı (7D 3Y, net 6,25 doğru).
  - Fotolu yanlış: Yanlislar satırı ve önizleme (f-konu-detay-yanlis).
  - Kaydırarak bitirme: damga, durum bitti, ilk tekrar ertesi gün; "Geri al" geri çeviriyor.
  - TYT deneme: Türkçe 30/8/2 = 28, Matematik 25/10/5 = 22,5, toplam 57, doğru hesap. Soru sayısını aşan giriş engelleniyor.
  - Koç planı: "Haftayı oluştur" 47 blok yazdı, "Yayınla" sonrası öğrenci Bugün'de 16 blok ve koç notu göründü.
  - Çevrimdışı: kayıt ekranda kaldı, "çevrimdışı, 1 kayıt bekliyor" yazdı. Çevrimdışı sayfa yenilemesi açıldı. Bağlantı gelince sunucuya gitti, çift kayıt yok (Calismalar 3/3 benzersiz).

  Yanlış davranış ve hesaplar (db-b.json):
  - Hafta ortasında (Salı) "Haftayı oluştur" geçmiş günü (Pazartesi) de planladı. Yayınlayınca öğrenci hiç görmediği 8 blok için anında ceza aldı ("Dün 7,3 saat yapılmadı, 8,5 ceza puanı"). 0,5'e yukarı yuvarlama 7,33 saati 8,5 puana çıkarıyor. −3.
  - Aktarılan bloklar üst üste biniyor: 21.30–23.00 videonun içinde 22.59; ayrıca 23.00, 23.09 ve 23.09 bloklarının hepsi 23.59'da bitiyor. Gün 16 bloka çıkıyor. −3.
  - Ek not: Aynı konu (Türev) için koç özeti "4 yanlış", öğrenci konu detayı "5 yanlış" diyor; iki ekran farklı tanım kullanıyor.
- **3 Kullanım:**
  - Hızlı kayıt 5 dokunuşta bitiyor (+, konu, doğru alanı, yanlış alanı, Kaydet) ve klavyeden sayı giriliyor. Konu seçili kalıyor.
  - Geri al var. Boş durum metinleri sade ve doğru. Alt panel aşağı çekince kapanıyor.
  - Video izleme yok: src/veri/videolar.json içeriği `{}`. Video bloğunun panelinde video öğesi 0 (v2-video-panel). Konu detayında "Bu konu için video bulunamadı" yazıyor.
  - Plan yokken Bugün ekranı sadece "Bugün için plan yok" diyor (a-05, a-18b). O gün yapılan çalışma da görünmüyor; öğrenci "şimdi ne yapmalıyım" sorusuna cevap bulamıyor.
- **4 Performans:** Lighthouse mobil, canlı giriş ekranında (oturum dışı) ölçüldü. Eski sürüm 99 ve 95; yeni sürüm 94 (LCP 2,7 s, TBT 40 ms). Erişilebilirlik 100, en iyi uygulamalar 100, SEO 90 (meta description yok). İç ekranlar Lighthouse ile ölçülemedi.
- **5 Akıcılık:**
  - Geçişler yay tabanlı. Hesaplanmış transition-property yalnızca transform. MotionConfig reducedMotion="user" ve CSS'te reduce kuralı var.
  - 4x CPU yavaşlatma ile Konular kaydırma: tekerlekle 0 uzun görev; dokunmatik kaydırmada 1 uzun görev (70 ms), 6 kare 34 ms'yi aştı.
  - Damga anı: 3 uzun görev (204, 222, 166 ms), en uzun kare 217 ms. İmza anında gözle görülür takılma var.
- **6 Türkçe/erişilebilirlik:**
  - Tarih gg.aa.yyyy, "Salı, 8 Aralık", BİTTİ'deki İ doğru. Metinler doğal Türkçe.
  - axe sonuçları: Denemeler ders düğmelerinde 9 kontrast hatası (#9a978f, oran 2,54), damgada 1 hata (4,1).
  - 44 px altı dokunma alanları: alt menü bağlantıları 78x37 (her ekranda), Konular filtreleri 34 px yükseklik, "Hızlı" 30 px ve TYT/AYT 28 px genişlik.
- **7 Veri:**
  - Gerçek PIN kodda yok, apps-script/Code.gs Script Properties'ten okuyor. Kodda yalnızca deneme PIN'i var ve ekranda da yazıyor.
  - İyimser kayıt, kuyruk ve birleştirme var. Yeniden deneme 2, 5, 15, 60 sn aralıkla. Ceza ve aktarma kimlikleri sabit. Çift kayıt ölçümde çıkmadı.
  - Konu sürüm güncellemesinin (konulariTohumla) veriyi bozmadığı sadece kodda okundu, ölçülmedi. −1.

En çok puan kaybettiren sorunlar:
1. **Plan üretimi ve gün sonu cezası yanlış.** Hafta ortasında oluşturulan plan geçmiş günleri de içeriyor. Yayınlanınca öğrenci görmediği bloklar için ceza alıyor ve bu bloklar bugüne üst üste yığılıyor (23.09'da iki blok, 22.59 ile videonun çakışması).
   - Nerede: src/lib/plan.ts (haftaOlustur), src/ekranlar/koc/PlanDuzenleyici.tsx (olustur), src/lib/devir.ts (gunSonuDegisiklikleri, yerBul).
   - Düzeltme:
     - Plan üretiminde bugünden önceki günleri atla.
     - Ceza ve aktarmayı yalnızca o gün bitmeden yayınlanmış bloklara uygula: yayın tarihini sakla ya da yayın anında geçmiş blokları "atlandı" olmadan kapat.
     - yerBul sığmayan bloğu 23.09'a kıstırmasın, ertesi güne ya da "yerleşmedi" listesine koysun.
     - Ceza yuvarlamasını toplamda yap.
   - Kazanç: +6 (alan 2).
2. **Bugün ekranı bir sonraki adımı göstermiyor, video izleme çalışmıyor.** Plan yokken ekran boş kalıyor, o gün yapılanlar görünmüyor. Video bloğunda video yok çünkü videolar.json boş.
   - Nerede: src/ekranlar/ogrenci/Bugun.tsx, src/veri/videolar.json.
   - Düzeltme:
     - Saati gelen ya da sıradaki bloğu "Şimdi" diye öne çıkar.
     - Plan yokken tekrar zamanı gelen konuları ve öncelikli konuyu tek cümleyle öner.
     - Günün kısa dökümünü ekle (soru, yanlış, deneme).
     - videolar.json'u doldur; bloğa dokununca ilk izlenmemiş video panelde hazır gelsin.
   - Kazanç: +3–4 (alan 3).
3. **Dokunma alanı ve kontrast.** Alt menü 37 px, Konular filtreleri 34 px, Hızlı/Detaylı ve TYT/AYT 28–30 px genişlikte. Denemeler ders düğmelerinde kontrast 2,54.
   - Nerede: src/stiller/bilesenler.css (.alt-menu a { padding: 10px 0 }), src/stiller/konular.css, yanlis.css, denemeler.css (.dn-ders-dugme).
   - Düzeltme:
     - Bu öğelerde min-height: 44px, min-width: 44px kullan; alt menüde padding'i 14 px'e çıkar.
     - Pasif ders rengini en az 4,5:1 kontrasta getir (örneğin --murekkep-soluk ≈ #6f6c66). Damga rengini biraz koyulaştır.
   - Kazanç: +3 (alan 6).
4. **Fosfor anlamı kayıyor, el yazısı okunaklılığı zayıf.**
   - Nerede: bugun.css ve Bugun.tsx (dünden kaldı), Konular.tsx (kaydırma göstergesi), koc/KonuHaritasi.tsx; Mutlu başlıkları.
   - Düzeltme:
     - "Dünden kaldı" için sarı fosfor ya da düz küçük metin kullan.
     - Kaydırınca çıkan "Bitti" göstergesini yeşil ya da mürekkep rengi yap.
     - Konu haritasında öncelik için kırmızı yerine mürekkep tonu ve tarama yoğunluğu kullan; kırmızı yalnız yanlış ve vurgu için kalsın.
     - Mutlu'da "r" glifi "n" gibi okunuyor: kısa başlıklarda (Ayarlar, Konular, defteri) okunaklılığı kontrol et ya da glif alternatifi seç.
   - Kazanç: +3–4 (alan 1).
5. **Damga anında takılma ve Lighthouse'un 95 sınırında kalması.** 4x yavaşlatmada damga anında 3 uzun görev (166–223 ms) var. Yeni sürümde performans 94.
   - Nerede: src/ekranlar/ogrenci/Konular.tsx (tetikle, konuyuBitir), src/lib/depo.ts (coklu, tüm abonelere yayın), index.html (yazı tipi ve CSS yükleme).
   - Düzeltme:
     - Damga animasyonunu önce başlat, kaydet()/toast işini requestAnimationFrame + setTimeout ya da startTransition ile ertele.
     - Satırları memo'la, öncelik hesabını bir konu değişince tüm listeyi yeniden hesaplamayacak şekilde ayır.
     - Ana yazı tipini preload et, kritik CSS'i satır içine al ya da render-blocking CSS'i azalt.
   - Kazanç: +2 (alan 5) ve +3 (alan 4).

### Tur 2, 2026-12-08 00:12 UTC
Toplam: 91/100  (1: 18/20, 2: 17/20, 3: 14/15, 4: 15/15, 5: 9/10, 6: 9/10, 7: 9/10). 1. tura göre +17 (74'ten 91'e). Hedef 92'nin 1 puan altında.

Ölçülen sürüm: canlı site. 8d81bc4 (4e3d7c8'i içeriyor) "completed success" olduktan sonra başlandı. Ölçüm sırasında 68f2ca2 yayınlandı (index-DgsK48gK.js yerine index-mX0ZMVNz.js). Koç akışı, a11y, performans ve Lighthouse yeni sürümde tekrarlandı. Saat gerektiren testler Playwright `clock.install` ile yapıldı (Europe/Istanbul). Betikler ve ekran görüntüleri /tmp/claude-0/s/147428197107/scratchpad/denetci2/ (ekran/ altında). Video küçük resmi ve oynatıcının boş görünmesi ortam kısıtıdır (i.ytimg ve youtube-nocookie erişilemiyor), puan kırılmadı.

**1. turdaki sorunların durumu**
1. Haksız ceza ve çakışan aktarılan bloklar: **düzeldi** (yuvarlama kısmen).
   - Salı günü "Haftayı oluştur" 39 blok üretti, tarihler 08.12 ile 13.12 arası, Pazartesi yok (koc2.log).
   - Salı yayınlanan Pazartesi bloğu (pGEC, yayin_tarihi > tarih) ceza almadı, aktarılmadı, sessizce "atlandi" oldu. Zamanında yayınlanmış blok (pZAM) 1 puan ceza aldı.
   - Çarşamba açılışında 7 ceza yazıldı ve 6 gün boyunca üst üste binen blok yok. Aktarılanlar 17.30, 18.40, 19.40, 20.40 ve gece videosundan sonra 23.00–23.50'ye kondu. Sığmayan blok Perşembeye geçti (devir.cjs çıktısı, devir1.png).
   - Yuvarlama 0,5'e yukarı yerine artık blok başına 0,1. Ama toplamda yapılmıyor: ekranda "Dün 5,7 saat yapılmadı, 5,5 ceza puanı" yazıyor (1 puan/saat).
2. Bugün'de "şimdi" ve plansız gün: **düzeldi**.
   - "Şimdi, 10.00 - 10.50" ya da "Sıradaki 09.00" satırı ve Başla/İzle düğmesi var. Süren blok kırmızı kenarla işaretli (e-ekle-plan.png, k-ogr-bugun-plan-full.png).
   - Plan yokken 3 öncelikli konu öneriliyor ve Yanlış ekle / Odak sayacı bağlantıları var. Günün dökümü de görünüyor: "Bugün 100 soru, 69 doğru, 23 yanlış" (a-18b).
3. 44 px dokunma alanı ve kontrast: **büyük ölçüde düzeldi**.
   - axe (wcag2a/aa/21aa) 8 ekranda temiz: Bugün, Konular, Ekle, Denemeler, Sayaç, Ayarlar, konu detayı ve Videolar.
   - Alt menü, filtreler, Hızlı/Detaylı ve TYT/AYT artık 44 px ölçüsünü geçiyor.
   - Kalan iki küçük alan var: "Konu ara" girişi 346x40 (Konular, Videolar) ve Videolar'daki "‹ geri" 29x44.
4. Fosfor anlamları: **düzeldi**.
   - Kaydırınca çıkan "Bitti" yeşil (a-07).
   - "Dünden kaldı" artık fosfor değil, küçük kırmızı mürekkep metin.
   - Konu haritasında öncelik tarama yoğunluğuyla gösteriliyor. Kırmızı yalnız en yüksek kademede 3 px'lik kenar çizgisi (k-konular.png).
   - Mutlu fontunda "r" hâlâ "n" gibi okunuyor: "Konulan", "Yanlışlan", "Denemelen", "yks defteni". **Düzelmedi.**
5. Damga anında uzun görevler: **düzeldi**.
   - 4x CPU yavaşlatmada iki ölçüm yapıldı. Damga anında 50 ms'yi aşan görev 0 (1. turda 3 görev, 166–223 ms). En uzun kare 50–67 ms, 34 ms'yi aşan kare 2.
   - Kaydırmada (tekerlek ve dokunma) uzun görev 0, en uzun kare 17–33 ms.
6. Videolar: **düzeldi**.
   - videolar.json'da 281 konu, 835 video. Boş konu yok, emoji yok, 6 dakikadan kısa video yok. 12 rastgele konuda ilk video konuyla uyumlu.
   - Gece video bloğunda Bugün'deki "İzle"ye bir dokunuş paneli açıyor, iframe hazır geliyor (youtube-nocookie/embed/8-BzDm0-LHM). Videoyu başlatmak ikinci dokunuş.
   - "İzledim" sonrası "izlendi" (yeşil) ve "Bloğu bitti say" sorusu çıkıyor. Çalışma kaydı plan_id ile yazılıyor (sure_dk 58).
   - Videolar ekranında "Bu akşam", "Planındaki konular, bu hafta" ve ders ders liste var. Konu detayında "Konu anlatımı, 3 video" var.

Kanıtlar:
- **1 Tasarım (18):**
  - Hesaplanmış stillerde gradyan yalnız kareli doku ve fosfor. backdrop-filter yok, emoji yok. Tek gölge koç notunda 1 px. Fontlar Plex Sans, Mutlu ve Fraunces; Inter yok.
  - Telefonda (Bugün, Konular, Ekle, Denemeler, Videolar, video paneli) ve masaüstü koç ekranlarında (özet, konu haritası) defter kimliği tutarlı.
  - −1: Mutlu "r" okunaklılığı.
  - −1: Bugün ekranında kırmızı vurgu çok yerde: + düğmesi, "Şimdi" etiketi, süren bloğun kenarı, her aktarılan blokta "dünden kaldı". Tek vurgu olma niteliği zayıflıyor.
  - Video başlıklarında 68 hashtag var ("#hedefekoş", "+20 NET"). Üçüncü taraf içerik olduğu için ceza verilmedi.
- **2 İşlev (17):** Şu akışlar uçtan uca çalıştı:
  - Giriş ve tanışma (15 ders).
  - Kaydırarak bitirme: damga, ilk tekrar 09.12.2026, Geri al.
  - Hızlı kayıt: 7D 3Y, net 6,25.
  - Fotolu yanlış: dosya ve sebep kaydedildi.
  - TYT deneme: 28 + 22,5 + 2,75 + 3,75 = 57, doğru.
  - Koç planı: yayınlanınca öğrencide 8 blok ve not göründü.
  - Gün sonu ceza ve aktarma: yukarıda.
  - Video izleme ve plan bloğuna bağlanma.
  - Çevrimdışı: "çevrimdışı, 1 kayıt bekliyor". Çevrimdışı yeniden yükleme açıldı. Senkron sonrası 3/3 benzersiz.
  - Yanlış eklerken o anki blok konusu seçili geliyor: Salı 10.15'te "AYT Matematik, Temel Kavramlar (TYT Konuları)" geldi ve kayıt konu_id k101 ile yazıldı.
  - −3: Ceza hesabı blok başına yuvarlanıyor. "5,7 saat" yapılmadı yazıyor ama ceza "5,5 puan" (1 puan/saat'te 5,7 olmalı).
  - Ek not: "Kalanlar bugünün sonuna eklendi" diyor ama bir blok ve video Perşembeye gitti, bir blok 23.00–23.50'ye kondu.
  - Ek not: Türev için koç özeti 4 yanlış (3 çalışma + 1 yanlış kaydı), öğrenci konu detayı 3 yanlış diyor. Tanım farkı sürüyor.
- **3 Kullanım (14):**
  - Hızlı kayıt artık 4 dokunuş: +, doğru, yanlış, Kaydet (konu seçili geliyor).
  - Video 2 dokunuşta. Bir sonraki adım "Şimdi/Sıradaki" satırıyla her an belli. Boş durumlar öneri veriyor. Ölü uç bulunmadı; Videolar'da geri var.
  - −1: Aktarma mesajı yanıltıcı ve geç saat bloğu (23.00–23.50) öğrenciye uygulanabilir bir plan değil.
- **4 Performans (15):** Lighthouse mobil, canlı giriş ekranı, iki ölçüm:
  - Performans 98 (LCP 2,0 s, TBT 20 ms) ve 95 (LCP 2,6 s, TBT 40 ms).
  - Erişilebilirlik 100, en iyi uygulamalar 100, SEO 90 (meta description yok).
  - Not: giriş ekranında 115 KB'lık LineChart paketi de iniyor. Yalnız giriş ekranı ölçülebildi.
- **5 Akıcılık (9):**
  - transition-property yalnız transform. MotionConfig ve reduce kuralı var. Alt panel çekince kapanıyor.
  - −1: Damgada 2 kare 34 ms'yi aşıyor (en uzun 67 ms).
- **6 Türkçe/erişilebilirlik (9):**
  - Tarihler doğru: "Çarşamba, 9 Aralık", 09.12.2026. İ/ı ve BİTTİ doğru. axe 8 ekranda temiz.
  - −1: 40 px'lik arama girişi ve 29 px genişliğindeki "‹ geri".
- **7 Veri (9):**
  - Gerçek PIN kodda yok; yalnız ekranda da yazan deneme PIN'i (api.ts) var.
  - Kuyruk ve yeniden deneme çalışıyor. Ceza (z-) ve aktarma (-d) kimlikleri sabit. Çift kayıt yok.
  - −1: Konu sürüm güncellemesi yine ölçülmedi.

En çok puan kaybettiren sorunlar:
1. **Ceza toplamı saatle tutmuyor ve aktarma mesajı yanlış** (alan 2 ve 3, tahmini +3–4).
   - Belirti: "Dün 5,7 saat yapılmadı, 5,5 ceza puanı. Kalanlar bugünün sonuna eklendi." Oysa iki blok ertesi güne gitti, biri 23.00–23.50'ye kondu.
   - Yer: src/lib/devir.ts satır ~41 (blok başına `Math.round(... * 10) / 10`) ve Bugun.tsx dunCeza ve devirVar metni.
   - Düzeltme:
     - Cezayı dakika olarak sakla; puanı ekranda toplam dakikadan hesapla (toplam dk / 60 × ceza_puan_saat) ya da yuvarlamayı kaldır.
     - Mesajda aktarılan blok sayısını ve günü yaz ("4 blok bugüne, 2 blok perşembeye").
     - yerBul için bir gün sonu sınırı koy (ör. gece bloğunun bitişi ya da 23.00); geçen blok sonraki güne gitsin.
2. **Mutlu fontunda "r" "n" gibi okunuyor** (alan 1, tahmini +1).
   - Belirti: "Konulan", "Yanlışlan", "Denemelen", "yks defteni".
   - Yer: Mutlu kullanan tüm başlıklar.
   - Düzeltme:
     - r glifini düzelt (alt küme fontta glifi değiştir) ya da `r` içeren kısa başlıklarda Fraunces kullan.
     - Ya da başlık sözcüklerini seç ("Konu listesi" değil, glifi okunur bir alternatif).
3. **Bugün ekranında kırmızı fazla** (alan 1, tahmini +1).
   - Yer: bugun.css `.devir`.
   - Düzeltme:
     - "Dünden kaldı" etiketini soluk mürekkep italik yap.
     - Kırmızıyı yalnız süren blok ve + düğmesi için bırak.
4. **Küçük dokunma alanları** (alan 6, tahmini +1).
   - Belirti: "Konu ara" 40 px, Videolar'daki "‹ geri" 29 px genişlikte.
   - Yer: konular.css arama girişi, videolar.css `.vd-geri`.
   - Düzeltme: min-height: 44px ve min-width: 44px (padding ile).
5. **Damga anında iki uzun kare** (alan 5, tahmini +1).
   - Belirti: 4x yavaşlatmada en uzun kare 50–67 ms.
   - Düzeltme:
     - Damga animasyonu sırasında toast'u ve yeniden çizimi bir kare sonraya ertele (requestIdleCallback ya da çift rAF).
     - Ayrıca giriş ekranında LineChart'ı önden yükleme (modulepreload listesinden çıkar).

### Tur 3, 2026-12-08 00:30 UTC
Toplam: 92/100  (1: 19/20, 2: 17/20, 3: 13/15, 4: 15/15, 5: 9/10, 6: 9/10, 7: 10/10). 2. tura göre +1 (91'den 92'ye). Hedef 92'ye ulaşıldı, pay yok.
Alan alan değişim: 1: +1, 2: 0, 3: −1, 4: 0, 5: 0, 6: 0, 7: +1.

Ölçülen sürüm: canlı site, d7b93eb yayını ("completed success") sonrası, index-DjMzYapz.js. Saat gerektiren testler Playwright `clock.install` ile yapıldı (Europe/Istanbul). Betikler, loglar ve ekran görüntüleri /tmp/claude-0/s/147428197107/scratchpad/denetci3/ (ekran/ altında). YouTube küçük resmi ve oynatıcısının açılmaması ortam kısıtı, puan kırılmadı. Mutlu fontunda "r" glifi, kullanıcı kararıyla tek başına ihlal sayılmadı.

**2. tur sorunlarının durumu**
1. Ceza toplamı: **düzelmedi**.
   - Çarşamba açılışında (devir.log, devir1.png) ekranda "Dün 5,7 saat yapılmadı, 5,6 ceza puanı" yazıyor. Saat başına 1 puanla 340 dk, 5,67 puan eder; ekranda 5,7 görünmeli.
   - Sebep: Bugun.tsx `oran = Σpuan / dk`, sonra `dk × oran`. Bu işlem yine Σpuan'ı veriyor, yani düzeltme matematikte etkisiz.
   - Bloklar hâlâ tek tek yuvarlanıyor (50 dk = 0,83). Toplam 5,65 çıkıyor ve kayan nokta hatasıyla 5,6'ya yuvarlanıyor.
2. Aktarma mesajı: **düzeldi**. Ekranda "Yapılmayanlar aktarıldı: 4 blok bugüne, 3 blok Perşembe gününe." yazıyor ve veriyle tutuyor (4 blok 09.12'de, 3 blok 10.12'de).
3. Gün sonu sınırı: **düzeldi**.
   - Aktarılan bloklar 17.30, 18.40, 19.40 ve 20.40–21.30'a kondu. Gece videosu 21.30'da başlıyor.
   - Perşembe günü 17.30, 18.30 ve 19.30–21.00 (video) aldı. 23.00'te ya da sonrasında aktarılan blok yok. 6 günde üst üste binen blok yok.
4. "Dünden kaldı": **düzeldi**. Rengi `--soluk`, kırmızı değil (devir1.png).
5. 44 px: **kısmen düzeldi**.
   - Konular'daki "Konu ara" 346x44 ve Videolar'daki "‹ geri" 44x44 oldu.
   - Videolar'daki "Konu ara" hâlâ **346x40**. Düzeltme yalnız `.konu-ara input` için yapılmış, `.vd-ara input` atlanmış.
6. Grafik paketi girişte: **düzeldi**.
   - Oturum açılmamış giriş ekranında yalnız index-DjMzYapz.js ve registerSW.js iniyor; modulepreload yok.
   - Lighthouse ağ listesinde de yalnız bu iki dosya var.
7. Damga anındaki uzun kareler: **kısmen düzeldi**. 4x yavaşlatmada iki ölçüm yapıldı. 34 ms'yi aşan kare 1 (2. turda 2), en uzun kare 50 ms. 50 ms'yi aşan görev yok.

**Yeni özellikler**
- Pazar taslağı **çalışıyor** (pazar2.log):
  - Cumartesi 12.12'de gelecek hafta için blok oluşmadı.
  - Pazar 13.12'de 47 blok oluştu, hepsi `yayinlandi: false`. Kimlikler sabit (o20261214001…). Üç yeniden yüklemede de çift kayıt yok (95/95).
  - Taslakta her gün matematik ve paragraf var, Çarşamba TYT ve Cumartesi AYT denemesi ile analizleri var, Pazar yarım gün.
  - Koç planda "Yayınla (47)" görünüyor, bloklar kesik kenarlı (pazar-koc-plan.png).
  - Pazartesi öğrenci taslağı görmüyor; yalnız aktarılan 3 blok var ve bunlar taslağın 17.20 bitişinden sonraya, 17.30'a kondu.
  - Kusur 1: Koç Pazar günü "Taslağı sil" deyince 47 blok 0'a iniyor. Yeniden yüklemede yine 47 oluyor (sil.cjs). Koç o gün taslaktan kurtulamıyor.
  - Kusur 2: Öğrenci birkaç gün hiç çalışmazsa aktarılan bloklar gelecek haftaya taşıyor. Cumartesi açılışında 29 blok 6 güne yayıldı: "3 blok bugüne, 7 blok Pazar gününe, 6 blok Pazartesi gününe…". O zaman gelecek hafta dolu sayılıyor ve Pazar taslağı hiç oluşmuyor (pazar.log).
- "Raporu kopyala" **çalışıyor** (rapor.cjs).
  - Toast: "Rapor kopyalandı. WhatsApp'a yapıştırabilirsin."
  - Pano 7 satır, Türkçe ve doğru: "Çözülen soru: 100, doğruluk %75", "Planın yapılan kısmı: %4", "Yapılmayan saatler: 6,7 ceza puanı", "En çok yanlış: Türev (4)", "Son TYT denemesi: 57 net (yayın yok)".
  - Küçük kusurlar: Etiket "Yapılmayan saatler" ama değer saat değil puan. Düğme 1440 px genişlikte 137x40 (`.oz-kopyala { min-height: 40px }`).

Kanıtlar:
- **1 Tasarım (19):**
  - Hesaplanmış stillerde gradyan yalnız kareli doku ve fosfor. backdrop-filter yok, emoji yok. Tek gölge koç notunda 1 px. Fontlar Plex Sans, Mutlu ve Fraunces.
  - Telefonda Bugün, Videolar ve plansız gün; masaüstünde koç özeti ve plan haftası incelendi. Defter kimliği tutarlı.
  - Bugün'de kırmızı artık yalnız süren blokta ("Şimdi", saat ve sol çizgi) ve + düğmesinde var.
  - −1: Koç plan haftasında blokların ikinci satırı yarıdan kesik görünüyor ("AYT Türk Dili ve Edebiyatı", "TYT Matematik, 20 soru"; pazar-koc-plan.png). Plansız gündeki öneri listesinde ders adı bazen sağa, bazen sola yaslı kırılıyor (a-18b). İkisi de özensiz duruyor.
- **2 İşlev (17):** Şu akışlar uçtan uca çalıştı (akis.log, koc.log, c.log, devir.log):
  - Giriş ve tanışma (15 ders; 41 iyi, 79 biraz, 53 bilmiyorum).
  - Kaydırarak bitirme: damga, ilk tekrar 09.12.2026, Geri al.
  - Hızlı kayıt: 7D 3Y, net 6,25.
  - Fotolu yanlış: dosya ve "dikkatsizlik" kaydedildi.
  - TYT deneme: 57 net, doğru.
  - Koç planı: 39 blok yayınlanınca öğrencide 8 blok ve not göründü.
  - Haksız ceza yok: pGEC atlandı ve cezasız kaldı, pZAM 1 puan aldı.
  - Aktarma çakışmasız.
  - Çevrimdışı: "1 kayıt bekliyor", çevrimdışı yeniden yükleme açıldı, senkron sonrası 3/3 benzersiz.
  - Pazar taslağı ve rapor çalışıyor.
  - −3: Ceza toplamı saatle tutmuyor (5,7 saat, 5,6 puan). 2. turdan kalan yanlış hesap.
  - Not: Türev için koç özeti "4 yanlış", öğrenci konu detayı "3 yanlış" diyor. Tanım farkı sürüyor.
- **3 Kullanım (13):**
  - Aktarma mesajı artık doğru. Bir sonraki adım "Şimdi/Sıradaki" satırıyla belli. Plansız günde öneri ve dökümü var. Video 2 dokunuşta.
  - −1: Birkaç gün boş geçince aktarılan bloklar çığ gibi büyüyor (29 blok 6 güne). Her akşam 21.30'a kadar doluyor; hem uygulanamaz bir plan çıkıyor hem Pazar taslağını engelliyor.
  - −1: Koç Pazar günü taslağı silemiyor. Silince her tazelemede geri geliyor; "boş bırakılmış hafta" seçeneği yok.
- **4 Performans (15):** Lighthouse mobil, canlı giriş ekranı, iki ölçüm. İkisinde de performans 99, LCP 1,9 s, TBT 20 ve 10 ms, CLS 0,001. Erişilebilirlik 100, en iyi uygulamalar 100, SEO 90 (meta description yok).
- **5 Akıcılık (9):**
  - transition-property yalnız transform. reduced-motion için CSS ve sonner kuralı var.
  - Kaydırmada (tekerlek ve dokunma) uzun görev 0, en uzun kare 17–33 ms.
  - −1: Damgada 1 kare 50 ms.
- **6 Türkçe/erişilebilirlik (9):**
  - axe (wcag2a/aa/21aa) 8 öğrenci ekranında temiz. Tarihler doğru: "Çarşamba, 9 Aralık", 09.12.2026.
  - −1: Videolar'daki "Konu ara" 40 px.
  - −1: Koç özetinde yüzde "75 %" biçiminde (büyük rakam + küçük "%"). Türkçede "%75" olmalı; aynı ekranın sebep tablosunda "(%100)" yazıyor, yani ekran kendi içinde de tutarsız.
  - Yarım puanlar 9'a yuvarlandı.
- **7 Veri (10):**
  - Konu sürüm güncellemesi bu turda ölçüldü (surum.cjs):
    - Hazırlık: konu_surumu 0 yapıldı, k050 silindi, k001'in adı ve sırası bozuldu.
    - Sonuç: 281 konu, 281 benzersiz. k050 geri geldi, k001'in adı ve sırası düzeldi.
    - Durum, seviye, tekrar_asamasi ve sonraki_tekrar diğer 172 konuda aynı kaldı; tek fark silinen k050.
    - Yanlislar 1 ve Calismalar 3 korundu.
  - Gerçek PIN kodda yok. Çift kayıt yok.

En çok puan kaybettiren sorunlar:
1. **Ceza toplamı hâlâ saatle tutmuyor** (alan 2, +3).
   - Belirti: "Dün 5,7 saat yapılmadı, 5,6 ceza puanı" (1 puan/saat).
   - Yer: src/ekranlar/ogrenci/Bugun.tsx `dunCeza`; src/lib/devir.ts puan yuvarlaması.
   - Düzeltme:
     - Ekranda puanı saklı puanlardan değil, `Math.round(dk / 60 * a.ceza_puan_saat * 10) / 10` ile hesapla (ayar useAyarlar'dan).
     - Ya da devir.ts'de puanı yuvarlamadan sakla. Koç özeti ve rapor da toplam dakikadan hesaplasın.
2. **Aktarma çığı ve Pazar taslağını engellemesi** (alan 3, +1).
   - Belirti: 3 gün boş geçince 29 blok 6 güne yayıldı, gelecek hafta "dolu" sayıldı, taslak oluşmadı.
   - Yer: src/lib/devir.ts (7 gün ileri arama, `-d-d` zinciri), src/lib/otoplan.ts (`v.Plan.some(...)`).
   - Düzeltme:
     - Bir blok en fazla bir kez aktarılsın; `-d` ile biten blok yeniden aktarılmasın, cezası yazılıp kapansın.
     - Aktarma hedefi yalnız ertesi gün ve içinde bulunulan hafta olsun; sığmayanlar koça "yerleşmeyenler" listesi olarak gitsin.
     - otoplan "hafta boş mu" kontrolünde aktarılan (`-d`) blokları saymasın.
3. **Pazar taslağı silinince geri geliyor** (alan 3, +1).
   - Yer: src/lib/otoplan.ts, PlanDuzenleyici.tsx `taslagiSil`.
   - Düzeltme:
     - Taslak üretilince Ayarlar'a `oto_taslak_<haftaBasi>` işareti yaz ve aynı hafta için bir daha üretme.
     - Ya da "Taslağı sil" bu işareti koysun.
4. **Videolar'daki arama 40 px, koç özetinde "75 %"** (alan 6, +1).
   - Yer: src/stiller/videolar.css (`.vd-ara input { min-height: 44px }` ekle), src/ekranlar/koc/Ozet.tsx satır 224 ve 227 (`<small>%</small>` sayının önüne), koc-ozet.css `.oz-kopyala` min-height 44px.
5. **Koç plan bloklarında kesik ikinci satır** (alan 1, +1).
   - Yer: koc-plan.css blok içi.
   - Düzeltme: 50 dk'lık blokta ikinci satırı tek satıra sığdırıp `text-overflow: ellipsis` ile kes ya da yalnız "20 soru" yaz. Satırın yarısı görünmesin.

### Tur 4, 2026-12-08 04:55 UTC
Toplam: 92/100  (1: 19/20, 2: 15/20, 3: 14/15, 4: 15/15, 5: 9/10, 6: 10/10, 7: 10/10). 3. tura göre değişim yok (92'den 92'ye). Hedef 92, pay yok.
Alan alan değişim: 1: 0, 2: −2, 3: +1, 4: 0, 5: 0, 6: +1, 7: 0.

Ölçülen sürüm: canlı site, 66eac19 yayını ("completed success") sonrası, index-D9Lj6koW.js. 6892342 düzeltmeleri bu yayında. Çalışma ağacındaki işlenmemiş değişiklikler ölçülmedi. Saat gerektiren testlerde Playwright `clock.install` kullanıldı (Europe/Istanbul). Betikler, loglar ve ekran görüntüleri /tmp/claude-0/s/147428197107/scratchpad/denetci4/ altında (ekran/). Ana senaryo zincir.cjs'de: Çarşamba → koç özeti → Cumartesi → Pazar → koç taslağı siler. YouTube küçük resmi ile Mutlu "r" glifi puan kırma sebebi sayılmadı.

**3. tur sorunlarının durumu**
1. Ceza puanı her yerde dakika/60 × saat başı: **büyük ölçüde düzeldi.**
   - Bugün: Salı 340 dk için "Dün 5,7 saat yapılmadı, 5,7 ceza puanı" (A-carsamba.png).
   - Koç özeti: toplam 6,7, Salı satırı "5 sa 40 dk, 5,7 puan" (B-koc-ozet.png).
   - Rapor panosu: "Yapılmayan saatler: 6 sa 40 dk, 6,7 ceza puanı".
   - **Kalan:** Koç Plan haftasında gün başlığı hâlâ "5,65 ceza" gösteriyor. PlanDuzenleyici.tsx satır 55'teki `cezaGun`, blok puanlarını `c.puan` ile topluyor; `cezaPuani` kullanılmıyor. Aynı gün için iki ekran iki farklı sayı veriyor.
2. Bir blok en fazla bir kez aktarılıyor: **düzeldi.**
   - Cumartesi açılışında `-d-d` kimliği 0, `-d` blok 29, 70/70 benzersiz.
   - Aktarılmış blok yine yapılmayınca ceza alıyor (Cuma 440 dk) ve yeniden taşınmıyor.
3. Silinen Pazar taslağı geri gelmiyor: **düzeldi.**
   - Ayarlar'a `oto_taslak_2026-12-14 = true` yazıldı.
   - Koç "Taslağı sil" deyince blok sayısı 63'ten 16'ya indi. Kalan 16 blok aktarılan bloklar.
   - Sayı koç yeniden yüklemesinden sonra da, öğrenci açılışından sonra da 16 kaldı.
4. Aktarılan bloklar gelecek haftayı dolu saydırmıyor: **düzeldi, ama yeni bir hata doğurdu.**
   - Gelecek haftada 16 aktarılmış blok varken Pazar taslağı oluştu (47 blok).
   - Ancak taslak aktarılan blokların saatlerini hesaba katmıyor. Aktarma da gelecek haftaya taşmaya devam ediyor (aşağıda 1. sorun).
5. Koç özetinde "%75": **düzeldi.** "%75" ve "%4" biçiminde, küçük % sayının önünde.
6. 44 px: **düzeldi.** Videolar "Konu ara" 346x44, "‹ geri" 44x44, "Raporu kopyala" 137x44 (1440 px). c.cjs ile 8 öğrenci ekranında 44 px altı öğe 0.
7. Koç plan bloklarında yarım satır: **düzeldi.** Tek satır ve üç nokta ile kesiliyor (k-plan-yayinli.png, E-koc-plan-taslak.png). Ölçümde blok altından taşan satır 0.
   - Plansız gündeki öneri listesinde ders adının kimi zaman sağa, kimi zaman sola yaslı kırılması sürüyor (a-18b-bugun-sonra-full.png).

Kanıtlar:
- **1 Tasarım (19):**
  - c.cjs'de hesaplanmış stiller: gradyan yalnız kareli doku ve fosfor, blur yok, emoji yok, tek gölge not kâğıdında 1 px.
  - Telefonda Bugün (plansız, planlı ve devirli günler), masaüstünde koç özeti ve plan haftası incelendi. Defter kimliği tutarlı.
  - Kesik satır düzeldi.
  - −1: Plansız gün öneri listesinin hizası bozuk.
  - Çakışan blokların ekranda ezilmesi (F-koc-plan-aksam.png) işlev hatasının sonucu olduğu için 2. alanda sayıldı.
- **2 İşlev (15):**
  - Uçtan uca çalışanlar (akis.log, koc.log, c.log, zincir.log):
    - Giriş, tanışma (15 ders; 41/79/53).
    - Damga ve "İlk tekrar 09.12.2026", Geri al.
    - Hızlı kayıt (7D 3Y) ve fotolu yanlış.
    - TYT deneme: ders netleri 28, 22,5, 2,75, 3,75; toplam 57, doğru.
    - Koç planı: 39 blok yayınlandı, öğrencide 8 blok ve koç notu göründü.
    - Haksız ceza yok: pGEC'e ceza yok, pZAM 1 puan.
    - Çevrimdışı: "1 kayıt bekliyor", senkron sonrası 3/3 benzersiz.
    - Rapor panosu doğru.
  - −3: Aktarılan bloklar ile Pazar taslağı üst üste biniyor.
    - Pazar sonrası gelecek haftada çakışmalar: Pzt 16.30/17.00 ve 21.30/21.40; Salı 16.30/17.00, 21.00/21.30 ve 21.30/22.00; Çarşamba 18.40–21.40 aktarılmış AYT denemesi ile 21.30 videosu; Perşembe 16.30/17.00.
    - Koç yayınlayınca öğrencinin Pazartesi'sinde 13 blok var, ikisi çakışıyor (ust.cjs, F-pazartesi-ogr).
  - −1: Aktarma mesajı birkaç gün boşlukta yanlış sayıyor.
    - Pazar ekranı "8 blok bugüne, 5 Pazartesi, 6 Salı, 3 Çarşamba, 2 Perşembe" (24) diyor. Cumartesiden gerçekte 5 blok aktarıldı.
    - Pazartesi ekranı 9 diyor, Pazar'dan aktarılan 4.
    - Sebep: Bugun.tsx `devirMetni` `yayin_tarihi >= dun` süzgecini kullanıyor; önceki günün açılışında taşınan blokları da sayıyor.
  - −1: Koç plan gün başlığı 5,65, diğer ekranlar 5,7.
- **3 Kullanım (14):**
  - Taslak silme artık kalıcı (+1). Çığ zinciri yok. Şimdi/Sıradaki satırı ve plansız gün önerileri yerinde. Video 2 dokunuşta.
  - −1: Aktarma hâlâ gelecek haftaya taşıyor ve günleri doldurmaya devam ediyor.
    - Cumartesi açılışında 11 blok 14–16 Aralık'a gitti.
    - Pazar (yarım gün) 12 blokla 10.00'dan 23.00'e kadar doldu (D-pazar-ogr.png).
    - 4 gün önceki bloklar "dünden kaldı" etiketiyle görünüyor.
    - Aynı konu üç kez planlanıyor: "Açılar ve Üçgenler" Pzt 20.40'ta aktarılmış, Perş 18.00'de aktarılmış video, Perş ve Cuma 21.30'da taslak.
  - Not: Koç özetinde geçen hafta verisi yokken ceza için "↑ 6,7 geçen haftaya göre" yazıyor. Diğer kartlar aynı durumda "geçen hafta veri yok" diyor.
- **4 Performans (15):** Lighthouse mobil, canlı giriş ekranı (lh/denetci4.json):
  - Performans 99, LCP 1,9 s, FCP 1,7 s, TBT 30 ms, CLS 0.
  - Erişilebilirlik 100, en iyi uygulamalar 100, SEO 90 (meta description yok).
- **5 Akıcılık (9):**
  - transition-property yalnız transform. reduced-motion kuralları var.
  - 4x yavaşlatmada kaydırmada uzun görev 0, en uzun kare 17 ms.
  - −1: Damgada iki ölçümden birinde en uzun kare 33 ms, ötekinde 50 ms (1 kare > 34 ms). Sorun sürüyor.
- **6 Türkçe/erişilebilirlik (10):**
  - axe (wcag2a/aa/21aa) 8 öğrenci ekranında temiz. 44 px altı öğe yok. Tarihler doğru ("Çarşamba, 9 Aralık", 09.12.2026). Yüzdeler "%75".
  - Küçük not, puan kırılmadı: Hafta aralığı plan ekranında "14 Aralık - 20 Aralık" (kısa çizgi), özette "7 Aralık – 13 Aralık" (uzun çizgi) yazılıyor.
- **7 Veri (10):**
  - Zincirde kimlikler benzersiz (Cumartesi 70/70). Pazar taslağı ve işareti tek seferlik.
  - Çevrimdışı kuyruk ve senkron çalışıyor. Gerçek PIN kodda yok.

En çok puan kaybettiren sorunlar:
1. **Aktarılan bloklar ile Pazar taslağı çakışıyor** (alan 2, +3).
   - Belirti: Gelecek haftada 8 çakışma var. Öğrencinin Pazartesi'si 13 blok ve 2 çakışma. Koç planında bloklar ezilip "16.30-17.2" ve "Trigonome" diye kesiliyor (F-koc-plan-aksam.png).
   - Yer: src/lib/otoplan.ts `pazarTaslagi` → `haftaOlustur`; src/lib/devir.ts hedef gün arama.
   - Düzeltme:
     - Taslak üretilirken o haftanın `-d` bloklarını taslağa göre yeniden yerleştir; yerleşmeyenleri sil ve koça listele.
     - Ya da `haftaOlustur` mevcut blokları dolu saat olarak saysın.
     - En basiti: devir hedefini içinde bulunulan haftanın Pazar'ı ile sınırla. Sığmayan blok aktarılmasın, cezası yazılsın.
2. **Aktarma gelecek haftaya ve yarım güne yığılıyor** (alan 3, +1).
   - Belirti: 4 gün boşta kalınca Pazar 12 blokla 23.00'e kadar doluyor ve 11 blok gelecek haftaya gidiyor. 4 gün önceki blok "dünden kaldı" diye görünüyor.
   - Yer: src/lib/devir.ts (`for i<7`), Bugun.tsx satır 283.
   - Düzeltme:
     - Aktarmayı ertesi gün ile sınırla. Ertesi güne sığmayanları "yerleşmeyenler" olarak koça bırak.
     - Etiket kaynak tarihe göre yazılsın: "Perşembeden kaldı" ya da "3 gün önceden".
3. **Aktarma mesajı yanlış sayıyor** (alan 2, +1).
   - Belirti: Pazar "24 blok aktarıldı" diyor, gerçekte 5.
   - Yer: Bugun.tsx `devirMetni`.
   - Düzeltme: `yayin_tarihi >= dun` yerine, kaynağı dün olan blokları say: `v.Plan.filter(b => b.id.endsWith('-d') && kaynak(b.id.slice(0,-2))?.tarih === dun)`.
4. **Koç plan gün başlığında ceza 5,65** (alan 2, +1).
   - Yer: src/ekranlar/koc/PlanDuzenleyici.tsx satır 53–57.
   - Düzeltme: Günlere göre grupla, sonra `cezaPuani(liste, useAyarlar())` kullan.
5. **Plansız gün öneri listesinde hiza** (alan 1, +1).
   - Yer: Bugün plansız öneri satırı (bugun.css).
   - Düzeltme: Ders adı sütununa sabit `text-align: right` ve `max-width` ver. Ya da ders adını konu adının altına küçük ikinci satır olarak yaz (planlı bloklardaki gibi).
