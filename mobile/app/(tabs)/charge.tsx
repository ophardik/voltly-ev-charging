import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import ChargeEnergyVisualizer from '@/components/ChargeEnergyVisualizer';
import ChargeSlider from '@/components/ChargeSlider';
import Card from '@/components/ui/Card';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import { useCar } from '@/context/CarContext';
import { calculateCharging, fetchChargeModes, formatCurrency, formatDuration } from '@/api/client';
import { ChargeMode, getKwhRemaining, getKwhToCharge } from '@/data/evCars';
import { colors, spacing, radius } from '@/constants/theme';

function AnimatedStatCard({
  label,
  value,
  icon,
  index,
  visible,
}: {
  label: string;
  value: string;
  icon: keyof typeof Ionicons.glyphMap;
  index: number;
  visible: boolean;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const slide = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    if (!visible) {
      opacity.setValue(0);
      scale.setValue(0.85);
      slide.setValue(20);
      return;
    }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 400, delay: index * 80, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, friction: 6, tension: 80, delay: index * 80, useNativeDriver: true }),
      Animated.timing(slide, { toValue: 0, duration: 400, delay: index * 80, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [visible, index, opacity, scale, slide]);

  return (
    <Animated.View style={[styles.statCardWrap, { opacity, transform: [{ scale }, { translateY: slide }] }]}>
      <LinearGradient
        colors={['rgba(45,212,191,0.08)', 'rgba(45,212,191,0.02)']}
        style={styles.statCardGrad}
      >
        <View style={styles.statIconWrap}>
          <Ionicons name={icon} size={16} color={colors.teal} />
        </View>
        <Text style={styles.statLabel}>{label}</Text>
        <Text style={styles.statValue}>{value}</Text>
      </LinearGradient>
    </Animated.View>
  );
}

export default function ChargeScreen() {
  const { car, charge, setCurrentSoc, setTargetSoc } = useCar();
  const [modes, setModes] = useState<ChargeMode[]>([]);
  const [mode, setMode] = useState('');
  const [result, setResult] = useState<Awaited<ReturnType<typeof calculateCharging>> | null>(null);
  const [loadingModes, setLoadingModes] = useState(true);
  const [calculating, setCalculating] = useState(false);

  useEffect(() => {
    if (!car) return;
    setLoadingModes(true);
    fetchChargeModes(car.id)
      .then((data) => {
        setModes(data);
        setMode((prev) => (data.find((m) => m.id === prev) ? prev : data[0]?.id ?? ''));
      })
      .catch(() => setModes([]))
      .finally(() => setLoadingModes(false));
  }, [car]);

  const selectedMode = modes.find((m) => m.id === mode);

  useEffect(() => {
    if (!car || !selectedMode || charge.targetSoc <= charge.currentSoc) {
      setResult(null);
      setCalculating(false);
      return;
    }
    setCalculating(true);
    const t = setTimeout(async () => {
      try {
        setResult(await calculateCharging({
          currentSoc: charge.currentSoc,
          targetSoc: charge.targetSoc,
          batteryCapacityKwh: car.usableKwh,
          chargerPowerKw: Math.min(selectedMode.kw, car.maxDcKw),
          carMaxChargeKw: car.maxDcKw,
          isFastCharge: selectedMode.isFastCharge,
        }));
      } catch {
        setResult(null);
      } finally {
        setCalculating(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [car, charge, selectedMode]);

  if (!car) return null;

  const isCharging = charge.targetSoc > charge.currentSoc;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient colors={['rgba(45,212,191,0.12)', 'transparent']} style={styles.hero}>
        <Text style={styles.header}>Charge Estimate</Text>
        <Text style={styles.sub}>{car.brand} {car.model} · {car.usableKwh} kWh battery</Text>
      </LinearGradient>

      <DisclaimerBanner />

      <ChargeEnergyVisualizer
        currentSoc={charge.currentSoc}
        targetSoc={charge.targetSoc}
        isCharging={isCharging}
        height={300}
      />

      {calculating ? (
        <View style={styles.calcRow}>
          <Ionicons name="flash" size={14} color={colors.gold} />
          <Text style={styles.calcText}>Calculating energy flow...</Text>
        </View>
      ) : null}

      <Card>
        <ChargeSlider label="Current charge" hint={`${getKwhRemaining(car, charge.currentSoc)} kWh`} value={charge.currentSoc} onChange={setCurrentSoc} />
        <ChargeSlider label="Target charge" hint={`${getKwhToCharge(car, charge.currentSoc, charge.targetSoc)} kWh needed`} value={charge.targetSoc} onChange={setTargetSoc} accent="gold" />
      </Card>

      {loadingModes ? (
        <View style={styles.modeLoading}>
          <Ionicons name="sync" size={18} color={colors.teal} />
          <Text style={styles.modeLoadingText}>Loading charge modes...</Text>
        </View>
      ) : (
        <View style={styles.modeRow}>
          {modes.map((m) => (
            <TouchableOpacity key={m.id} onPress={() => setMode(m.id)} style={[styles.modeChip, mode === m.id && styles.modeActive]}>
              <Ionicons name={m.isFastCharge ? 'flash' : 'home-outline'} size={14} color={mode === m.id ? colors.teal : colors.textDim} />
              <Text style={[styles.modeChipText, mode === m.id && styles.modeActiveText]}>{m.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {result && (
        <View style={styles.stats}>
          {[
            { label: 'Charge time', value: formatDuration(result.estimatedTimeMinutes), icon: 'time-outline' as const },
            { label: 'Energy', value: `${result.energyNeededKwh} kWh`, icon: 'battery-charging-outline' as const },
            { label: 'Est. cost', value: formatCurrency(result.estimatedCost), icon: 'wallet-outline' as const },
            { label: 'Effective power', value: `${result.effectiveChargeKw} kW`, icon: 'flash-outline' as const },
          ].map((s, i) => (
            <AnimatedStatCard key={s.label} {...s} index={i} visible={!!result && !calculating} />
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingTop: 56, paddingBottom: 40 },
  hero: { borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.sm },
  header: { fontSize: 26, fontWeight: '800', color: colors.text },
  sub: { color: colors.textMuted, marginTop: 4, fontSize: 13 },
  calcRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginBottom: spacing.sm,
  },
  calcText: { color: colors.gold, fontSize: 12, fontWeight: '600' },
  modeLoading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginVertical: spacing.md },
  modeLoadingText: { color: colors.textMuted, fontSize: 13 },
  modeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: spacing.md },
  modeChip: {
    flexGrow: 1,
    minWidth: '30%',
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.bgElevated,
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeActive: { backgroundColor: 'rgba(45,212,191,0.12)', borderColor: 'rgba(45,212,191,0.35)' },
  modeChipText: { color: colors.textMuted, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  modeActiveText: { color: colors.teal, fontWeight: '700' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statCardWrap: { width: '48%', flexGrow: 1 },
  statCardGrad: {
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.15)',
  },
  statIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(45,212,191,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statLabel: { color: colors.textMuted, fontSize: 11, fontWeight: '600' },
  statValue: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 2 },
});
