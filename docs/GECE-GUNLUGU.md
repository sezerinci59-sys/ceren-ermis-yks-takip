# Gece geliştirme günlüğü

Kullanıcı uyurken 30 dakikada bir çalışan geliştirme turlarının kaydı. Her turda: ne yapıldı, ne test edildi, ne doğrulanamadı.

## İş listesi (öncelik sırasıyla)

Durum: [ ] bekliyor, [~] sürüyor, [x] bitti

### Devam eden (alt ajanlar)
- [~] Konu tamlık kontrolü (Sonnet): docs/KONU-TAMLIK-KONTROLU.md
- [~] Öğrenci: tanışma ekranı, ayarlar/istekler, Bugün'de video ve "dünden kaldı" (Sonnet)
- [~] Koç: ceza görünümü, İstekler sayfası, gece bloğu/ceza ayarları, profil (Sonnet)

### Sıradaki
- [ ] Konu tamlık önerilerini uygula (emin olunanları; yeni konular sabit kimlikle eklenmeli, mevcut kimlikler değişmemeli)
- [ ] KULLANIM.md: Ceren için tek sayfa kullanım rehberi
- [ ] Lighthouse (telefon): performans, PWA, erişilebilirlik skorları
- [ ] 4x CPU yavaşlatma ile akıcılık testi (Konular listesi kaydırma, damga, panel açılışı)
- [ ] Dosya boyutu: ana paket ~187 KB gzip; konular.json ve motion bölünebilir mi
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
