# Konu videoları nasıl seçildi

`src/veri/videolar.json`: her konu için en fazla 3 YouTube konu anlatımı. 281 konunun hepsinde video var, toplam 835 video (8 Aralık 2026'da toplandı).

## Yöntem (`araclar/yt_esle.py`)
1. Her konu için YouTube'da Türkçe arama (dil ve bölge Türkiye): "TYT Kimya Kimyasal Türler Arası Etkileşimler konu anlatımı". Az sonuç gelirse daha sade sorgular.
2. Eleme: başlıkta konudan anahtar kelime yoksa, 6 dakikadan kısa ya da 3 saatten uzunsa, 1000 izlenmenin altındaysa, KPSS/ALES/DGS/LGS gibi başka sınavın videosuysa (başlıkta YKS/TYT/AYT yoksa).
3. Sıralama: izlenme × alaka × sınav eşleşmesi (başlıkta doğru sınav adı geçiyorsa öne, öbür sınavın adı geçiyorsa geriye). İlk adaylar için beğeni sayısı videonun sayfasından okunur; beğeni oranı yüksek olan öne çıkar.
4. Başlık ve kanal adlarındaki emojiler temizlendi (uygulamada emoji kullanılmıyor).

## Sınırlar
- Beğeni sayısı bazı videolarda gizli; o zaman 0 görünür ve sadece izlenme belirleyici olur.
- Alaka, başlıktaki kelime eşleşmesiyle ölçülüyor; videonun içeriği izlenerek kontrol edilmedi. 22 konuda ilk videonun başlığı konu adıyla kısmen örtüşüyor (ör. "Dünya Gücü Osmanlı" için "Osmanlı Nasıl Süper Güç Oldu?").
- Koçun eklediği YouTube linki her zaman listenin başında gösterilir; otomatik seçimi beğenmezsen koç panelinden Kaynaklar > YouTube linki ekle.
- Yenilemek için: `python3 -I araclar/yt_esle.py <konular.json> <cikti.json>` (çıktı dosyası varsa kaldığı yerden devam eder).
