import { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Linking,
  TouchableOpacity,
  Animated,
  Easing,
  Share,
} from 'react-native';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import ChargeSlider from '@/components/ChargeSlider';
import PoiCard3D from '@/components/PoiCard3D';
import TripPlanLoader from '@/components/TripPlanLoader';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import { useCar } from '@/context/CarContext';
import {
  geocodeLocation,
  planTrip,
  formatCurrency,
  formatDuration,
  fetchCities,
  fetchDefaultLocation,
  fetchPlaybooks,
  buildTripShareMessage,
  CityInfo,
  TripTimelineStep,
  CorridorPlaybook,
} from '@/api/client';
import { colors, spacing, radius } from '@/constants/theme';

function AnimatedTimelineStep({
  step,
  isLast,
  isRevealed,
  isReached,
}: {
  step: TripTimelineStep;
  isLast: boolean;
  isRevealed: boolean;
  isReached: boolean;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;
  const checkScale = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isRevealed) return;
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 450, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: 0, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start(() => {
      if (step.type === 'charge' || step.type === 'arrive') {
        Animated.sequence([
          Animated.spring(checkScale, { toValue: 1.2, friction: 4, useNativeDriver: true }),
          Animated.spring(checkScale, { toValue: 1, friction: 5, useNativeDriver: true }),
        ]).start();
        Animated.loop(
          Animated.sequence([
            Animated.timing(glow, { toValue: 1, duration: 700, useNativeDriver: true }),
            Animated.timing(glow, { toValue: 0, duration: 700, useNativeDriver: true }),
          ]),
          { iterations: 2 }
        ).start();
      }
    });
  }, [isRevealed, opacity, translateY, checkScale, glow, step.type]);

  const iconMap: Record<TripTimelineStep['type'], { icon: keyof typeof Ionicons.glyphMap; color: string }> = {
    start: { icon: 'navigate-circle', color: colors.teal },
    drive: { icon: 'car-sport-outline', color: '#60a5fa' },
    charge: { icon: 'flash', color: '#fbbf24' },
    arrive: { icon: 'flag', color: '#34d399' },
  };

  const { icon, color } = iconMap[step.type];

  const openMaps = (lat?: number, lng?: number, searchEv?: boolean) => {
    if (!lat || !lng) return;
    if (searchEv) {
      Linking.openURL(`https://www.google.com/maps/search/EV+charging/@${lat},${lng},14z`);
      return;
    }
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
  };

  if (!isRevealed) return null;

  const glowOpacity = glow.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] });

  return (
    <Animated.View style={[styles.timelineRow, { opacity, transform: [{ translateY }] }]}>
      <View style={styles.timelineRail}>
        <Animated.View
          style={[
            styles.timelineDot,
            { backgroundColor: `${color}22`, borderColor: color },
            isReached && step.type === 'charge' ? { shadowColor: color, shadowOpacity: 0.6, shadowRadius: 8 } : null,
          ]}
        >
          {isReached && (step.type === 'charge' || step.type === 'arrive' || step.type === 'start') ? (
            <Animated.View style={{ transform: [{ scale: checkScale }] }}>
              <Ionicons name="checkmark-circle" size={18} color={color} />
            </Animated.View>
          ) : (
            <Ionicons name={icon} size={16} color={color} />
          )}
        </Animated.View>
        {!isLast && <View style={[styles.timelineLine, isReached && styles.timelineLineActive]} />}
      </View>

      <View style={[styles.timelineCard, step.type === 'charge' && styles.chargeCard]}>
        {isReached && step.type === 'charge' ? (
          <Animated.View style={[styles.reachedBanner, { opacity: glowOpacity }]}>
            <Ionicons name="location" size={12} color="#34d399" />
            <Text style={styles.reachedText}>
              Reached · Km {step.kmMarker} · {step.locationName}
            </Text>
          </Animated.View>
        ) : null}

        {step.type === 'start' && isReached ? (
          <View style={styles.reachedBanner}>
            <Ionicons name="play-circle" size={12} color={colors.teal} />
            <Text style={[styles.reachedText, { color: colors.teal }]}>Journey started</Text>
          </View>
        ) : null}

        {step.type === 'arrive' && isReached ? (
          <View style={[styles.reachedBanner, { backgroundColor: 'rgba(52,211,153,0.15)' }]}>
            <Ionicons name="flag" size={12} color="#34d399" />
            <Text style={[styles.reachedText, { color: '#34d399' }]}>Destination reached!</Text>
          </View>
        ) : null}

        <Text style={styles.stepTitle}>{step.title}</Text>
        {step.subtitle ? <Text style={styles.stepSubtitle}>{step.subtitle}</Text> : null}

        {step.kmMarker && step.type === 'charge' ? (
          <View style={styles.kmPin}>
            <Ionicons name="pin" size={12} color={colors.teal} />
            <Text style={styles.kmPinText}>Stop location: Km {step.kmMarker} on route</Text>
          </View>
        ) : null}

        {step.type === 'start' && step.socFrom !== undefined ? (
          <Text style={styles.stepDetail}>Starting battery: {step.socFrom}%</Text>
        ) : null}

        {step.type === 'drive' ? (
          <Text style={styles.stepDetail}>
            {step.distanceKm} km · ~{formatDuration(step.durationMinutes ?? 0)}
            {step.locationName ? ` · toward ${step.locationName.split(',')[0]}` : ''}
          </Text>
        ) : null}

        {step.type === 'charge' ? (
          <>
            {step.isEstimated ? (
              <View style={styles.estimatedBadge}>
                <Ionicons name="locate-outline" size={12} color="#fbbf24" />
                <Text style={styles.estimatedText}>Charge here · open Maps to find nearest EV station</Text>
              </View>
            ) : null}
            <View style={styles.chargeDock}>
              <Ionicons name="hardware-chip-outline" size={14} color={colors.teal} />
              <Text style={styles.dockText}>{step.details}</Text>
            </View>
            <View style={styles.socRow}>
              <View style={styles.socBadge}>
                <Text style={styles.socLabel}>Arrive</Text>
                <Text style={styles.socValue}>{step.socFrom}%</Text>
              </View>
              <Ionicons name="arrow-forward" size={14} color={colors.textDim} />
              <View style={styles.socBadge}>
                <Text style={styles.socLabel}>Charge to</Text>
                <Text style={[styles.socValue, { color: colors.teal }]}>{step.socTo}%</Text>
              </View>
              <View style={styles.timeBadge}>
                <Ionicons name="time-outline" size={12} color={colors.textMuted} />
                <Text style={styles.timeText}>{formatDuration(step.durationMinutes ?? 0)}</Text>
              </View>
            </View>
            {step.cost !== undefined ? (
              <Text style={styles.chargeCost}>Est. cost: {formatCurrency(step.cost)}</Text>
            ) : null}

            {step.breakSuggestion ? <Text style={styles.breakHint}>{step.breakSuggestion}</Text> : null}

            {step.nearbyPlaces && step.nearbyPlaces.length > 0 ? (
              <View style={styles.poiBlock}>
                <Text style={styles.poiTitle}>Eat & rest while charging</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.poiScroll}>
                  {step.nearbyPlaces.map((place, idx) => (
                    <PoiCard3D
                      key={`${place.name}-${place.lat}`}
                      place={place}
                      index={idx}
                      onPress={() => openMaps(place.lat, place.lng)}
                    />
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <View style={styles.leaveRow}>
              <Ionicons name="exit-outline" size={14} color={colors.textMuted} />
              <Text style={styles.leaveText}>Leave at {step.socTo}% → continue to next leg</Text>
            </View>

            {step.lat && step.lng ? (
              <TouchableOpacity style={styles.mapsBtn} onPress={() => openMaps(step.lat, step.lng, step.isEstimated)}>
                <Ionicons name="map-outline" size={14} color={colors.teal} />
                <Text style={styles.mapsBtnText}>
                  {step.isEstimated ? 'Find EV charger on Maps' : 'Open charger in Maps'}
                </Text>
              </TouchableOpacity>
            ) : null}
          </>
        ) : null}

        {step.type === 'arrive' && step.socFrom !== undefined ? (
          <Text style={styles.stepDetail}>Battery on arrival: ~{step.socFrom}%</Text>
        ) : null}

        {step.details && step.type !== 'charge' ? (
          <Text style={styles.stepDetail}>{step.details}</Text>
        ) : null}
      </View>
    </Animated.View>
  );
}

export default function TripScreen() {
  const { car, charge, setCurrentSoc } = useCar();
  const [dest, setDest] = useState('');
  const [plan, setPlan] = useState<Awaited<ReturnType<typeof planTrip>> | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [originLabel, setOriginLabel] = useState('Your location');
  const [popularCities, setPopularCities] = useState<CityInfo[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [loadingDest, setLoadingDest] = useState('');
  const [playbooks, setPlaybooks] = useState<CorridorPlaybook[]>([]);
  const [conservativeMode, setConservativeMode] = useState(false);

  useEffect(() => {
    fetchCities().then((res) => setPopularCities(res.popular)).catch(() => {});
    fetchPlaybooks().then(setPlaybooks).catch(() => {});
  }, []);

  useEffect(() => {
    if (!plan?.timeline?.length) {
      setRevealedCount(0);
      return;
    }
    setRevealedCount(0);
    let count = 0;
    const timer = setInterval(() => {
      count += 1;
      setRevealedCount(count);
      if (count >= plan.timeline!.length) clearInterval(timer);
    }, 520);
    return () => clearInterval(timer);
  }, [plan]);

  const handlePlan = async (destination?: string, playbook?: CorridorPlaybook) => {
    const target = playbook ? playbook.destination.name : (destination ?? dest).trim();
    if (!car || !target) return;
    setLoading(true);
    setLoadingDest(playbook?.title ?? target);
    setError('');
    setPlan(null);
    setRevealedCount(0);
    if (destination && !playbook) setDest(destination);

    try {
      let origin = playbook
        ? { lat: playbook.origin.lat, lng: playbook.origin.lng, name: playbook.origin.name }
        : await fetchDefaultLocation();
      let originName = origin.name;
      if (!playbook) {
        try {
          const { status } = await Location.requestForegroundPermissionsAsync();
          if (status === 'granted') {
            const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
            origin = { lat: loc.coords.latitude, lng: loc.coords.longitude, name: 'Your location' };
            originName = 'Your location';
          }
        } catch { /* use default */ }
      }
      setOriginLabel(originName);

      const geo = playbook
        ? { lat: playbook.destination.lat, lng: playbook.destination.lng, displayName: playbook.destination.name }
        : await geocodeLocation(target);
      if (!geo) {
        setError(`Could not find "${target}". Try Delhi, Mumbai, or Jaipur.`);
        return;
      }

      setPlan(await planTrip({
        originLat: origin.lat,
        originLng: origin.lng,
        originName,
        destLat: geo.lat,
        destLng: geo.lng,
        destName: geo.displayName.split(',')[0],
        batteryCapacityKwh: car.usableKwh,
        startSoc: charge.currentSoc,
        carMaxChargeKw: car.maxDcKw,
        efficiencyKwhPer100km: car.efficiencyKwhPer100km,
        conservativeMode,
      }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to plan trip');
    } finally {
      setLoading(false);
    }
  };

  const sharePlan = async () => {
    if (!plan) return;
    await Share.share({ message: buildTripShareMessage(plan) });
  };

  if (!car) return null;

  const timeline = plan?.timeline ?? [];
  const revealComplete = revealedCount >= timeline.length && timeline.length > 0;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <LinearGradient colors={['rgba(45,212,191,0.15)', 'transparent']} style={styles.hero}>
        <Text style={styles.header}>Trip Planner</Text>
        <Text style={styles.sub}>Plan highway trips · risk score · corridor playbooks</Text>
      </LinearGradient>

      <DisclaimerBanner />

      <Card style={{ marginTop: spacing.sm }}>
        <Text style={styles.label}>Destination in India</Text>
        <View style={styles.inputRow}>
          <Ionicons name="location-outline" size={18} color={colors.textDim} />
          <TextInput
            style={styles.input}
            value={dest}
            onChangeText={setDest}
            placeholder="Kashmir, Delhi, Mumbai..."
            placeholderTextColor={colors.textDim}
            onSubmitEditing={() => handlePlan()}
            returnKeyType="go"
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          {popularCities.map((c) => (
            <TouchableOpacity key={c.name} style={styles.chip} onPress={() => handlePlan(c.name)}>
              <Text style={styles.chipText}>{c.name}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {playbooks.length > 0 ? (
          <>
            <Text style={styles.label}>Corridor playbooks</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
              {playbooks.map((p) => (
                <TouchableOpacity key={p.id} style={styles.playbookChip} onPress={() => handlePlan(undefined, p)}>
                  <Text style={styles.playbookTitle}>{p.title}</Text>
                  <Text style={styles.playbookSub}>{p.subtitle}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </>
        ) : null}

        <TouchableOpacity style={styles.conservativeRow} onPress={() => setConservativeMode((v) => !v)}>
          <Ionicons name={conservativeMode ? 'checkbox' : 'square-outline'} size={18} color={colors.teal} />
          <Text style={styles.conservativeText}>Conservative mode (+15% energy, AC/highway)</Text>
        </TouchableOpacity>

        <ChargeSlider label="Starting charge" value={charge.currentSoc} onChange={setCurrentSoc} />
        <Button title="Plan my trip" onPress={() => handlePlan()} loading={loading} />
      </Card>

      {loading ? <TripPlanLoader destination={loadingDest} /> : null}

      {error ? (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : null}

      {plan && (
        <>
          <Card style={{ marginTop: spacing.md }}>
            <Text style={styles.planTitle}>Journey summary</Text>
            <View style={styles.routeLine}>
              <Ionicons name="radio-button-on" size={10} color={colors.teal} />
              <Text style={styles.routeText}>{originLabel}</Text>
              <Ionicons name="arrow-forward" size={12} color={colors.textDim} />
              <Text style={styles.routeText}>{plan.destination.name}</Text>
            </View>
            <View style={styles.grid}>
              {[
                { icon: 'navigate-outline', value: `${plan.totalDistanceKm} km` },
                { icon: 'car-outline', value: formatDuration(plan.totalDriveTimeMinutes) },
                { icon: 'flash-outline', value: formatDuration(plan.totalChargeTimeMinutes) },
                { icon: 'wallet-outline', value: formatCurrency(plan.totalCost) },
              ].map((s) => (
                <View key={s.icon} style={styles.statBox}>
                  <Ionicons name={s.icon as keyof typeof Ionicons.glyphMap} size={16} color={colors.teal} />
                  <Text style={styles.stat}>{s.value}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.arrive}>
              {plan.status === 'direct'
                ? `Direct trip · arrive ~${plan.arrivalSoc}%`
                : `${plan.stops.length} stops · arrive ~${plan.arrivalSoc}% at ${plan.destination.name}`}
            </Text>
            {plan.risk ? (
              <View style={[styles.riskBox, plan.risk.level === 'risky' && styles.riskBad, plan.risk.level === 'moderate' && styles.riskMod]}>
                <Ionicons
                  name={plan.risk.level === 'comfortable' ? 'shield-checkmark' : 'warning'}
                  size={16}
                  color={plan.risk.level === 'comfortable' ? colors.success : colors.gold}
                />
                <View style={{ flex: 1 }}>
                  <Text style={styles.riskTitle}>Trip risk: {plan.risk.level}</Text>
                  <Text style={styles.riskMsg}>{plan.risk.message}</Text>
                </View>
              </View>
            ) : null}
            {plan.evVsPetrol ? (
              <Text style={styles.evVsPetrol}>{plan.evVsPetrol.message}</Text>
            ) : null}
            <TouchableOpacity style={styles.shareBtn} onPress={sharePlan}>
              <Ionicons name="share-social-outline" size={16} color={colors.teal} />
              <Text style={styles.shareText}>Share trip plan</Text>
            </TouchableOpacity>
            <View style={styles.rangeBox}>
              <Ionicons name="battery-charging-outline" size={14} color={colors.teal} />
              <Text style={styles.rangeText}>
                Range at {plan.startSoc}%: ~{Math.round(plan.maxRangeAtStartKm)} km · Trip: {plan.totalDistanceKm} km
              </Text>
            </View>
          </Card>

          {plan.status === 'direct' && plan.stops.length === 0 ? (
            <Card style={{ marginTop: spacing.sm }}>
              <Text style={styles.noStopsOk}>Trip is within your battery range. Drive straight to {plan.destination.name}.</Text>
            </Card>
          ) : (
            <Card style={{ marginTop: spacing.sm }}>
              <View style={styles.planHeader}>
                <Text style={styles.planTitle}>Live journey plan</Text>
                {!revealComplete && timeline.length > 0 ? (
                  <View style={styles.buildingBadge}>
                    <Ionicons name="sync" size={12} color={colors.teal} />
                    <Text style={styles.buildingText}>
                      Building stop {Math.min(revealedCount, plan.stops.length)}/{plan.stops.length}
                    </Text>
                  </View>
                ) : revealComplete ? (
                  <View style={[styles.buildingBadge, { backgroundColor: 'rgba(52,211,153,0.15)' }]}>
                    <Ionicons name="checkmark-circle" size={12} color="#34d399" />
                    <Text style={[styles.buildingText, { color: '#34d399' }]}>Plan complete</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.planSub}>Start → drive → charge → eat → leave → next stop → arrive</Text>

              {timeline.slice(0, revealedCount).map((step, i) => (
                <AnimatedTimelineStep
                  key={`${step.type}-${i}-${step.title}`}
                  step={step}
                  isLast={i === timeline.length - 1}
                  isRevealed
                  isReached={i < revealedCount - 1 || revealComplete}
                />
              ))}

              <TouchableOpacity
                style={styles.mapsLink}
                onPress={() =>
                  Linking.openURL(
                    `https://www.google.com/maps/dir/?api=1&destination=${plan.destination.lat},${plan.destination.lng}&origin=${plan.origin.lat},${plan.origin.lng}`
                  )
                }
              >
                <Ionicons name="map-outline" size={16} color={colors.teal} />
                <Text style={styles.mapsText}>Open full route in Google Maps</Text>
              </TouchableOpacity>
            </Card>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingTop: 56, paddingBottom: 48 },
  hero: { borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md },
  header: { fontSize: 26, fontWeight: '800', color: colors.text },
  sub: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  label: { color: colors.textMuted, fontSize: 13, marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.bgElevated,
    borderRadius: 12,
    paddingHorizontal: 12,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  input: { flex: 1, paddingVertical: 14, color: colors.text },
  chipScroll: { marginBottom: spacing.md },
  chip: {
    backgroundColor: 'rgba(45,212,191,0.1)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.2)',
  },
  chipText: { color: colors.teal, fontWeight: '600', fontSize: 12 },
  playbookChip: {
    backgroundColor: colors.bgElevated,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.md,
    marginRight: 10,
    borderWidth: 1,
    borderColor: colors.border,
    maxWidth: 200,
  },
  playbookTitle: { color: colors.text, fontWeight: '800', fontSize: 13 },
  playbookSub: { color: colors.textMuted, fontSize: 10, marginTop: 2 },
  conservativeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: spacing.md },
  conservativeText: { color: colors.textMuted, fontSize: 12, flex: 1 },
  riskBox: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.sm,
    padding: 10,
    borderRadius: 10,
    backgroundColor: 'rgba(52,211,153,0.1)',
  },
  riskMod: { backgroundColor: 'rgba(251,191,36,0.1)' },
  riskBad: { backgroundColor: 'rgba(248,113,113,0.1)' },
  riskTitle: { color: colors.text, fontWeight: '700', fontSize: 12, textTransform: 'capitalize' },
  riskMsg: { color: colors.textMuted, fontSize: 11, marginTop: 2, lineHeight: 16 },
  evVsPetrol: { color: colors.teal, fontSize: 12, marginTop: 8 },
  shareBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10 },
  shareText: { color: colors.teal, fontWeight: '700', fontSize: 13 },
  errorBox: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: spacing.sm },
  error: { color: colors.danger, flex: 1 },
  planHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  planTitle: { color: colors.text, fontWeight: '700', fontSize: 16 },
  planSub: { color: colors.textMuted, fontSize: 12, marginBottom: spacing.md },
  buildingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(45,212,191,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  buildingText: { color: colors.teal, fontSize: 10, fontWeight: '700' },
  routeLine: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: spacing.sm },
  routeText: { color: colors.text, fontWeight: '600', fontSize: 13, flexShrink: 1 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  statBox: {
    width: '48%',
    backgroundColor: colors.bgElevated,
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stat: { color: colors.text, fontWeight: '700' },
  arrive: { color: colors.textMuted, fontSize: 12, marginTop: spacing.sm, paddingTop: spacing.sm, borderTopWidth: 1, borderColor: colors.border },
  rangeBox: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, backgroundColor: 'rgba(45,212,191,0.08)', padding: 8, borderRadius: 8 },
  rangeText: { color: colors.textMuted, fontSize: 11, flex: 1 },
  noStopsOk: { color: colors.teal, fontSize: 13, lineHeight: 20 },
  mapsLink: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, marginTop: spacing.md },
  mapsText: { color: colors.teal, fontWeight: '700' },
  timelineRow: { flexDirection: 'row', gap: 12, marginBottom: 4 },
  timelineRail: { alignItems: 'center', width: 32 },
  timelineDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: { flex: 1, width: 2, backgroundColor: colors.border, marginVertical: 4, minHeight: 24 },
  timelineLineActive: { backgroundColor: colors.teal },
  timelineCard: {
    flex: 1,
    backgroundColor: colors.bgElevated,
    borderRadius: 14,
    padding: 14,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chargeCard: { borderColor: 'rgba(251,191,36,0.35)', backgroundColor: 'rgba(251,191,36,0.06)' },
  reachedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(52,211,153,0.12)',
    padding: 8,
    borderRadius: 8,
    marginBottom: 8,
  },
  reachedText: { color: '#34d399', fontSize: 11, fontWeight: '700', flex: 1 },
  kmPin: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
  kmPinText: { color: colors.teal, fontSize: 11, fontWeight: '600' },
  estimatedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(251,191,36,0.15)',
    padding: 8,
    borderRadius: 8,
    marginTop: 6,
  },
  estimatedText: { color: '#fbbf24', fontSize: 11, fontWeight: '600', flex: 1 },
  stepTitle: { color: colors.text, fontWeight: '800', fontSize: 15 },
  stepSubtitle: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  stepDetail: { color: colors.textMuted, fontSize: 12, marginTop: 4 },
  chargeDock: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  dockText: { color: colors.teal, fontSize: 12, fontWeight: '600', flex: 1 },
  socRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  socBadge: { backgroundColor: colors.bg, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 6 },
  socLabel: { color: colors.textDim, fontSize: 10 },
  socValue: { color: colors.text, fontWeight: '800', fontSize: 16 },
  timeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  timeText: { color: colors.textMuted, fontSize: 12, fontWeight: '600' },
  chargeCost: { color: colors.textMuted, fontSize: 12, marginTop: 6 },
  breakHint: { color: colors.text, fontSize: 12, marginTop: 8, lineHeight: 18 },
  poiBlock: { marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: colors.border },
  poiTitle: { color: colors.text, fontWeight: '700', fontSize: 12, marginBottom: 8 },
  poiScroll: { marginHorizontal: -4 },
  leaveRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderColor: colors.border },
  leaveText: { color: colors.textMuted, fontSize: 11, flex: 1 },
  mapsBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 8 },
  mapsBtnText: { color: colors.teal, fontSize: 12, fontWeight: '600' },
});
