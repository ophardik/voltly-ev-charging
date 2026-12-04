import { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  FlatList,
  TouchableOpacity,
  Linking,
  ActivityIndicator,
  Keyboard,
} from 'react-native';
import MapView, { Marker, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { fetchChargers, geocodeLocation, fetchCities, fetchDefaultLocation, fetchPanicStations, EnrichedCharger, CityInfo } from '@/api/client';
import ChargerMarker from '@/components/ChargerMarker';
import RadiusControl from '@/components/RadiusControl';
import Card from '@/components/ui/Card';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import OperatorActions from '@/components/OperatorActions';
import CompatibilityBadge from '@/components/CompatibilityBadge';
import CommunityReportButtons from '@/components/CommunityReportButtons';
import { useCar } from '@/context/CarContext';
import { colors, spacing, radius } from '@/constants/theme';

function toRegion(lat: number, lng: number, radiusKm = 15): Region {
  const delta = Math.max(0.08, (radiusKm / 111) * 2.2);
  return { latitude: lat, longitude: lng, latitudeDelta: delta, longitudeDelta: delta };
}

export default function MapScreen() {
  const { car, charge } = useCar();
  const mapRef = useRef<MapView>(null);
  const fetchingRef = useRef(false);
  const [mapRegion, setMapRegion] = useState(toRegion(28.6139, 77.209));
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [chargers, setChargers] = useState<EnrichedCharger[]>([]);
  const [selected, setSelected] = useState<EnrichedCharger | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [areaLabel, setAreaLabel] = useState('New Delhi');
  const [popularCities, setPopularCities] = useState<CityInfo[]>([]);
  const [defaultLoc, setDefaultLoc] = useState<CityInfo>({ lat: 28.6139, lng: 77.209, name: 'New Delhi' });
  const [searchRadius, setSearchRadius] = useState(25);
  const [compatibleOnly, setCompatibleOnly] = useState(true);
  const [panicOpen, setPanicOpen] = useState(false);
  const [panicLoading, setPanicLoading] = useState(false);
  const [panicResults, setPanicResults] = useState<Awaited<ReturnType<typeof fetchPanicStations>>['data']>([]);
  const lastCenter = useRef<{ lat: number; lng: number } | null>(null);

  const loadChargers = useCallback(async (lat: number, lng: number, label?: string, r = searchRadius) => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    lastCenter.current = { lat, lng };
    setLoading(true);
    try {
      const res = await fetchChargers(lat, lng, r, {
        carId: car?.id,
        compatibleOnly: car ? compatibleOnly : false,
      });
      setChargers(res.data);
      if (label) setAreaLabel(label);
    } catch {
      setChargers([]);
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  }, [searchRadius, car?.id, compatibleOnly]);

  const moveTo = useCallback(
    (lat: number, lng: number, label?: string, r = searchRadius) => {
      const region = toRegion(lat, lng, r);
      setMapRegion(region);
      mapRef.current?.animateToRegion(region, 450);
      loadChargers(lat, lng, label, r);
    },
    [loadChargers, searchRadius]
  );

  const handleRadiusChange = (km: number) => {
    setSearchRadius(km);
    const center = lastCenter.current ?? { lat: mapRegion.latitude, lng: mapRegion.longitude };
    const region = toRegion(center.lat, center.lng, km);
    setMapRegion(region);
    loadChargers(center.lat, center.lng, areaLabel, km);
  };

  useEffect(() => {
    fetchCities().then((res) => {
      setPopularCities(res.popular);
      setDefaultLoc(res.default);
      setMapRegion(toRegion(res.default.lat, res.default.lng));
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      let fallback = defaultLoc;
      try {
        fallback = await fetchDefaultLocation();
        if (mounted) setDefaultLoc(fallback);
      } catch { /* use current defaultLoc */ }

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (!mounted) return;
      if (status !== 'granted') {
        moveTo(fallback.lat, fallback.lng, fallback.name);
        return;
      }
      try {
        const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!mounted) return;
        const coords = { lat: loc.coords.latitude, lng: loc.coords.longitude };
        setUserLocation(coords);
        moveTo(coords.lat, coords.lng, 'Near you');
      } catch {
        if (mounted) moveTo(fallback.lat, fallback.lng, fallback.name);
      }
    })();
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    const center = lastCenter.current;
    if (center) loadChargers(center.lat, center.lng, areaLabel);
  }, [compatibleOnly, car?.id]);

  const handleSearch = async () => {
    Keyboard.dismiss();
    const q = search.trim();
    if (!q) return;
    setLoading(true);
    const geo = await geocodeLocation(q);
    if (geo) {
      moveTo(geo.lat, geo.lng, geo.displayName.split(',')[0]);
    } else {
      setLoading(false);
    }
  };

  const handleSearchArea = () => {
    moveTo(mapRegion.latitude, mapRegion.longitude, 'This area');
  };

  const handlePanic = async () => {
    if (!car) return;
    const center = lastCenter.current ?? userLocation ?? { lat: mapRegion.latitude, lng: mapRegion.longitude };
    setPanicOpen(true);
    setPanicLoading(true);
    try {
      const res = await fetchPanicStations({
        lat: center.lat,
        lng: center.lng,
        currentSoc: charge.currentSoc,
        carId: car.id,
        radius: searchRadius,
      });
      setPanicResults(res.data);
    } catch {
      setPanicResults([]);
    } finally {
      setPanicLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        region={mapRegion}
        onRegionChangeComplete={setMapRegion}
        showsUserLocation
        showsMyLocationButton={false}
      >
        {userLocation && (
          <Marker coordinate={{ latitude: userLocation.lat, longitude: userLocation.lng }} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={styles.userDot}>
              <View style={styles.userInner} />
            </View>
          </Marker>
        )}
        {chargers.map((c) => (
          <ChargerMarker
            key={c.id}
            latitude={c.latitude}
            longitude={c.longitude}
            isFastCharge={c.isFastCharge}
            selected={selected?.id === c.id}
            onPress={() => setSelected(c)}
          />
        ))}
      </MapView>

      <LinearGradient colors={['rgba(10,15,26,0.95)', 'transparent']} style={styles.topFade} pointerEvents="box-none">
        <View style={styles.searchBar}>
          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color={colors.textDim} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search city in India..."
              placeholderTextColor={colors.textDim}
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={colors.textDim} />
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.cityRow}>
            {popularCities.map((c) => (
              <TouchableOpacity key={c.name} style={styles.cityChip} onPress={() => moveTo(c.lat, c.lng, c.name)}>
                <Text style={styles.cityText}>{c.name}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </LinearGradient>

      <TouchableOpacity style={styles.areaBtn} onPress={handleSearchArea}>
        <Ionicons name="scan-outline" size={16} color={colors.teal} />
        <Text style={styles.areaBtnText}>Search this area</Text>
      </TouchableOpacity>

      {car ? (
        <TouchableOpacity style={styles.panicFab} onPress={handlePanic}>
          <Ionicons name="battery-dead" size={18} color="#0a0f1a" />
          <Text style={styles.panicFabText}>Low battery</Text>
        </TouchableOpacity>
      ) : null}

      <View style={styles.sheet}>
        <View style={styles.handle} />
        <DisclaimerBanner />
        <View style={[styles.sheetHeader, { marginTop: spacing.sm }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.sheetTitle}>{areaLabel}</Text>
            <Text style={styles.sheetSub}>
              {loading ? 'Finding chargers...' : `${chargers.length} station${chargers.length === 1 ? '' : 's'} · ${searchRadius} km`}
            </Text>
            {car ? (
              <TouchableOpacity style={styles.filterChip} onPress={() => setCompatibleOnly((v) => !v)}>
                <Ionicons name={compatibleOnly ? 'checkbox' : 'square-outline'} size={14} color={colors.teal} />
                <Text style={styles.filterText}>Compatible with {car.model}</Text>
              </TouchableOpacity>
            ) : null}
            <RadiusControl value={searchRadius} onChange={handleRadiusChange} min={5} max={50} />
          </View>
          {loading && <ActivityIndicator color={colors.teal} />}
        </View>

        <FlatList
          data={chargers}
          keyExtractor={(item) => String(item.id)}
          style={styles.list}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            !loading ? (
              <Text style={styles.empty}>No chargers found. Try another city or search this area.</Text>
            ) : null
          }
          renderItem={({ item }) => (
            <TouchableOpacity activeOpacity={0.85} onPress={() => setSelected(item)}>
              <Card style={[styles.chargerCard, selected?.id === item.id && styles.selectedCard]}>
                <View style={styles.chargerRow}>
                  <View style={[styles.chargerIcon, item.isFastCharge ? styles.fastIcon : styles.slowIcon]}>
                    <Ionicons name={item.isFastCharge ? 'flash' : 'battery-charging'} size={16} color="#0a0f1a" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.chargerName} numberOfLines={1}>{item.name}</Text>
                    <Text style={styles.chargerMeta}>
                      {item.operator} · {item.powerKw ?? '?'} kW · {item.distanceKm?.toFixed(1) ?? '?'} km
                    </Text>
                    <CompatibilityBadge info={item.compatibility} />
                    {item.availability?.message ? (
                      <Text style={styles.statusMsg} numberOfLines={2}>{item.availability.message}</Text>
                    ) : null}
                  </View>
                  {item.isFastCharge && <View style={styles.fastBadge}><Text style={styles.fastBadgeText}>DC</Text></View>}
                </View>
                {selected?.id === item.id && (
                  <>
                    <OperatorActions guide={item.operatorGuide} lat={item.latitude} lng={item.longitude} />
                    <CommunityReportButtons chargerId={item.id} summary={item.availability?.community} />
                    <TouchableOpacity
                      style={styles.navBtn}
                      onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${item.latitude},${item.longitude}`)}
                    >
                      <Ionicons name="navigate" size={14} color={colors.teal} />
                      <Text style={styles.navText}>Navigate</Text>
                    </TouchableOpacity>
                  </>
                )}
              </Card>
            </TouchableOpacity>
          )}
        />
      </View>

      {panicOpen ? (
        <View style={styles.panicOverlay}>
          <View style={styles.panicPanel}>
            <View style={styles.panicHeader}>
              <Text style={styles.panicTitle}>Low battery help</Text>
              <TouchableOpacity onPress={() => setPanicOpen(false)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={styles.panicSub}>Nearest compatible stations at {charge.currentSoc}% SOC</Text>
            {panicLoading ? <ActivityIndicator color={colors.teal} style={{ marginVertical: 20 }} /> : null}
            {!panicLoading && panicResults.slice(0, 5).map((p) => (
              <TouchableOpacity
                key={p.id}
                style={styles.panicItem}
                onPress={() => Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`)}
              >
                <Text style={styles.panicName} numberOfLines={1}>{p.name}</Text>
                <Text style={styles.panicMeta}>
                  {p.reachable ? `~${p.arrivalSocEstimate}% on arrival` : 'May not reach'} · {p.distanceKm?.toFixed(1)} km
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  map: { flex: 1 },
  topFade: { position: 'absolute', top: 0, left: 0, right: 0, paddingTop: 48, paddingBottom: 24 },
  searchBar: { marginHorizontal: spacing.md },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.bgCard,
    borderRadius: radius.lg,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, paddingVertical: 12, fontSize: 14, color: colors.text },
  cityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  cityChip: {
    backgroundColor: 'rgba(45,212,191,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.25)',
  },
  cityText: { fontSize: 12, fontWeight: '600', color: colors.teal },
  areaBtn: {
    position: 'absolute',
    top: 168,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.bgCard,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.border,
  },
  areaBtnText: { color: colors.teal, fontWeight: '600', fontSize: 12 },
  userDot: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: 'rgba(45,212,191,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInner: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.teal },
  sheet: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: spacing.md,
    borderTopWidth: 1,
    borderColor: colors.border,
    maxHeight: '42%',
  },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, marginBottom: 4 },
  filterText: { color: colors.teal, fontSize: 11, fontWeight: '600' },
  statusMsg: { color: colors.textMuted, fontSize: 10, marginTop: 4 },
  panicFab: {
    position: 'absolute',
    right: spacing.md,
    top: 168,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.danger,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: radius.full,
  },
  panicFabText: { color: '#fff', fontWeight: '800', fontSize: 11 },
  panicOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  panicPanel: {
    backgroundColor: colors.bgCard,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: spacing.md,
    maxHeight: '50%',
  },
  panicHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  panicTitle: { color: colors.text, fontWeight: '800', fontSize: 18 },
  panicSub: { color: colors.textMuted, fontSize: 12, marginVertical: 8 },
  panicItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  panicName: { color: colors.text, fontWeight: '700' },
  panicMeta: { color: colors.textMuted, fontSize: 11, marginTop: 2 },
  handle: { width: 40, height: 4, backgroundColor: colors.border, borderRadius: 2, alignSelf: 'center', marginBottom: spacing.sm },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sheetTitle: { color: colors.text, fontWeight: '800', fontSize: 16 },
  sheetSub: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  list: { flexGrow: 0 },
  empty: { color: colors.textMuted, textAlign: 'center', paddingVertical: spacing.md },
  chargerCard: { marginBottom: spacing.sm, padding: spacing.sm },
  selectedCard: { borderColor: colors.teal, backgroundColor: 'rgba(45,212,191,0.06)' },
  chargerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chargerIcon: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  fastIcon: { backgroundColor: colors.gold },
  slowIcon: { backgroundColor: colors.teal },
  chargerName: { color: colors.text, fontWeight: '700', fontSize: 14 },
  chargerMeta: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  fastBadge: { backgroundColor: 'rgba(251,191,36,0.15)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  fastBadgeText: { color: colors.gold, fontSize: 10, fontWeight: '800' },
  navBtn: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(45,212,191,0.12)',
    padding: 10,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  navText: { color: colors.teal, fontWeight: '700', fontSize: 12 },
});
