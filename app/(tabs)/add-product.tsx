import { router, useLocalSearchParams } from 'expo-router';
import { addDoc, collection, doc, getDocs, query, updateDoc, where } from 'firebase/firestore';
import React, { useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';
import { db } from '../../firebaseConfig';

export default function AddProductScreen() {
  const params = useLocalSearchParams();
  const barcode = params.barcode as string;
  const suggestedName = params.name as string || '';

  const [productName, setProductName] = useState(suggestedName);
  const [selectedStore, setSelectedStore] = useState<'REWE' | 'Aldi' | 'Lidl' | 'Herkules' | null>(null);
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    // Validasyon
    if (!productName.trim()) {
      Alert.alert('Hata', 'Ürün adı gerekli');
      return;
    }

    if (!selectedStore) {
      Alert.alert('Hata', 'Hangi markette olduğunuzu seçin');
      return;
    }

    if (!price) {
      Alert.alert('Hata', 'Fiyat girilmeli');
      return;
    }

    setSaving(true);
    try {
      // Önce bu barkod zaten var mı kontrol et
      const q = query(collection(db, 'products'), where('barcode', '==', barcode));
      const querySnapshot = await getDocs(q);

      if (!querySnapshot.empty) {
        // Ürün var, sadece fiyatı güncelle
        const productDoc = querySnapshot.docs[0];
        const existingData = productDoc.data();
        
        const updateData: any = {
          updatedAt: new Date()
        };

        // Sadece seçili marketin fiyatını güncelle
        if (selectedStore === 'REWE') updateData.priceRewe = parseFloat(price);
        if (selectedStore === 'Aldi') updateData.priceAldi = parseFloat(price);
        if (selectedStore === 'Lidl') updateData.priceLidl = parseFloat(price);
        if (selectedStore === 'Herkules') updateData.priceHerkules = parseFloat(price);

        await updateDoc(doc(db, 'products', productDoc.id), updateData);

        Alert.alert(
          '✅ Güncellendi!', 
          `${selectedStore} fiyatı güncellendi. Teşekkürler!`,
          [{ text: 'Tamam', onPress: () => router.back() }]
        );
      } else {
        // Yeni ürün ekle
        const newProduct: any = {
          name: productName.trim(),
          barcode: barcode,
          priceRewe: 0,
          priceAldi: 0,
          priceLidl: 0,
          priceHerkules: 0,
          createdAt: new Date(),
          addedBy: 'user'
        };

        // Sadece seçili marketin fiyatını set et
        if (selectedStore === 'REWE') newProduct.priceRewe = parseFloat(price);
        if (selectedStore === 'Aldi') newProduct.priceAldi = parseFloat(price);
        if (selectedStore === 'Lidl') newProduct.priceLidl = parseFloat(price);
        if (selectedStore === 'Herkules') newProduct.priceHerkules = parseFloat(price);

        await addDoc(collection(db, 'products'), newProduct);

        Alert.alert(
          '✅ Başarılı!', 
          'Ürün eklendi. Diğer kullanıcılar da farklı marketlerden fiyat ekleyebilir!',
          [{ text: 'Tamam', onPress: () => router.back() }]
        );
      }
    } catch (error: any) {
      Alert.alert('Hata', `Kayıt hatası: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>Fiyat Ekle</Text>
          <Text style={styles.subtitle}>Barkod: {barcode}</Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Ürün Adı *</Text>
          <TextInput
            style={styles.input}
            placeholder="Örn: Nutella 450g"
            value={productName}
            onChangeText={setProductName}
          />

          <Text style={styles.label}>Hangi Markette Alışveriş Yapıyorsunuz? *</Text>
          <View style={styles.storeSelector}>
            <TouchableOpacity
              style={[
                styles.storeButton,
                selectedStore === 'REWE' && styles.storeButtonSelected
              ]}
              onPress={() => setSelectedStore('REWE')}
            >
              <Text style={[
                styles.storeButtonText,
                selectedStore === 'REWE' && styles.storeButtonTextSelected
              ]}>
                REWE
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.storeButton,
                selectedStore === 'Aldi' && styles.storeButtonSelected
              ]}
              onPress={() => setSelectedStore('Aldi')}
            >
              <Text style={[
                styles.storeButtonText,
                selectedStore === 'Aldi' && styles.storeButtonTextSelected
              ]}>
                Aldi
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.storeButton,
                selectedStore === 'Lidl' && styles.storeButtonSelected
              ]}
              onPress={() => setSelectedStore('Lidl')}
            >
              <Text style={[
                styles.storeButtonText,
                selectedStore === 'Lidl' && styles.storeButtonTextSelected
              ]}>
                Lidl
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.storeButton,
                selectedStore === 'Herkules' && styles.storeButtonSelected
              ]}
              onPress={() => setSelectedStore('Herkules')}
            >
              <Text style={[
                styles.storeButtonText,
                selectedStore === 'Herkules' && styles.storeButtonTextSelected
              ]}>
                Herkules
              </Text>
            </TouchableOpacity>
          </View>

          {selectedStore && (
            <>
              <Text style={styles.label}>Fiyat ({selectedStore}) *</Text>
              <View style={styles.priceInputWrapper}>
                <Text style={styles.euroSymbol}>€</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="2.99"
                  keyboardType="decimal-pad"
                  value={price}
                  onChangeText={setPrice}
                />
              </View>
            </>
          )}

          <View style={styles.infoBox}>
            <Text style={styles.infoText}>
              💡 Sadece bulunduğunuz marketteki fiyatı girin. Diğer marketlerin fiyatlarını başka kullanıcılar ekleyecek!
            </Text>
          </View>

          <TouchableOpacity 
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={saving}
          >
            <Text style={styles.saveButtonText}>
              {saving ? 'Kaydediliyor...' : '💾 Kaydet'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.cancelButton}
            onPress={() => router.back()}
          >
            <Text style={styles.cancelButtonText}>İptal</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    backgroundColor: '#2E5C8A',
    padding: 20,
    paddingTop: 60,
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
  form: {
    padding: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 10,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#ddd',
    marginBottom: 10,
  },
  storeSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  storeButton: {
    flex: 1,
    padding: 15,
    marginHorizontal: 5,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#ddd',
    backgroundColor: '#fff',
    alignItems: 'center',
  },
  storeButtonSelected: {
    borderColor: '#4caf50',
    backgroundColor: '#e8f5e9',
  },
  storeButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#666',
  },
  storeButtonTextSelected: {
    color: '#4caf50',
  },
  priceInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
    paddingLeft: 15,
    marginBottom: 20,
  },
  euroSymbol: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#666',
    marginRight: 8,
  },
  priceInput: {
    flex: 1,
    padding: 15,
    fontSize: 18,
  },
  infoBox: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#ffc107',
  },
  infoText: {
    fontSize: 14,
    color: '#856404',
    lineHeight: 20,
  },
  saveButton: {
    backgroundColor: '#4caf50',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
  },
  saveButtonDisabled: {
    backgroundColor: '#a5d6a7',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  cancelButton: {
    backgroundColor: '#fff',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ddd',
  },
  cancelButtonText: {
    color: '#666',
    fontSize: 16,
    fontWeight: 'bold',
  },
});