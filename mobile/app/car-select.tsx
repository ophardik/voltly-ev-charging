import { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Battery3D from '@/components/Battery3D';
import Button from '@/components/ui/Button';
import { EvCar } from '@/data/evCars';
import { useCar } from '@/context/CarContext';
import { colors, spacing, radius } from '@/constants/theme';

export default function CarSelectScreen() {
  const { selectCar, cars, brands, ready } = useCar();
  const [brand, setBrand] = useState<string | null>(null);
  const [preview, setPreview] = useState<EvCar | null>(null);

  const filtered = cars.filter((c) => !brand || c.brand === brand);

  const handleSelect = (car: EvCar) => {
    selectCar(car);
    router.replace('/(tabs)');
  };

  if (!ready) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.teal} size="large" />
        <Text style={styles.loadingText}>Loading EV models...</Text>
      </View>
    );
  }

  return (
    <LinearGradient colors={['#0a0f1a', '#111827']} style={styles.container}>
      <Text style={styles.title}>Select your EV</Text>
      <Text style={styles.sub}>Indian models · accurate charge estimates</Text>

      <Battery3D currentSoc={45} targetSoc={80} height={160} showLabel={false} />

      <View style={styles.brands}>
        <TouchableOpacity onPress={() => setBrand(null)} style={[styles.chip, !brand && styles.chipActive]}>
          <Text style={styles.chipText}>All</Text>
        </TouchableOpacity>
        {brands.map((b) => (
          <TouchableOpacity key={b} onPress={() => setBrand(b)} style={[styles.chip, brand === b && styles.chipActive]}>
            <Text style={styles.chipText}>{b}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: preview ? 120 : 32 }}
        ListEmptyComponent={<Text style={styles.empty}>Could not load cars. Check backend connection.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.carItem, preview?.id === item.id && styles.carActive]}
            onPress={() => setPreview(item)}
          >
            <View style={styles.carBadge}><Text style={styles.carBadgeText}>{item.brand.slice(0, 2)}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.carName}>{item.model}</Text>
              <Text style={styles.carMeta}>{item.usableKwh} kWh · {item.rangeKm} km</Text>
            </View>
          </TouchableOpacity>
        )}
      />

      {preview && (
        <View style={styles.footer}>
          <Button title={`Select ${preview.model}`} onPress={() => handleSelect(preview)} />
        </View>
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.bg, gap: 12 },
  loadingText: { color: colors.textMuted },
  container: { flex: 1, paddingTop: 56, paddingHorizontal: spacing.md },
  title: { fontSize: 26, fontWeight: '800', color: colors.text },
  sub: { color: colors.textMuted, marginBottom: spacing.sm },
  brands: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: spacing.md },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full, backgroundColor: colors.bgElevated },
  chipActive: { backgroundColor: 'rgba(45,212,191,0.25)' },
  chipText: { color: colors.text, fontSize: 12, fontWeight: '600' },
  carItem: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.bgCard, marginBottom: 8, borderWidth: 1, borderColor: colors.border },
  carActive: { borderColor: colors.teal },
  carBadge: { width: 40, height: 40, borderRadius: 10, backgroundColor: colors.bgElevated, alignItems: 'center', justifyContent: 'center' },
  carBadgeText: { color: colors.teal, fontWeight: '800', fontSize: 12 },
  carName: { color: colors.text, fontWeight: '600' },
  carMeta: { color: colors.textMuted, fontSize: 12 },
  footer: { position: 'absolute', bottom: 32, left: spacing.md, right: spacing.md },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg },
});
