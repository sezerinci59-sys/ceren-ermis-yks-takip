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
1. **Yanlış eklerken konu otomatik seçilsin:** şu anki plan bloğunun konusu varsayılan gelsin. En sık işlemde 1 dokunuş kazanç.
2. **Sayaç bitince blok kapanışı tek ekranda:** "Kaç soru çözdün?" panelinde "bloğu bitti say" varsayılan açık olsun.
3. **"Şimdi" düğmesi:** Bugün ekranında şu anki bloğun yanında büyük "Başla"; panel açmadan sayaca gitsin.
4. **Pazar gecesi taslak hafta:** koç girmese de Pazar akşamı gelecek hafta için taslak otomatik oluşsun (yayınlamak yine koçta).
5. **Haftalık rapor metni:** koç özetinde "Metni kopyala" düğmesi: WhatsApp'a yapıştırılacak sade haftalık özet.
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
