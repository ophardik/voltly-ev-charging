import { useState, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Card from '@/components/ui/Card';
import LoadingState from '@/components/ui/LoadingState';
import RadiusControl from '@/components/RadiusControl';
import DisclaimerBanner from '@/components/DisclaimerBanner';
import OperatorActions from '@/components/OperatorActions';
import CommunityReportButtons from '@/components/CommunityReportButtons';
import { fetchAvailability, fetchDefaultLocation } from '@/api/client';
import { colors, spacing, radius as radii } from '@/constants/theme';

export default function CommunityScreen() {
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchAvailability>>>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [locationLabel, setLocationLabel] = useState('Locating...');
  const [searchRadius, setSearchRadius] = useState(25);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    try {
      let loc = coords;
      if (!loc) {
        const def = await fetchDefaultLocation();
        loc = { lat: def.lat, lng: def.lng };
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setLocationLabel('Near you');
        } else {
          setLocationLabel(`${def.name} (default)`);
        }
        setCoords(loc);
      }
      setData(await fetchAvailability(loc.lat, loc.lng, searchRadius));
    } catch {
      setData([]);
      setLocationLabel('Unable to load');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [coords, searchRadius]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const communityCount = data.filter((d) => d.community.reportCount > 0).length;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => load(true)} tintColor={colors.teal} />}
    >
      <LinearGradient colors={['rgba(45,212,191,0.12)', 'transparent']} style={styles.hero}>
        <Text style={styles.header}>Community Status</Text>
        <Text style={styles.sub}>{locationLabel} · Driver reports + site info</Text>
        <DisclaimerBanner text="Not live operator data. Community reports expire after ~3 hours." />
        <View style={styles.statsRow}>
          <View style={[styles.statBox, styles.commBox]}>
            <Text style={styles.statNum}>{communityCount}</Text>
            <Text style={styles.statLabel}>With reports</Text>
          </View>
          <View style={[styles.statBox, styles.totalBox]}>
            <Text style={styles.statNum}>{data.length}</Text>
            <Text style={styles.statLabel}>Stations</Text>
          </View>
        </View>
        <RadiusControl
          value={searchRadius}
          onChange={async (km) => {
            setSearchRadius(km);
            if (!coords) return;
            setLoading(true);
            try {
              setData(await fetchAvailability(coords.lat, coords.lng, km));
            } catch {
              setData([]);
            } finally {
              setLoading(false);
            }
          }}
          min={5}
          max={50}
        />
      </LinearGradient>

      {loading && !refreshing ? <LoadingState message="Loading stations..." /> : null}

      {data.map((item) => {
        const hasCommunity = item.community.reportCount > 0;
        const expanded = expandedId === item.chargerId;
        return (
          <Card key={item.chargerId} style={styles.item}>
            <TouchableOpacity onPress={() => setExpandedId(expanded ? null : item.chargerId)}>
              <View style={styles.row}>
                <View style={[styles.statusDot, hasCommunity ? styles.dotCommunity : styles.dotUnknown]} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.name}</Text>
                  <Text style={styles.op}>{item.operator}</Text>
                  <Text style={styles.msg}>{item.message}</Text>
                </View>
                <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textDim} />
              </View>
            </TouchableOpacity>
            {expanded ? (
              <>
                <Text style={styles.site}>Site: {item.siteStatus} · Source: {item.source}</Text>
                <OperatorActions guide={item.operatorGuide} lat={item.latitude} lng={item.longitude} compact />
                <CommunityReportButtons
                  chargerId={item.chargerId}
                  summary={item.community}
                  onReported={() => load(true)}
                />
              </>
            ) : null}
          </Card>
        );
      })}

      {!loading && data.length === 0 && (
        <Text style={styles.empty}>No stations nearby. Pull to refresh.</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.md, paddingTop: 56, paddingBottom: 32 },
  hero: { borderRadius: radii.lg, padding: spacing.md, marginBottom: spacing.md, gap: spacing.sm },
  header: { fontSize: 24, fontWeight: '800', color: colors.text },
  sub: { color: colors.textMuted, fontSize: 12 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: spacing.sm },
  statBox: { flex: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
  commBox: { backgroundColor: 'rgba(45,212,191,0.12)' },
  totalBox: { backgroundColor: 'rgba(148,163,184,0.12)' },
  statNum: { fontSize: 22, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2 },
  item: { marginTop: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  dotCommunity: { backgroundColor: colors.teal },
  dotUnknown: { backgroundColor: colors.textDim },
  name: { color: colors.text, fontWeight: '700' },
  op: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  msg: { color: colors.textMuted, fontSize: 11, marginTop: 4 },
  site: { color: colors.textDim, fontSize: 10, marginTop: 8 },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.lg },
});
