import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { CompatibilityInfo } from '@/api/client';
import { colors, radius } from '@/constants/theme';

export default function CompatibilityBadge({ info }: { info?: CompatibilityInfo }) {
  if (!info) return null;

  const ok = info.compatible;
  return (
    <View style={[styles.badge, ok ? styles.ok : styles.bad]}>
      <Ionicons name={ok ? 'checkmark-circle' : 'close-circle'} size={13} color={ok ? colors.success : colors.danger} />
      <Text style={[styles.text, ok ? styles.okText : styles.badText]}>
        {ok ? info.chargeEstimateLabel : 'Not compatible with your car'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    marginTop: 6,
  },
  ok: { backgroundColor: 'rgba(52,211,153,0.12)' },
  bad: { backgroundColor: 'rgba(248,113,113,0.12)' },
  text: { fontSize: 10, fontWeight: '700' },
  okText: { color: colors.success },
  badText: { color: colors.danger },
});
