import { router } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import { CameraView, useCameraPermissions, type BarcodeScanningResult } from 'expo-camera';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../firebaseConfig';

type OpenFoodFactsProduct = {
  product_name?: string;
  brands?: string;
  image_url?: string;
};

// TS kırmızılıklarını (sürüm farkı) önlemek için:
const AnyCameraView = CameraView as any;

export default function ScannerScreen() {
  const [permission, requestPermission] = useCameraPermissions();

  const [scanned, setScanned] = useState(false);
  const [searching, setSearching] = useState(false);

  const barcodeTypes = useMemo(
    () => ['ean13', 'ean8', 'upc_a', 'upc_e', 'code128', 'code39', 'code93'] as const,
    []
  );

  const fetchProductFromOpenFoodFacts = useCallback(
    async (barcode: string): Promise<OpenFoodFactsProduct | null> => {
      try {
        const response = await fetch(`https://world.openfoodfacts.org/api/v2/product/${barcode}.json`);
        const data = await response.json();

        if (data?.status === 1 && data?.product) {
          return {
            product_name: data.product.product_name || data.product.product_name_de,
            brands: data.product.brands,
            image_url: data.product.image_url,
          };
        }

        return null;
      } catch (error) {
        console.error('Open Food Facts hatası:', error);
        return null;
      }
    },
    []
  );

  const searchProductByBarcode = useCallback(
    async (barcode: string) => {
      setSearching(true);

      try {
        const q = query(collection(db, 'products'), where('barcode', '==', barcode));
        const querySnapshot = await getDocs(q);

        if (!querySnapshot.empty) {
          const docSnap = querySnapshot.docs[0];
          const productId = docSnap.id;

          // Typed routes hatalarını azaltmak için string push:
          router.push(`/product-detail?id=${productId}`);

          setScanned(false);
          return;
        }

        const openFoodProduct = await fetchProductFromOpenFoodFacts(barcode);

        if (openFoodProduct?.product_name) {
          const brandLine = openFoodProduct.brands ? `Marka: ${openFoodProduct.brands}\n` : '';

          Alert.alert(
            '📦 Ürün Bilgisi Bulundu',
            `${openFoodProduct.product_name}\n${brandLine}\nBu ürünün fiyatları henüz veritabanımızda yok. Eklemek ister misiniz?`,
            [
              {
                text: 'Fiyat Ekle',
                onPress: () => {
                  setScanned(false);
                  router.push(
                    `/add-product?barcode=${encodeURIComponent(barcode)}&name=${encodeURIComponent(
                      openFoodProduct.product_name ?? ''
                    )}`
                  );
                },
              },
              { text: 'İptal', style: 'cancel', onPress: () => setScanned(false) },
            ]
          );

          return;
        }

        Alert.alert(
          '❌ Ürün Bulunamadı',
          `Barkod: ${barcode}\n\nBu ürün ne Open Food Facts'te ne de veritabanımızda bulunuyor. Manuel olarak eklemek ister misiniz?`,
          [
            {
              text: 'Manuel Ekle',
              onPress: () => {
                Alert.alert('Bilgi', 'Manuel ekleme özelliği sonraki adımda!');
                setScanned(false);
              },
            },
            { text: 'İptal', style: 'cancel', onPress: () => setScanned(false) },
          ]
        );
      } catch (error: any) {
        Alert.alert('Hata', `Arama hatası: ${error?.message ?? 'Bilinmeyen hata'}`);
      } finally {
        setSearching(false);
      }
    },
    [fetchProductFromOpenFoodFacts]
  );

  const handleBarCodeScanned = useCallback(
    ({ data }: BarcodeScanningResult) => {
      if (scanned || searching) return;
      setScanned(true);
      searchProductByBarcode(data);
    },
    [scanned, searching, searchProductByBarcode]
  );

  if (!permission) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.loadingText}>Kamera izni isteniyor...</Text>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.errorText}>Kamera erişimi gerekiyor</Text>
        <Text style={styles.infoText}>Barkod taramak için kamera iznine ihtiyacımız var</Text>

        <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
          <Text style={styles.permissionButtonText}>Kamera İzni Ver</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Barkod Tarayıcı</Text>
        <Text style={styles.subtitle}>Ürün barkodunu kameranın önüne tutun</Text>
      </View>

      <View style={styles.cameraContainer}>
        <AnyCameraView
          style={StyleSheet.absoluteFillObject}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: barcodeTypes as any }}
          onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
        />

        <View style={styles.scanFrameContainer}>
          <View style={styles.scanFrame}>
            <View style={styles.corner} />
            <View style={[styles.corner, styles.topRight]} />
            <View style={[styles.corner, styles.bottomLeft]} />
            <View style={[styles.corner, styles.bottomRight]} />
          </View>
        </View>

        {searching && (
          <View style={styles.searchingOverlay}>
            <ActivityIndicator size="large" color="#4caf50" />
            <Text style={styles.searchingText}>Ürün aranıyor...</Text>
            <Text style={styles.searchingSubtext}>Firebase ve Open Food Facts'te bakılıyor</Text>
          </View>
        )}
      </View>

      {scanned && !searching && (
        <TouchableOpacity style={styles.scanButton} onPress={() => setScanned(false)}>
          <Text style={styles.scanButtonText}>Tekrar Tara</Text>
        </TouchableOpacity>
      )}

      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>💡 Nasıl Kullanılır?</Text>
        <Text style={styles.infoText}>
          {`• Ürünün barkodunu çerçeve içine getirin\n• Önce Firebase'de aranır\n• Bulunamazsa Open Food Facts'te bakılır\n• Fiyat yoksa ekleyebilirsiniz`}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  loadingText: { fontSize: 16, color: '#666', textAlign: 'center' },

  header: { backgroundColor: '#2E5C8A', padding: 20, paddingTop: 60 },
  title: { fontSize: 24, fontWeight: 'bold', color: '#fff', marginBottom: 5 },
  subtitle: { fontSize: 14, color: '#e0e0e0' },

  cameraContainer: {
    flex: 1,
    margin: 20,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#000',
  },

  scanFrameContainer: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  scanFrame: { width: 250, height: 250, borderWidth: 2, borderColor: '#fff', borderRadius: 20 },

  corner: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderColor: '#4caf50',
    borderWidth: 4,
    top: -2,
    left: -2,
    borderRightWidth: 0,
    borderBottomWidth: 0,
  },
  topRight: { left: undefined, right: -2, borderLeftWidth: 0, borderRightWidth: 4 },
  bottomLeft: { top: undefined, bottom: -2, borderTopWidth: 0, borderBottomWidth: 4 },
  bottomRight: {
    top: undefined,
    bottom: -2,
    left: undefined,
    right: -2,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderRightWidth: 4,
    borderBottomWidth: 4,
  },

  searchingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchingText: { color: '#fff', fontSize: 18, marginTop: 15, fontWeight: 'bold' },
  searchingSubtext: { color: '#ccc', fontSize: 14, marginTop: 8 },

  scanButton: {
    backgroundColor: '#4caf50',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  scanButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },

  permissionButton: {
    backgroundColor: '#2E5C8A',
    paddingHorizontal: 30,
    paddingVertical: 15,
    borderRadius: 12,
    marginTop: 20,
  },
  permissionButtonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },

  infoContainer: { backgroundColor: '#fff', margin: 20, marginTop: 0, padding: 20, borderRadius: 12 },
  infoTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10, color: '#333' },
  infoText: { fontSize: 14, color: '#666', lineHeight: 22 },

  errorText: { fontSize: 18, color: '#d32f2f', fontWeight: 'bold', marginBottom: 10, textAlign: 'center' },
});
