import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { OperatorGuide } from '@/api/client';
import { colors, radius } from '@/constants/theme';

interface Props {
  guide: OperatorGuide;
  lat?: number;
  lng?: number;
  compact?: boolean;
}

export default function OperatorActions({ guide, lat, lng, compact }: Props) {
  const openOperator = () => {
    if (lat && lng) {
      Linking.openURL(
        `https://www.google.com/maps/search/?api=1&query=${lat},${lng}&query_place_id=${encodeURIComponent(guide.displayName)}`
      );
      return;
    }
    Linking.openURL(guide.playStoreUrl);
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.header}>
        <Ionicons name="phone-portrait-outline" size={14} color={colors.teal} />
        <Text style={styles.title}>Use {guide.displayName}</Text>
        {guide.minWalletInr > 0 ? (
          <Text style={styles.wallet}>Keep ₹{guide.minWalletInr}+ ready</Text>
        ) : null}
      </View>
      {!compact && guide.signupSteps.slice(0, 2).map((step, i) => (
        <Text key={i} style={styles.step}>• {step}</Text>
      ))}
      <TouchableOpacity style={styles.btn} onPress={openOperator}>
        <Ionicons name="open-outline" size={14} color={colors.teal} />
        <Text style={styles.btnText}>{guide.matched ? 'Open operator app / Maps' : 'Find operator app'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 10,
    padding: 10,
    backgroundColor: 'rgba(45,212,191,0.08)',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.2)',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  title: { color: colors.text, fontWeight: '700', fontSize: 12, flex: 1 },
  wallet: { color: colors.gold, fontSize: 10, fontWeight: '600' },
  step: { color: colors.textMuted, fontSize: 10, marginTop: 4, lineHeight: 14 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  btnText: { color: colors.teal, fontWeight: '700', fontSize: 12 },
});
