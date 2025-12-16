import { Tabs } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import { HapticTab } from '@/components/haptic-tab';
import { IconSymbol } from '@/components/ui/icon-symbol';
import { useColorScheme } from '@/hooks/use-color-scheme';

function ScanTabButton(props: any) {
  const { onPress, accessibilityState } = props;
  const focused = !!accessibilityState?.selected;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.9}
      style={[styles.scanTabButton, props.style]}
    >
      <View style={[styles.scanCircle, focused && styles.scanCircleFocused]}>
        <Ionicons name={focused ? 'camera' : 'camera-outline'} size={28} color="#fff" />
      </View>

      <Text style={[styles.scanLabel, { color: focused ? '#4caf50' : '#999' }]}>Tara</Text>
    </TouchableOpacity>
  );
}

export default function TabLayout() {
  const colorScheme = useColorScheme();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#4caf50',
        tabBarInactiveTintColor: '#999',
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarShowLabel: true,
        tabBarStyle: {
          position: 'absolute',
          bottom: 20,
          left: 20,
          right: 20,
          height: 70,
          backgroundColor: '#ffffff',
          borderRadius: 25,
          borderTopWidth: 0,
          borderWidth: 1,
          borderColor: '#e0e0e0',
          elevation: 20,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 5 },
          shadowOpacity: 0.15,
          shadowRadius: 10,
          paddingBottom: 10,
          paddingTop: 10,

          // Orta buton yukarı taşınca kesilmesin
          overflow: 'visible',
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarIconStyle: {
          marginTop: 2,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Ana Sayfa',
          tabBarIcon: ({ color, focused }) => (
            <IconSymbol size={focused ? 30 : 26} name="house.fill" color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="scanner"
        options={{
          title: 'Tara',
          // Bu tab özel buton kullandığı için icon/label'ı buton içinde çiziyoruz
          tabBarIcon: () => null,
          tabBarButton: (props) => <ScanTabButton {...props} />,
        }}
      />

      <Tabs.Screen
        name="explore"
        options={{
          title: 'Keşfet',
          tabBarIcon: ({ color, focused }) => (
            <IconSymbol size={focused ? 30 : 26} name="paperplane.fill" color={color} />
          ),
        }}
      />

      <Tabs.Screen
        name="add-product"
        options={{
          href: null, // Tab bar'da gösterme
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  scanTabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Kamera butonunu biraz öne çıkarıp görünürlüğü artırıyoruz
  scanCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#4caf50',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -18,

    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 10,
  },
  scanCircleFocused: {
    backgroundColor: '#43a047',
  },

  scanLabel: {
    marginTop: 6,
    fontSize: 12,
    fontWeight: '700',
  },
});
