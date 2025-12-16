import { addDoc, collection, getDocs } from 'firebase/firestore';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, ListRenderItemInfo, SafeAreaView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebaseConfig';

interface Product {
  id: string;
  name: string;
  priceRewe: number;
  priceAldi: number;
  priceLidl: number;
  priceHerkules: number;
  barcode?: string;
}

export default function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  // Firebase'den ürünleri çek
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const querySnapshot = await getDocs(collection(db, 'products'));
      const productsData: Product[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        productsData.push({
          id: doc.id,
          name: data.name,
          priceRewe: data.priceRewe || 0,
          priceAldi: data.priceAldi || 0,
          priceLidl: data.priceLidl || 0,
          priceHerkules: data.priceHerkules || 0,
          barcode: data.barcode,
        });
      });
      
      setProducts(productsData);
    } catch (error: any) {
      Alert.alert('Hata', `Ürünler yüklenemedi: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // En ucuz marketi bul
  const findCheapest = (product: Product) => {
    const prices: Record<string, number> = {
      'REWE': product.priceRewe,
      'Aldi': product.priceAldi,
      'Lidl': product.priceLidl,
      'Herkules': product.priceHerkules
    };
    
    let cheapest = 'REWE';
    let lowestPrice = prices.REWE;
    
    Object.keys(prices).forEach(store => {
      if (prices[store] > 0 && (lowestPrice === 0 || prices[store] < lowestPrice)) {
        lowestPrice = prices[store];
        cheapest = store;
      }
    });
    
    return cheapest;
  };

  // Filtreleme
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const renderProduct = ({ item }: ListRenderItemInfo<Product>) => {
    const cheapest = findCheapest(item);
    
    return (
      <View style={styles.productCard}>
        <Text style={styles.productName}>{item.name}</Text>
        {item.barcode && (
          <Text style={styles.barcode}>Barkod: {item.barcode}</Text>
        )}
        
        <View style={styles.pricesContainer}>
          <View style={[styles.priceBox, cheapest === 'REWE' && item.priceRewe > 0 && styles.cheapestBox]}>
            <Text style={styles.storeName}>REWE</Text>
            <Text style={[styles.price, cheapest === 'REWE' && item.priceRewe > 0 && styles.cheapestPrice]}>
              {item.priceRewe > 0 ? `€${item.priceRewe.toFixed(2)}` : '—'}
            </Text>
          </View>
          
          <View style={[styles.priceBox, cheapest === 'Aldi' && item.priceAldi > 0 && styles.cheapestBox]}>
            <Text style={styles.storeName}>Aldi</Text>
            <Text style={[styles.price, cheapest === 'Aldi' && item.priceAldi > 0 && styles.cheapestPrice]}>
              {item.priceAldi > 0 ? `€${item.priceAldi.toFixed(2)}` : '—'}
            </Text>
          </View>
          
          <View style={[styles.priceBox, cheapest === 'Lidl' && item.priceLidl > 0 && styles.cheapestBox]}>
            <Text style={styles.storeName}>Lidl</Text>
            <Text style={[styles.price, cheapest === 'Lidl' && item.priceLidl > 0 && styles.cheapestPrice]}>
              {item.priceLidl > 0 ? `€${item.priceLidl.toFixed(2)}` : '—'}
            </Text>
          </View>

          <View style={[styles.priceBox, cheapest === 'Herkules' && item.priceHerkules > 0 && styles.cheapestBox]}>
            <Text style={styles.storeName}>Herkules</Text>
            <Text style={[styles.price, cheapest === 'Herkules' && item.priceHerkules > 0 && styles.cheapestPrice]}>
              {item.priceHerkules > 0 ? `€${item.priceHerkules.toFixed(2)}` : '—'}
            </Text>
          </View>
        </View>
        
        {/* En ucuz göster (sadece fiyat varsa) */}
        {(item.priceRewe > 0 || item.priceAldi > 0 || item.priceLidl > 0 || item.priceHerkules > 0) && (
          <Text style={styles.cheapestTag}>
            En ucuz: {cheapest} (€{
              Math.min(
                ...[item.priceRewe, item.priceAldi, item.priceLidl, item.priceHerkules].filter(p => p > 0)
              ).toFixed(2)
            })
          </Text>
        )}
      </View>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>🛒 Market Fiyat Karşılaştırma</Text>
          <Text style={styles.subtitle}>Alman marketlerinde en ucuz fiyatı bul</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#4caf50" />
          <Text style={styles.loadingText}>Ürünler yükleniyor...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />
      
      <View style={styles.header}>
        <Text style={styles.title}>🛒 Market Fiyat Karşılaştırma</Text>
        <Text style={styles.subtitle}>Alman marketlerinde en ucuz fiyatı bul</Text>
      </View>
      
      <TextInput
        style={styles.searchInput}
        placeholder="Ürün ara (örn: Milch, Butter, Eier)..."
        value={searchQuery}
        onChangeText={setSearchQuery}
      />

      {/* Test butonu - geliştirme bittikten sonra silebilirsiniz */}
      <TouchableOpacity 
        style={styles.testButton}
        onPress={async () => {
          try {
            await addDoc(collection(db, 'products'), {
              name: 'Test Ürün ' + Date.now(),
              barcode: '123456789' + Date.now(),
              priceRewe: 2.99,
              priceAldi: 2.49,
              priceLidl: 2.39,
              createdAt: new Date()
            });
            Alert.alert('Başarılı!', 'Test ürünü eklendi!');
            fetchProducts(); // Listeyi yenile
          } catch (error: any) {
            Alert.alert('Hata', error.message);
          }
        }}
      >
        <Text style={styles.testButtonText}>🔥 Test Ürünü Ekle</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={styles.refreshButton}
        onPress={fetchProducts}
      >
        <Text style={styles.refreshButtonText}>🔄 Yenile</Text>
      </TouchableOpacity>
      
      <FlatList
        data={filteredProducts}
        renderItem={renderProduct}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        style={{ marginBottom: 100 }}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            {searchQuery ? 'Ürün bulunamadı' : products.length === 0 ? 'Henüz ürün yok. Barkod tarayarak ekleyin!' : 'Arama yapın'}
          </Text>
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#666',
  },
  header: {
    backgroundColor: '#2E5C8A',
    padding: 20,
    paddingTop: 10,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 14,
    color: '#e0e0e0',
  },
  searchInput: {
    backgroundColor: '#fff',
    margin: 15,
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  testButton: {
    backgroundColor: '#FF6B35',
    marginHorizontal: 15,
    marginBottom: 10,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  testButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  refreshButton: {
    backgroundColor: '#2E5C8A',
    marginHorizontal: 15,
    marginBottom: 15,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  refreshButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  listContainer: {
    padding: 15,
    paddingTop: 5,
    paddingBottom: 100,
  },
  productCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  productName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#333',
  },
  barcode: {
    fontSize: 12,
    color: '#999',
    marginBottom: 12,
  },
  pricesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  priceBox: {
    flex: 1,
    alignItems: 'center',
    padding: 10,
    borderRadius: 8,
    backgroundColor: '#f9f9f9',
    marginHorizontal: 3,
  },
  cheapestBox: {
    backgroundColor: '#e8f5e9',
    borderWidth: 2,
    borderColor: '#4caf50',
  },
  storeName: {
    fontSize: 12,
    color: '#666',
    marginBottom: 5,
  },
  price: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  cheapestPrice: {
    color: '#4caf50',
    fontSize: 18,
  },
  cheapestTag: {
    marginTop: 8,
    fontSize: 14,
    color: '#4caf50',
    fontWeight: 'bold',
    textAlign: 'center',
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 50,
    fontSize: 16,
    color: '#999',
  },
});