import { TouchableOpacity, Text, View, StyleSheet, Platform } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import type { NearbyPlace } from '@/api/client';

const POI_CONFIG: Record<
  NearbyPlace['type'],
  { icon: keyof typeof Ionicons.glyphMap; label: string; colors: [string, string] }
> = {
  dhaba: { icon: 'flame-outline', label: 'Dhaba', colors: ['#f97316', '#ea580c'] },
  restaurant: { icon: 'restaurant-outline', label: 'Restaurant', colors: ['#ef4444', '#dc2626'] },
  cafe: { icon: 'cafe-outline', label: 'Café', colors: ['#a855f7', '#7c3aed'] },
  mall: { icon: 'storefront-outline', label: 'Mall', colors: ['#3b82f6', '#2563eb'] },
  food: { icon: 'fast-food-outline', label: 'Food', colors: ['#14b8a6', '#0d9488'] },
};

interface PoiCard3DProps {
  place: NearbyPlace;
  index: number;
  onPress: () => void;
}

export default function PoiCard3D({ place, index, onPress }: PoiCard3DProps) {
  const cfg = POI_CONFIG[place.type] ?? POI_CONFIG.food;

  return (
    <TouchableOpacity activeOpacity={0.85} onPress={onPress} style={[styles.wrap, { marginLeft: index > 0 ? 10 : 0 }]}>
      <View style={styles.shadowLayer} />
      <LinearGradient colors={cfg.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
        <View style={styles.iconOrb}>
          <Ionicons name={cfg.icon} size={20} color="#fff" />
        </View>
        <Text style={styles.name} numberOfLines={2}>{place.name}</Text>
        <Text style={styles.meta}>{cfg.label} · {place.distanceM}m</Text>
        <View style={styles.footer}>
          <Ionicons name="navigate-outline" size={12} color="rgba(255,255,255,0.9)" />
          <Text style={styles.footerText}>Open in Maps</Text>
        </View>
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: 148,
    marginBottom: 4,
  },
  shadowLayer: {
    position: 'absolute',
    left: 4,
    right: -4,
    bottom: -4,
    top: 4,
    borderRadius: 16,
    backgroundColor: 'rgba(0,0,0,0.35)',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.4, shadowRadius: 12 },
      android: { elevation: 10 },
    }),
  },
  card: {
    borderRadius: 16,
    padding: 12,
    minHeight: 130,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  iconOrb: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  name: { color: '#fff', fontWeight: '800', fontSize: 13, lineHeight: 17, marginBottom: 4 },
  meta: { color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600' },
  footer: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 'auto', paddingTop: 10 },
  footerText: { color: 'rgba(255,255,255,0.9)', fontSize: 10, fontWeight: '700' },
});
