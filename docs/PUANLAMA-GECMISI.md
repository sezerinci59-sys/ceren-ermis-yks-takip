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
