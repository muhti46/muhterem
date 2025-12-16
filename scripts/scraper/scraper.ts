/**
 * Weilburg Market Fiyat Scraper
 * 
 * Bu script REWE, Lidl, Aldi ve Herkules fiyatlarını çeker
 * ve Firebase veritabanını günceller.
 * 
 * Kullanım: npx ts-node scripts/scraper/scraper.ts
 */

import * as cheerio from 'cheerio';
import { initializeApp } from 'firebase/app';
import { getFirestore, doc, setDoc, collection, getDocs } from 'firebase/firestore';
import { MARKETS, MarketKey, Product } from './config';

// Firebase config
const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || "AIzaSyDFk7hkslVkFEHjPyfGST3ijYqVnNxlJwU",
  authDomain: "marketpriceapp-cfee8.firebaseapp.com",
  projectId: "marketpriceapp-cfee8",
  storageBucket: "marketpriceapp-cfee8.firebasestorage.app",
  messagingSenderId: "700502026498",
  appId: "1:700502026498:web:20ba53042a521fe2ab2e0e"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

// Rate limiting - siteleri yormamak için
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// User-Agent - normal tarayıcı gibi görünmek için
const headers = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'de-DE,de;q=0.9,en;q=0.8',
};

// ============ REWE SCRAPER ============
async function scrapeRewe(searchTerm: string): Promise<{ name: string; price: number; barcode?: string }[]> {
  try {
    const url = `https://shop.rewe.de/api/products?search=${encodeURIComponent(searchTerm)}&market=540622&serviceTypes=PICKUP`;
    
    const response = await fetch(url, {
      headers: {
        ...headers,
        'Accept': 'application/json',
      }
    });
    
    if (!response.ok) {
      console.log(`REWE API error: ${response.status}`);
      return [];
    }
    
    const data = await response.json();
    
    return (data.products || []).map((p: any) => ({
      name: p.name,
      price: p.price?.value || 0,
      barcode: p.gtin,
      imageUrl: p.imageUrl,
      brand: p.brand,
    }));
  } catch (error) {
    console.error('REWE scraping error:', error);
    return [];
  }
}

// ============ LIDL SCRAPER ============
async function scrapeLidl(searchTerm: string): Promise<{ name: string; price: number }[]> {
  try {
    // Lidl'in arama sayfası
    const url = `https://www.lidl.de/q/search?q=${encodeURIComponent(searchTerm)}`;
    
    const response = await fetch(url, { headers });
    const html = await response.text();
    const $ = cheerio.load(html);
    
    const products: { name: string; price: number }[] = [];
    
    // Lidl ürün kartlarını parse et
    $('[data-grid-data]').each((_, element) => {
      try {
        const data = JSON.parse($(element).attr('data-grid-data') || '{}');
        if (data.price) {
          products.push({
            name: data.fullTitle || data.title,
            price: parseFloat(data.price.price) || 0,
          });
        }
      } catch (e) {
        // JSON parse error, skip
      }
    });
    
    return products;
  } catch (error) {
    console.error('Lidl scraping error:', error);
    return [];
  }
}

// ============ ALDI SCRAPER ============
async function scrapeAldi(searchTerm: string): Promise<{ name: string; price: number }[]> {
  try {
    const url = `https://www.aldi-sued.de/de/suche.html?q=${encodeURIComponent(searchTerm)}`;
    
    const response = await fetch(url, { headers });
    const html = await response.text();
    const $ = cheerio.load(html);
    
    const products: { name: string; price: number }[] = [];
    
    // Aldi ürün kartları
    $('.mod-article-tile').each((_, element) => {
      const name = $(element).find('.mod-article-tile__title').text().trim();
      const priceText = $(element).find('.price__wrapper').text().trim();
      const price = parseFloat(priceText.replace(',', '.').replace(/[^0-9.]/g, ''));
      
      if (name && price) {
        products.push({ name, price });
      }
    });
    
    return products;
  } catch (error) {
    console.error('Aldi scraping error:', error);
    return [];
  }
}

// ============ HERKULES SCRAPER ============
async function scrapeHerkules(searchTerm: string): Promise<{ name: string; price: number }[]> {
  try {
    // Herkules market - Hessen bölgesi
    // Not: Herkules'in online mağazası sınırlı, haftalık prospekt var
    const url = `https://www.herkules.de/angebote/`;
    
    const response = await fetch(url, { headers });
    const html = await response.text();
    const $ = cheerio.load(html);
    
    const products: { name: string; price: number }[] = [];
    
    // Haftalık teklifleri çek
    $('.product-item, .offer-item').each((_, element) => {
      const name = $(element).find('.product-name, .title').text().trim();
      const priceText = $(element).find('.price, .product-price').text().trim();
      const price = parseFloat(priceText.replace(',', '.').replace(/[^0-9.]/g, ''));
      
      if (name && price && name.toLowerCase().includes(searchTerm.toLowerCase())) {
        products.push({ name, price });
      }
    });
    
    return products;
  } catch (error) {
    console.error('Herkules scraping error:', error);
    return [];
  }
}

// ============ ANA SCRAPER FONKSİYONU ============
async function scrapeAllMarkets(searchTerm: string) {
  console.log(`\n🔍 "${searchTerm}" için fiyatlar aranıyor...\n`);
  
  const results: { [key in MarketKey]?: { name: string; price: number }[] } = {};
  
  // Paralel olarak tüm marketlerden çek
  const [reweResults, lidlResults, aldiResults, herkulesResults] = await Promise.all([
    scrapeRewe(searchTerm),
    delay(500).then(() => scrapeLidl(searchTerm)),
    delay(1000).then(() => scrapeAldi(searchTerm)),
    delay(1500).then(() => scrapeHerkules(searchTerm)),
  ]);
  
  results.rewe = reweResults;
  results.lidl = lidlResults;
  results.aldi = aldiResults;
  results.herkules = herkulesResults;
  
  // Sonuçları göster
  console.log('📊 Sonuçlar:\n');
  for (const [market, products] of Object.entries(results)) {
    const marketInfo = MARKETS[market as MarketKey];
    console.log(`${marketInfo.name}:`);
    if (products && products.length > 0) {
      products.slice(0, 3).forEach(p => {
        console.log(`  - ${p.name}: €${p.price.toFixed(2)}`);
      });
    } else {
      console.log('  - Ürün bulunamadı');
    }
    console.log('');
  }
  
  return results;
}

// ============ FIREBASE GÜNCELLEME ============
async function updateFirebaseWithPrice(
  barcode: string,
  productName: string,
  market: MarketKey,
  price: number
) {
  try {
    const productRef = doc(db, 'products', barcode);
    
    const updateData = {
      barcode,
      name: productName,
      [`prices.${market}`]: {
        price,
        currency: 'EUR',
        lastUpdated: new Date().toISOString(),
        available: true,
      },
      updatedAt: new Date().toISOString(),
    };
    
    await setDoc(productRef, updateData, { merge: true });
    console.log(`✅ Firebase güncellendi: ${productName} @ ${MARKETS[market].name} = €${price}`);
  } catch (error) {
    console.error('Firebase güncelleme hatası:', error);
  }
}

// ============ TOPLU ÜRÜN GÜNCELLEME ============
async function updateAllProducts() {
  console.log('🚀 Tüm ürünler güncelleniyor...\n');
  
  try {
    // Firebase'den mevcut ürünleri çek
    const productsRef = collection(db, 'products');
    const snapshot = await getDocs(productsRef);
    
    if (snapshot.empty) {
      console.log('⚠️ Veritabanında ürün yok. Önce ürün ekleyin.');
      return;
    }
    
    for (const docSnap of snapshot.docs) {
      const product = docSnap.data();
      console.log(`\n📦 ${product.name} güncelleniyor...`);
      
      // Her market için fiyat ara
      const reweResults = await scrapeRewe(product.name);
      if (reweResults.length > 0) {
        await updateFirebaseWithPrice(
          product.barcode,
          product.name,
          'rewe',
          reweResults[0].price
        );
      }
      
      await delay(2000); // Rate limiting
      
      const lidlResults = await scrapeLidl(product.name);
      if (lidlResults.length > 0) {
        await updateFirebaseWithPrice(
          product.barcode,
          product.name,
          'lidl',
          lidlResults[0].price
        );
      }
      
      await delay(2000);
    }
    
    console.log('\n✅ Tüm ürünler güncellendi!');
  } catch (error) {
    console.error('Güncelleme hatası:', error);
  }
}

// ============ POPÜLER ÜRÜNLER LİSTESİ ============
const POPULAR_PRODUCTS = [
  { barcode: '4005500201274', name: 'Nutella 750g' },
  { barcode: '4017100024405', name: 'Milka Alpenmilch 100g' },
  { barcode: '5000112637922', name: 'Coca-Cola 1.5L' },
  { barcode: '4001724819806', name: 'Haribo Goldbären 200g' },
  { barcode: '4000521006600', name: 'Barilla Spaghetti No.5 500g' },
  { barcode: '4002359001234', name: 'Müller Milch' },
  { barcode: '4011800521011', name: 'Ritter Sport Vollmilch 100g' },
  { barcode: '40084015', name: 'Heinz Ketchup 500ml' },
  { barcode: '7613034626844', name: 'Nescafe Gold 200g' },
  { barcode: '4017100263002', name: 'Philadelphia Original 175g' },
];

async function initializeWithPopularProducts() {
  console.log('📦 Popüler ürünler ekleniyor...\n');
  
  for (const product of POPULAR_PRODUCTS) {
    console.log(`\n🔍 ${product.name} işleniyor...`);
    
    // REWE'den fiyat çek
    const reweResults = await scrapeRewe(product.name);
    if (reweResults.length > 0) {
      await updateFirebaseWithPrice(
        product.barcode,
        product.name,
        'rewe',
        reweResults[0].price
      );
    }
    
    await delay(3000); // Rate limiting - IP ban yememek için
  }
  
  console.log('\n✅ Popüler ürünler eklendi!');
}

// ============ CLI ============
const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case 'search':
    const searchTerm = args.slice(1).join(' ');
    if (!searchTerm) {
      console.log('Kullanım: npx ts-node scraper.ts search <ürün adı>');
      process.exit(1);
    }
    scrapeAllMarkets(searchTerm);
    break;
    
  case 'update':
    updateAllProducts();
    break;
    
  case 'init':
    initializeWithPopularProducts();
    break;
    
  default:
    console.log(`
🛒 Weilburg Market Fiyat Scraper
================================

Komutlar:
  search <ürün>  - Tüm marketlerde ürün ara
  update         - Veritabanındaki tüm ürünleri güncelle
  init           - Popüler ürünlerle başlat

Örnekler:
  npx ts-node scraper.ts search nutella
  npx ts-node scraper.ts update
  npx ts-node scraper.ts init
    `);
}
