import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';

import { db } from '../firebaseConfig';
import { doc, getDoc } from 'firebase/firestore';

type Product = {
  name?: string;
  barcode?: string;
  priceRewe?: number | string | null;
  priceAldi?: number | string | null;
  priceLidl?: number | string | null;
  priceHerkules?: number | string | null;
};

type PriceRow = {
  key: 'REWE' | 'Aldi' | 'Lidl' | 'Herkules';
  value: number | null; // null => fiyat yok
};

function toNumberOrNull(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  if (typeof v === 'string') {
    const n = Number(v.replace(',', '.'));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function formatEuro(v: number | null) {
  if (v === null) return '-';
  return `€${v.toFixed(2)}`;
}

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);

  const safeId = useMemo(() => (typeof id === 'string' ? id : ''), [id]);

  useEffect(() => {
    let alive = true;

    const run = async () => {
      try {
        if (!safeId) {
          if (alive) setProduct(null);
          return;
        }

        const ref = doc(db, 'products', safeId);
        const snap = await getDoc(ref);

        if (!alive) return;

        if (snap.exists()) setProduct(snap.data() as Product);
        else setProduct(null);
      } finally {
        if (alive) setLoading(false);
      }
    };

    run();
    return () => {
      alive = false;
    };
  }, [safeId]);

  const rows: PriceRow[] = useMemo(() => {
    if (!product) return [];
    return [
      { key: 'REWE', value: toNumberOrNull(product.priceRewe) },
      { key: 'Aldi', value: toNumberOrNull(product.priceAldi) },
      { key: 'Lidl', value: toNumberOrNull(product.priceLidl) },
      { key: 'Herkules', value: toNumberOrNull(product.priceHerkules) },
    ];
  }, [product]);

  const minPrice = useMemo(() => {
    const values = rows.map((r) => r.value).filter((v): v is number => v !== null && Number.isFinite(v));
    return values.length ? Math.min(...values) : null;
  }, [rows]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#2E5C8A" />
        <Text style={styles.muted}>Ürün yükleniyor...</Text>
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Ürün bulunamadı</Text>
        <Text style={styles.muted}>Bu ürün Firestore’da artık yok veya id hatalı.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.pageTitle}>Ürün Detay</Text>

      <View style={styles.card}>
        <Text style={styles.name}>{product.name ?? '-'}</Text>
        <Text style={styles.barcode}>Barkod: {product.barcode ?? '-'}</Text>

        {rows.map((row) => {
          const isCheapest = minPrice !== null && row.value !== null && row.value === minPrice;

          return (
            <View key={row.key} style={[styles.row, isCheapest && styles.rowCheapest]}>
              <View style={styles.left}>
                <Text style={styles.label}>{row.key}</Text>

                {isCheapest && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>En Ucuz</Text>
                  </View>
                )}
              </View>

              <Text style={[styles.value, isCheapest && styles.valueCheapest]}>
                {formatEuro(row.value)}
              </Text>
            </View>
          );
        })}

        {minPrice !== null && <Text style={styles.hint}>En ucuz fiyat(lar) yeşil gösterilir.</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 20, paddingTop: 60 },
  center: { flex: 1, backgroundColor: '#f5f5f5', justifyContent: 'center', alignItems: 'center', padding: 20 },

  pageTitle: { fontSize: 22, fontWeight: 'bold', color: '#2E5C8A', marginBottom: 16 },
  title: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  muted: { color: '#666', marginTop: 10, textAlign: 'center' },

  card: { backgroundColor: '#fff', borderRadius: 14, padding: 18 },
  name: { fontSize: 20, fontWeight: 'bold', color: '#111', marginBottom: 6 },
  barcode: { color: '#666', marginBottom: 14 },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderTopWidth: 1,
    borderTopColor: '#eee',
    borderRadius: 10,
  },

  // En ucuz satır arka planı
  rowCheapest: {
    backgroundColor: '#e8f5e9',
    borderTopColor: 'transparent',
  },

  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },

  label: { color: '#333', fontWeight: '600' },

  value: { color: '#111', fontWeight: '700' },
  valueCheapest: { color: '#2e7d32' },

  // Rozet
  badge: {
    backgroundColor: '#2e7d32',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '800',
  },

  hint: { marginTop: 12, color: '#666', fontSize: 12 },
});
