// Bu dosya müfredat verisi değildir; günlük planlama için konu genişliği, zorluğu ve soru sayısına bakılarak yapılmış bir değerlendirmedir.
export const AGIR_KONULAR: ReadonlySet<string> = new Set([
  // TYT Türkçe
  'k003', // Türkçe: Paragraf
  // TYT Matematik
  'k013', // Matematik: Temel Kavramlar
  'k019', // Matematik: Mutlak Değer
  'k028', // Matematik: Fonksiyonlar
  'k030', // Matematik: Permütasyon ve Kombinasyon
  'k031', // Matematik: Veri ve Olasılık
  // TYT Geometri
  'k033', // Geometri: Açılar ve Üçgenler
  'k034', // Geometri: Çokgenler ve Dörtgenler (Yamuk dahil)
  'k037', // Geometri: Katı Cisimler
  // TYT Fizik
  'k040', // Fizik: Hareket ve Kuvvet
  'k047', // Fizik: Optik
  // TYT Kimya
  'k049', // Kimya: Atom ve Periyodik Sistem
  'k050', // Kimya: Kimyasal Türler Arası Etkileşimler
  'k053', // Kimya: Mol Kavramı ve Kimyasal Hesaplamalar
  // TYT Biyoloji
  'k059', // Biyoloji: Hücre ve Organeller (Madde Geçişleri dahil)
  'k061', // Biyoloji: Hücre Bölünmeleri
  'k062', // Biyoloji: Kalıtımın Genel İlkeleri
  // TYT Tarih
  'k074', // Tarih: Millî Mücadele (Hazırlık, İşgaller, Cemiyetler dahil)
  // TYT Coğrafya
  'k081', // Coğrafya: Atmosfer, İklim ve Bitki Örtüsü
  // AYT AYT Matematik
  'k101', // AYT Matematik: Temel Kavramlar (TYT Konuları)
  'k104', // AYT Matematik: Fonksiyonlar
  'k106', // AYT Matematik: İkinci Dereceden Denklemler ve Eşitsizlikler
  'k108', // AYT Matematik: Permütasyon, Kombinasyon, Olasılık ve Binom
  'k109', // AYT Matematik: Trigonometri
  'k110', // AYT Matematik: Logaritma (Üstel ve Logaritmik Fonksiyonlar)
  'k111', // AYT Matematik: Diziler ve Seriler
  'k112', // AYT Matematik: Limit ve Süreklilik
  'k113', // AYT Matematik: Türev
  'k114', // AYT Matematik: İntegral
  // AYT AYT Geometri
  'k115', // AYT Geometri: Üçgenler
  'k117', // AYT Geometri: Çember ve Daire
  'k118', // AYT Geometri: Analitik Geometri (Doğru, Dik Koordinat)
  'k119', // AYT Geometri: Çemberin Analitik İncelenmesi
  // AYT Türk Dili ve Edebiyatı
  'k122', // Türk Dili ve Edebiyatı: Anlam Bilgisi ve Paragraf
  'k124', // Türk Dili ve Edebiyatı: Şiir Bilgisi
  'k128', // Türk Dili ve Edebiyatı: Halk Edebiyatı
  'k129', // Türk Dili ve Edebiyatı: Divan Edebiyatı
  'k130', // Türk Dili ve Edebiyatı: Tanzimat Dönemi Edebiyatı
  'k131', // Türk Dili ve Edebiyatı: Servet-i Fünun ve Fecr-i Ati Edebiyatı
  'k133', // Türk Dili ve Edebiyatı: Cumhuriyet Dönemi Edebiyatı
  // AYT Tarih-1
  'k137', // Tarih-1: İslam Tarihi ve Uygarlığı
  'k140', // Tarih-1: Beylikten Devlete (1300-1453)
  'k141', // Tarih-1: Dünya Gücü Osmanlı Devleti (1453-1600)
  'k146', // Tarih-1: En Uzun Yüzyıl (1800-1922)
  'k150', // Tarih-1: Milli Mücadele
  'k152', // Tarih-1: Çağdaş Türk ve Dünya Tarihi
  // AYT Coğrafya-1
  'k155', // Coğrafya-1: Doğal Sistemler
  'k156', // Coğrafya-1: Beşeri Sistemler
  'k161', // Coğrafya-1: Ekonomik Faaliyetler
  // AYT AYT Fizik
  'k168', // AYT Fizik: Kuvvet, Tork ve Denge
  'k171', // AYT Fizik: Bir ve İki Boyutta Hareket
  'k173', // AYT Fizik: Atışlar
  'k175', // AYT Fizik: İtme ve Momentum
  'k176', // AYT Fizik: Elektrik Alan, Potansiyel ve Elektriksel Kuvvet
  'k178', // AYT Fizik: Manyetik Alan ve Manyetik Kuvvet
  'k179', // AYT Fizik: İndüksiyon, Alternatif Akım ve Transformatörler
  'k180', // AYT Fizik: Çembersel Hareket
  'k182', // AYT Fizik: Basit Harmonik Hareket
  'k183', // AYT Fizik: Dalga Mekaniği ve Elektromanyetik Dalgalar
  // AYT AYT Kimya
  'k187', // AYT Kimya: Modern Atom Teorisi
  'k188', // AYT Kimya: Gazlar
  'k189', // AYT Kimya: Sıvı Çözeltiler ve Çözünürlük
  'k190', // AYT Kimya: Kimyasal Tepkimelerde Enerji
  'k191', // AYT Kimya: Kimyasal Tepkimelerde Hız
  'k192', // AYT Kimya: Kimyasal Tepkimelerde Denge
  'k280', // AYT Kimya: Asit-Baz Dengesi
  'k281', // AYT Kimya: Çözünürlük Dengesi
  'k193', // AYT Kimya: Kimya ve Elektrik
  'k194', // AYT Kimya: Organik Kimya (Karbon Kimyasına Giriş dahil)
  // AYT AYT Biyoloji
  'k200', // AYT Biyoloji: Dolaşım ve Bağışıklık Sistemi
  'k203', // AYT Biyoloji: Üreme Sistemi ve Embriyonik Gelişim
  'k204', // AYT Biyoloji: Komünite ve Popülasyon Ekolojisi
  'k206', // AYT Biyoloji: Genetik Şifre ve Protein Sentezi
  'k208', // AYT Biyoloji: Fotosentez ve Kemosentez
  'k209', // AYT Biyoloji: Hücresel Solunum
  'k210', // AYT Biyoloji: Bitki Biyolojisi
  // AYT Tarih-2
  'k215', // Tarih-2: İslam Tarihi ve Uygarlığı
  'k218', // Tarih-2: Beylikten Devlete (1300-1453)
  'k219', // Tarih-2: Dünya Gücü Osmanlı Devleti (1453-1600)
  'k224', // Tarih-2: En Uzun Yüzyıl (1800-1922)
  'k228', // Tarih-2: Milli Mücadele
  'k230', // Tarih-2: Çağdaş Türk ve Dünya Tarihi
  // AYT Coğrafya-2
  'k233', // Coğrafya-2: Doğal Sistemler
  'k234', // Coğrafya-2: Beşeri Sistemler
  'k239', // Coğrafya-2: Ekonomik Faaliyetler
  // AYT Felsefe Grubu
  'k258', // Felsefe Grubu: Klasik Mantık
  'k259', // Felsefe Grubu: Sembolik Mantık
]);
