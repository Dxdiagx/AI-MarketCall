/**
 * Seed the database with sample Turkish marketplace products.
 * Runs at startup only if the products table is empty.
 */
import { db, productsTable, platformsTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "./logger";

const SAMPLE_PRODUCTS = [
  // Elektronik
  {
    name: "Xiaomi Redmi Note 13 Pro 256GB Akıllı Telefon",
    barcode: "6941812765432",
    brand: "Xiaomi",
    model: "Redmi Note 13 Pro",
    category: "Elektronik > Telefon",
    imageUrl: null,
    description: "6.67 inç AMOLED ekran, 200MP kamera, 5100mAh batarya, NFC destekli",
  },
  {
    name: "Samsung Galaxy A55 128GB Akıllı Telefon",
    barcode: "8806095073194",
    brand: "Samsung",
    model: "Galaxy A55",
    category: "Elektronik > Telefon",
    imageUrl: null,
    description: "6.6 inç Super AMOLED, 50MP kamera, IP67 su geçirmezlik",
  },
  {
    name: "Apple AirPods 3. Nesil Kablosuz Kulaklık",
    barcode: "0194253376859",
    brand: "Apple",
    model: "AirPods 3rd Gen",
    category: "Elektronik > Kulaklık",
    imageUrl: null,
    description: "Mekansal ses, uyarlanabilir EQ, MagSafe şarj kutusu",
  },
  {
    name: "JBL Charge 5 Bluetooth Hoparlör",
    barcode: "0050036396010",
    brand: "JBL",
    model: "Charge 5",
    category: "Elektronik > Hoparlör",
    imageUrl: null,
    description: "IP67 su geçirmez, 20 saat çalma süresi, güç bankası özelliği",
  },
  {
    name: "Logitech MX Master 3S Kablosuz Mouse",
    barcode: "5099206099876",
    brand: "Logitech",
    model: "MX Master 3S",
    category: "Elektronik > Bilgisayar Aksesuarı",
    imageUrl: null,
    description: "8000 DPI, sessiz tıklama, USB-C şarj, çoklu cihaz bağlantısı",
  },
  {
    name: "Xiaomi 68W Kablosuz Şarj Standı",
    barcode: "6934177765567",
    brand: "Xiaomi",
    model: "68W Wireless Charger",
    category: "Elektronik > Şarj Aleti",
    imageUrl: null,
    description: "Hızlı kablosuz şarj, Qi uyumlu, kompakt tasarım",
  },
  // Ev & Yaşam
  {
    name: "Philips Hue Akıllı LED Ampul E27 9W",
    barcode: "8718699673147",
    brand: "Philips",
    model: "Hue White",
    category: "Ev & Yaşam > Aydınlatma",
    imageUrl: null,
    description: "2700K sıcak beyaz, Bluetooth kontrol, 806 lümen",
  },
  {
    name: "Tefal Easy Fry Precision Airfryer 4.2L",
    barcode: "3016662023156",
    brand: "Tefal",
    model: "Easy Fry Precision",
    category: "Ev & Mutfak > Fritöz",
    imageUrl: null,
    description: "4.2 litre kapasite, 7 program, dijital kontrol paneli, 1500W",
  },
  {
    name: "Bosch TDA5070GB Buharlı Ütü",
    barcode: "4242005046843",
    brand: "Bosch",
    model: "TDA5070GB",
    category: "Ev & Mutfak > Ütü",
    imageUrl: null,
    description: "2700W, 40g/dk buhar çıkışı, anti-kalk sistemi",
  },
  {
    name: "Karcher K4 Premium Yüksek Basınçlı Yıkama",
    barcode: "4039784900805",
    brand: "Kärcher",
    model: "K4 Premium",
    category: "Ev & Bahçe > Temizlik",
    imageUrl: null,
    description: "130 bar, 1800W motor, Vario Lance ve DirtBlaster ek başlıkları",
  },
  {
    name: "Nespresso Vertuo Pop Kahve Makinesi",
    barcode: "7630154941189",
    brand: "Nespresso",
    model: "Vertuo Pop",
    category: "Ev & Mutfak > Kahve Makinesi",
    imageUrl: null,
    description: "Santrifüj teknolojisi, 5 fincan büyüklüğü, 15 saniye ısınma süresi",
  },
  // Spor & Outdoor
  {
    name: "Garmin Forerunner 265 Akıllı Koşu Saati",
    barcode: "0753759316198",
    brand: "Garmin",
    model: "Forerunner 265",
    category: "Spor > Akıllı Saat",
    imageUrl: null,
    description: "AMOLED ekran, GPS, kalp atışı, VO2 max ölçümü, 13 gün pil ömrü",
  },
  {
    name: "Nike Air Max 270 Erkek Spor Ayakkabı (42)",
    barcode: "0193151718804",
    brand: "Nike",
    model: "Air Max 270",
    category: "Spor > Ayakkabı",
    imageUrl: null,
    description: "270 derece Air birimi, hafif köpük taban, nefes alabilir üst material",
  },
  {
    name: "Under Armour Coldgear Kapüşonlu Sweatshirt",
    barcode: "0194513618205",
    brand: "Under Armour",
    model: "ColdGear Hoodie",
    category: "Spor > Giyim",
    imageUrl: null,
    description: "İki katlı ColdGear kumaş, nem yönetimi, sıkıştırma kesim",
  },
  // Güzellik & Kişisel Bakım
  {
    name: "Oral-B iO Series 9 Elektrikli Diş Fırçası",
    barcode: "4210201427469",
    brand: "Oral-B",
    model: "iO Series 9",
    category: "Kişisel Bakım > Diş Fırçası",
    imageUrl: null,
    description: "Yapay zeka teknolojisi, 7 temizlik modu, 3D akıllı baskı sensörü",
  },
  {
    name: "Braun Series 9 Pro Tıraş Makinesi",
    barcode: "4210201431299",
    brand: "Braun",
    model: "Series 9 Pro",
    category: "Kişisel Bakım > Tıraş Makinesi",
    imageUrl: null,
    description: "5 başlık sistemi, FlexBlade Pro, 40 dakika pil ömrü, kuru ve ıslak kullanım",
  },
  {
    name: "Dyson Airwrap Multi Styler Saç Şekillendirici",
    barcode: "5025155035177",
    brand: "Dyson",
    model: "Airwrap Multi Styler",
    category: "Kişisel Bakım > Saç Bakım",
    imageUrl: null,
    description: "Coanda hava akımı teknolojisi, 6 farklı ek başlık, ısı kontrolü",
  },
  // Bebek & Çocuk
  {
    name: "Chicco Cortina Together Ikiz Bebek Arabası",
    barcode: "8058664174577",
    brand: "Chicco",
    model: "Cortina Together",
    category: "Bebek > Bebek Arabası",
    imageUrl: null,
    description: "İkiz taşıma, yan yana oturma, geniş alışveriş sepeti, katlanabilir",
  },
  {
    name: "LEGO Technic Ferrari Daytona SP3 (42143)",
    barcode: "5702017117485",
    brand: "LEGO",
    model: "Technic 42143",
    category: "Oyuncak > LEGO",
    imageUrl: null,
    description: "3778 parça, 1:8 ölçek, V12 motor detayı, 18+ yaş",
  },
  // Gıda & İçecek (ambalajlı)
  {
    name: "Nescafé Gold 200g Kahve Kavanozu",
    barcode: "7613033087431",
    brand: "Nescafé",
    model: "Gold 200g",
    category: "Gıda > Kahve",
    imageUrl: null,
    description: "Arabica ve Robusta karışımı, pürüzsüz lezzet, cam kavanoz",
  },
  // Ofis & Kırtasiye
  {
    name: "HP LaserJet MFP M232dw Yazıcı",
    barcode: "0194850670251",
    brand: "HP",
    model: "LaserJet MFP M232dw",
    category: "Ofis > Yazıcı",
    imageUrl: null,
    description: "Siyah beyaz laser, WiFi, çift taraflı baskı, tarama, 30 syf/dk",
  },
  {
    name: "Moleskine Classic Ruled Sert Kapak Defter A5",
    barcode: "8053853600714",
    brand: "Moleskine",
    model: "Classic Ruled A5",
    category: "Ofis > Defter",
    imageUrl: null,
    description: "240 sayfa, çizgili, elastik kapama, arka cep, 2 yer imi",
  },
  // Araba Aksesuarı
  {
    name: "Xiaomi 70mai Dash Cam Pro Plus+ Araç Kamerası",
    barcode: "6971669784261",
    brand: "70mai",
    model: "Dash Cam Pro Plus+",
    category: "Araç > Dash Kamera",
    imageUrl: null,
    description: "2.5K çözünürlük, ADAS, gece görüş, WiFi, GPS",
  },
  {
    name: "Anker Nano 30W USB-C Araç Şarjı",
    barcode: "0194644129712",
    brand: "Anker",
    model: "Nano 30W",
    category: "Araç > Şarj",
    imageUrl: null,
    description: "30W USB-C Power Delivery, kompakt tasarım, evrensel uyumluluk",
  },
  // Kitap (popüler satış kategorisi)
  {
    name: "Dune - Frank Herbert (Türkçe Çeviri)",
    barcode: "9789750730986",
    brand: null,
    model: null,
    category: "Kitap > Roman",
    imageUrl: null,
    description: "Bilim kurgunun başyapıtı. Frank Herbert'in en bilinen romanı. Çeviri: Deniz Candaş",
  },
];

const PLATFORMS_SEED = [
  { slug: "trendyol", name: "Trendyol", commissionRate: 14.5 },
  { slug: "hepsiburada", name: "Hepsiburada", commissionRate: 12 },
  { slug: "amazon-tr", name: "Amazon Türkiye", commissionRate: 15 },
  { slug: "n11", name: "N11", commissionRate: 11.5 },
  { slug: "pttavm", name: "PttAVM", commissionRate: 8 },
  { slug: "ciceksepeti", name: "ÇiçekSepeti", commissionRate: 10 },
  { slug: "koctas", name: "Koçtaş", commissionRate: 9.5 },
  { slug: "carrefoursa", name: "CarrefourSA", commissionRate: 9 },
  { slug: "migros", name: "Migros", commissionRate: 8.5 },
  { slug: "a101", name: "A101", commissionRate: 6 },
  { slug: "sok", name: "Şok", commissionRate: 6.5 },
  { slug: "bim", name: "BİM", commissionRate: 5.5 },
];

export async function seedDatabase() {
  try {
    // Seed platforms if missing
    const existingPlatforms = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(platformsTable);

    if ((existingPlatforms[0]?.count ?? 0) === 0) {
      logger.info("Seeding platforms...");
      for (const platform of PLATFORMS_SEED) {
        await db
          .insert(platformsTable)
          .values({ ...platform, isActive: true })
          .onConflictDoNothing();
      }
      logger.info({ count: PLATFORMS_SEED.length }, "Platforms seeded");
    }

    // Seed products if missing
    const existingProducts = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(productsTable);

    if ((existingProducts[0]?.count ?? 0) === 0) {
      logger.info("Seeding sample products...");
      await db.insert(productsTable).values(SAMPLE_PRODUCTS).onConflictDoNothing();
      logger.info({ count: SAMPLE_PRODUCTS.length }, "Sample products seeded");
    }
  } catch (err) {
    logger.error({ err }, "Seed failed — continuing anyway");
  }
}
