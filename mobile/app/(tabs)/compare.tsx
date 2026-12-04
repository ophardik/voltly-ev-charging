import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import ChargeSlider from '@/components/ChargeSlider';
import RadiusControl from '@/components/RadiusControl';
import Card from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import OperatorActions from '@/components/OperatorActions';
import { useCar } from '@/context/CarContext';
import { compareCosts, formatCurrency, formatDuration, fetchDefaultLocation } from '@/api/client';
import { colors, spacing, radius } from '@/constants/theme';

export default function CompareScreen() {
  const { car, charge, setCurrentSoc, setTargetSoc } = useCar();
  const [results, setResults] = useState<Awaited<ReturnType<typeof compareCosts>>>([]);
  const [radius, setRadius] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [locationLabel, setLocationLabel] = useState('Set location');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);

  const resolveLocation = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        const c = { lat: loc.coords.latitude, lng: loc.coords.longitude };
        setCoords(c);
        setLocationLabel('Near you');
        return c;
      }
    } catch { /* fallback */ }
    const def = await fetchDefaultLocation();
    const c = { lat: def.lat, lng: def.lng };
    setCoords(c);
    setLocationLabel(def.name);
    return c;
  }, []);

  const runCompare = useCallback(async () => {
    if (!car) return;
    if (charge.targetSoc <= charge.currentSoc) {
      setError('Set target charge higher than current charge to compare costs.');
      setResults([]);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const loc = coords ?? (await resolveLocation());
      const data = await compareCosts({
        lat: loc.lat,
        lng: loc.lng,
        radius,
        currentSoc: charge.currentSoc,
        targetSoc: charge.targetSoc,
        batteryCapacityKwh: car.usableKwh,
        carMaxChargeKw: car.maxDcKw,
        carMaxAcKw: car.maxAcKw,
        carConnector: car.connector,
        compatibleOnly: true,
      });
      setResults(data);
      if (data.length === 0) {
        setError(`No chargers found within ${radius} km. Try increasing the radius.`);
      }
    } catch (e) {
      setResults([]);
      setError(e instanceof Error ? e.message : 'Compare failed — is the backend running?');
    } finally {
      setLoading(false);
    }
  }, [car, charge, coords, radius, resolveLocation]);

  useFocusEffect(
    useCallback(() => {
      resolveLocation();
    }, [resolveLocation])
  );

  if (!car) return null;

  const needsCharge = charge.targetSoc > charge.currentSoc;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient colors={['rgba(45,212,191,0.1)', 'transparent']} style={styles.hero}>
        <Text style={styles.header}>Compare Est. Prices</Text>
        <Text style={styles.sub}>
          Lowest estimated cost for your {car?.model ?? 'EV'} · {locationLabel}
        </Text>
      </LinearGradient>

      <DisclaimerBanner text="Estimated prices only — confirm in operator app before charging." />

      <Card style={{ marginTop: spacing.sm }}>
        <Text style={styles.hint}>
          1. Set your current and target charge{'\n'}
          2. Choose search radius{'\n'}
          3. Tap Compare now
        </Text>
        <ChargeSlider label="Current charge" value={charge.currentSoc} onChange={setCurrentSoc} />
        <ChargeSlider label="Target charge" value={charge.targetSoc} onChange={setTargetSoc} accent="gold" />
        <RadiusControl value={radius} onChange={setRadius} min={5} max={50} />
        <Button title="Compare now" onPress={runCompare} loading={loading} />
      </Card>

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : null}

      {loading && <ActivityIndicator color={colors.teal} style={{ marginTop: spacing.md }} />}

      {!loading && needsCharge && results.length > 0 && (
        <Text style={styles.resultCount}>{results.length} compatible stations (est. price)</Text>
      )}

      {results.map((item, i) => (
        <Card key={item.chargerId} style={[styles.item, i === 0 && styles.best]}>
          {i === 0 && <Text style={styles.badge}>Lowest est. price</Text>}
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.chargerName}</Text>
              <Text style={styles.op}>{item.operator}</Text>
            </View>
            <Text style={[styles.price, i === 0 && { color: colors.gold }]}>{formatCurrency(item.estimatedCost)}</Text>
          </View>
          <Text style={styles.meta}>
            {formatDuration(item.chargingTimeMinutes)} · {item.effectiveChargeKw} kW
            {item.distanceKm != null ? ` · ${item.distanceKm.toFixed(1)} km` : ''}
          </Text>
          {item.operatorGuide ? (
            <OperatorActions guide={item.operatorGuide} compact />
          ) : null}
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingTop: 56, paddingBottom: 32 },
  hero: { borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md },
  header: { fontSize: 24, fontWeight: '800', color: colors.text },
  sub: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  hint: { color: colors.textMuted, fontSize: 12, lineHeight: 18, marginBottom: spacing.md },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.sm },
  error: { color: colors.danger, flex: 1, fontSize: 13 },
  resultCount: { color: colors.textMuted, fontSize: 12, marginTop: spacing.md, marginBottom: 4 },
  item: { marginTop: spacing.sm },
  best: { borderColor: colors.gold },
  badge: { color: colors.gold, fontSize: 11, fontWeight: '700', marginBottom: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  name: { color: colors.text, fontWeight: '600' },
  op: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  price: { color: colors.teal, fontSize: 20, fontWeight: '800' },
  meta: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
});
