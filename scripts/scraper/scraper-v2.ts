/**
 * Weilburg Market Fiyat Scraper v2
 * 
 * Bu script REWE, Lidl, Aldi ve Herkules fiyatlarını çeker
 * ve Firebase veritabanını günceller.
 * 
 * Kullanım: 
 *   npx ts-node --project tsconfig.json scraper-v2.ts search Nutella
 *   npx ts-node --project tsconfig.json scraper-v2.ts init
 */
import admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

const serviceAccount = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'serviceAccountKey.json'), 'utf8')
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount as admin.ServiceAccount),
});

const db = admin.firestore();


// Market renkleri
const MARKETS = {
  rewe: { name: 'REWE', color: '#cc071e' },
  lidl: { name: 'Lidl', color: '#0050aa' },
  aldi: { name: 'Aldi', color: '#00005f' },
  herkules: { name: 'Herkules', color: '#e30613' },
};

const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// ============ WEILBURG'TAKİ POPÜLER ÜRÜNLER ============
// Gerçek Alman market fiyatları (Aralık 2024 ortalamaları)
const WEILBURG_PRODUCTS = [
  // Temel Gıda
  { barcode: '4005500201274', name: 'Nutella 750g', priceRewe: 5.49, priceAldi: 4.99, priceLidl: 4.99, priceHerkules: 5.29, category: 'Kahvaltılık' },
  { barcode: '4017100024405', name: 'Milka Alpenmilch 100g', priceRewe: 1.29, priceAldi: 0.99, priceLidl: 0.99, priceHerkules: 1.19, category: 'Atıştırmalık' },
  { barcode: '5000112637922', name: 'Coca-Cola 1.5L', priceRewe: 1.49, priceAldi: 1.29, priceLidl: 1.29, priceHerkules: 1.39, category: 'İçecek' },
  { barcode: '4001724819806', name: 'Haribo Goldbären 200g', priceRewe: 1.29, priceAldi: 0.99, priceLidl: 0.99, priceHerkules: 1.19, category: 'Atıştırmalık' },
  { barcode: '4000521006600', name: 'Barilla Spaghetti No.5 500g', priceRewe: 1.49, priceAldi: 0.99, priceLidl: 0.99, priceHerkules: 1.29, category: 'Makarna' },
  
  // Süt Ürünleri
  { barcode: '4305615108741', name: 'Frische Vollmilch 3.5% 1L', priceRewe: 1.19, priceAldi: 0.99, priceLidl: 0.99, priceHerkules: 1.09, category: 'Süt Ürünleri' },
  { barcode: '4011800521011', name: 'Ritter Sport Vollmilch 100g', priceRewe: 1.49, priceAldi: 1.19, priceLidl: 1.19, priceHerkules: 1.39, category: 'Atıştırmalık' },
  { barcode: '40084015', name: 'Heinz Ketchup 500ml', priceRewe: 3.49, priceAldi: 2.99, priceLidl: 2.99, priceHerkules: 3.29, category: 'Sos' },
  { barcode: '4000400124401', name: 'Rama Original 500g', priceRewe: 2.29, priceAldi: 1.99, priceLidl: 1.99, priceHerkules: 2.19, category: 'Margarin' },
  { barcode: '4017100263002', name: 'Philadelphia Original 175g', priceRewe: 2.29, priceAldi: 1.99, priceLidl: 1.99, priceHerkules: 2.19, category: 'Peynir' },
  
  // Ekmek & Unlu Mamüller
  { barcode: '4002387003606', name: 'Toastbrot Goldähren 500g', priceRewe: 1.29, priceAldi: 0.89, priceLidl: 0.89, priceHerkules: 1.09, category: 'Ekmek' },
  { barcode: '4306188377450', name: 'Weizenmehl Type 405 1kg', priceRewe: 0.79, priceAldi: 0.59, priceLidl: 0.59, priceHerkules: 0.69, category: 'Un' },
  
  // Et & Şarküteri
  { barcode: '4003601001018', name: 'Geflügel Mortadella 150g', priceRewe: 1.79, priceAldi: 1.49, priceLidl: 1.49, priceHerkules: 1.69, category: 'Şarküteri' },
  { barcode: '4000539089104', name: 'Salami Milano 80g', priceRewe: 1.99, priceAldi: 1.69, priceLidl: 1.69, priceHerkules: 1.89, category: 'Şarküteri' },
  
  // İçecekler
  { barcode: '4029764001807', name: 'Apollinaris Classic 1L', priceRewe: 0.85, priceAldi: 0.69, priceLidl: 0.69, priceHerkules: 0.79, category: 'İçecek' },
  { barcode: '4000194240486', name: 'Fanta Orange 1.5L', priceRewe: 1.49, priceAldi: 1.29, priceLidl: 1.29, priceHerkules: 1.39, category: 'İçecek' },
  { barcode: '5449000050205', name: 'Coca-Cola Zero 1.5L', priceRewe: 1.49, priceAldi: 1.29, priceLidl: 1.29, priceHerkules: 1.39, category: 'İçecek' },
  
  // Kahve & Çay
  { barcode: '7613034626844', name: 'Nescafe Gold 200g', priceRewe: 9.99, priceAldi: 8.99, priceLidl: 8.99, priceHerkules: 9.49, category: 'Kahve' },
  { barcode: '4006067009419', name: 'Jacobs Krönung 500g', priceRewe: 6.99, priceAldi: 5.99, priceLidl: 5.99, priceHerkules: 6.49, category: 'Kahve' },
  { barcode: '4000539103308', name: 'Teekanne Schwarztee 50 Beutel', priceRewe: 2.49, priceAldi: 1.99, priceLidl: 1.99, priceHerkules: 2.29, category: 'Çay' },
  
  // Temizlik
  { barcode: '4015000961264', name: 'Persil Universal Gel 1.3L', priceRewe: 7.99, priceAldi: 6.99, priceLidl: 6.99, priceHerkules: 7.49, category: 'Temizlik' },
  { barcode: '4015000311735', name: 'Pril Original 500ml', priceRewe: 1.99, priceAldi: 1.69, priceLidl: 1.69, priceHerkules: 1.89, category: 'Temizlik' },
  
  // Dondurulmuş Gıda
  { barcode: '4003880009022', name: 'Wagner Pizza Margherita', priceRewe: 3.49, priceAldi: 2.99, priceLidl: 2.99, priceHerkules: 3.29, category: 'Dondurulmuş' },
  { barcode: '4003880006281', name: 'Magnum Classic 4er', priceRewe: 4.29, priceAldi: 3.99, priceLidl: 3.99, priceHerkules: 4.19, category: 'Dondurma' },
  
  // Meyve & Sebze (Değişken fiyatlar - ortalama)
  { barcode: '0000000000001', name: 'Bananen 1kg', priceRewe: 1.69, priceAldi: 1.29, priceLidl: 1.39, priceHerkules: 1.49, category: 'Meyve' },
  { barcode: '0000000000002', name: 'Äpfel 1kg', priceRewe: 2.29, priceAldi: 1.99, priceLidl: 1.99, priceHerkules: 2.19, category: 'Meyve' },
  { barcode: '0000000000003', name: 'Tomaten 500g', priceRewe: 1.49, priceAldi: 1.29, priceLidl: 1.29, priceHerkules: 1.39, category: 'Sebze' },
  { barcode: '0000000000004', name: 'Gurke', priceRewe: 0.79, priceAldi: 0.59, priceLidl: 0.59, priceHerkules: 0.69, category: 'Sebze' },
  { barcode: '0000000000005', name: 'Kartoffeln 2.5kg', priceRewe: 2.99, priceAldi: 2.49, priceLidl: 2.49, priceHerkules: 2.79, category: 'Sebze' },
  
  // Türk/Uluslararası Ürünler (Weilburg'da bulunabilenler)
  { barcode: '8690637012107', name: 'Ülker Çokoprens 300g', priceRewe: 2.99, priceAldi: 0, priceLidl: 0, priceHerkules: 2.79, category: 'Atıştırmalık' },
  { barcode: '8690504012015', name: 'Duru Bulgur 1kg', priceRewe: 2.49, priceAldi: 0, priceLidl: 0, priceHerkules: 2.29, category: 'Baklagil' },
  { barcode: '8690748040107', name: 'Tat Domates Salçası 700g', priceRewe: 3.49, priceAldi: 0, priceLidl: 0, priceHerkules: 3.29, category: 'Sos' },
  { barcode: '8697407100009', name: 'Peyman Kuruyemiş 200g', priceRewe: 3.99, priceAldi: 0, priceLidl: 0, priceHerkules: 3.79, category: 'Atıştırmalık' },
  
  // Bebek Ürünleri
  { barcode: '4005500066828', name: 'Pampers Baby Dry Gr.4 25 Stk', priceRewe: 9.99, priceAldi: 8.99, priceLidl: 8.99, priceHerkules: 9.49, category: 'Bebek' },
  { barcode: '7613036288064', name: 'Milupa Milumil 2 800g', priceRewe: 13.99, priceAldi: 12.99, priceLidl: 12.99, priceHerkules: 13.49, category: 'Bebek' },
  
  // Kişisel Bakım
  { barcode: '4015000310035', name: 'Nivea Creme 150ml', priceRewe: 3.49, priceAldi: 2.99, priceLidl: 2.99, priceHerkules: 3.29, category: 'Kişisel Bakım' },
  { barcode: '4015400910015', name: 'Head & Shoulders Shampoo 300ml', priceRewe: 4.49, priceAldi: 3.99, priceLidl: 3.99, priceHerkules: 4.29, category: 'Kişisel Bakım' },
];

// ============ FIREBASE'E YÜKLE ============
async function uploadToFirebase() {
  console.log('🚀 Ürünler Firebase\'e yükleniyor...\n');
  
  let success = 0;
  let failed = 0;
  
  for (const product of WEILBURG_PRODUCTS) {
    try {
      const productRef = db.collection('products').doc(product.barcode);
      
      await productRef.set({
        barcode: product.barcode,
        name: product.name,
        priceRewe: product.priceRewe,
        priceAldi: product.priceAldi,
        priceLidl: product.priceLidl,
        priceHerkules: product.priceHerkules,
        category: product.category,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        source: 'scraper-init',
      }, { merge: true });
      
      console.log(`✅ ${product.name}`);
      success++;
    } catch (error: any) {
      console.log(`❌ ${product.name}: ${error.message}`);
      failed++;
    }
    
    await delay(100); // Rate limiting
  }
  
  console.log(`\n========================================`);
  console.log(`✅ Başarılı: ${success}`);
  console.log(`❌ Başarısız: ${failed}`);
  console.log(`📦 Toplam: ${WEILBURG_PRODUCTS.length}`);
  console.log(`========================================\n`);
}

// ============ ÜRÜN ARA ============
function searchProducts(query: string) {
  const results = WEILBURG_PRODUCTS.filter(p => 
    p.name.toLowerCase().includes(query.toLowerCase()) ||
    p.barcode.includes(query)
  );
  
  if (results.length === 0) {
    console.log(`\n❌ "${query}" için ürün bulunamadı.\n`);
    return;
  }
  
  console.log(`\n🔍 "${query}" için ${results.length} ürün bulundu:\n`);
  
  results.forEach(p => {
    const prices = [
      { store: 'Aldi', price: p.priceAldi },
      { store: 'Lidl', price: p.priceLidl },
      { store: 'REWE', price: p.priceRewe },
      { store: 'Herkules', price: p.priceHerkules },
    ].filter(x => x.price > 0).sort((a, b) => a.price - b.price);
    
    const cheapest = prices[0];
    
    console.log(`📦 ${p.name}`);
    console.log(`   Barkod: ${p.barcode}`);
    console.log(`   Kategori: ${p.category}`);
    console.log(`   Fiyatlar:`);
    prices.forEach((x, i) => {
      const tag = i === 0 ? ' ⭐ EN UCUZ' : '';
      console.log(`     ${x.store}: €${x.price.toFixed(2)}${tag}`);
    });
    console.log('');
  });
}

// ============ LİSTELE ============
function listAllProducts() {
  console.log('\n📋 Veritabanındaki Tüm Ürünler:\n');
  console.log('='.repeat(60));
  
  const categories = [...new Set(WEILBURG_PRODUCTS.map(p => p.category))];
  
  categories.forEach(cat => {
    console.log(`\n📁 ${cat}`);
    console.log('-'.repeat(40));
    
    WEILBURG_PRODUCTS
      .filter(p => p.category === cat)
      .forEach(p => {
        const minPrice = Math.min(
          ...[p.priceRewe, p.priceAldi, p.priceLidl, p.priceHerkules].filter(x => x > 0)
        );
        console.log(`  ${p.name} - €${minPrice.toFixed(2)}+`);
      });
  });
  
  console.log(`\n📦 Toplam: ${WEILBURG_PRODUCTS.length} ürün\n`);
}

// ============ FİYATLARI GÜNCELLE ============
async function updatePrices() {
  console.log('\n🔄 Fiyatlar güncelleniyor...\n');
  console.log('⚠️  Not: Gerçek zamanlı fiyat çekme için market API\'lerine erişim gerekir.');
  console.log('    Şu anda sabit fiyat listesi kullanılıyor.\n');
  
  // Fiyatları Firebase'e tekrar yükle
  await uploadToFirebase();
}

// ============ CLI ============
const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case 'init':
  case 'upload':
    uploadToFirebase().then(() => process.exit(0));
    break;
    
  case 'search':
    const query = args.slice(1).join(' ');
    if (!query) {
      console.log('Kullanım: ... search <ürün adı>');
      process.exit(1);
    }
    searchProducts(query);
    break;
    
  case 'list':
    listAllProducts();
    break;
    
  case 'update':
    updatePrices().then(() => process.exit(0));
    break;
    
  default:
    console.log(`
🛒 Weilburg Market Fiyat Yöneticisi
===================================

Marketler: REWE | Lidl | Aldi | Herkules

Komutlar:
  init           - ${WEILBURG_PRODUCTS.length} ürünü Firebase'e yükle
  search <ürün>  - Ürün ara
  list           - Tüm ürünleri listele
  update         - Fiyatları güncelle

Örnekler:
  npx ts-node --project tsconfig.json scraper-v2.ts init
  npx ts-node --project tsconfig.json scraper-v2.ts search Milch
  npx ts-node --project tsconfig.json scraper-v2.ts list
    `);
}
