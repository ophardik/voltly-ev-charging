import { View, Text, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import { colors, spacing } from '@/constants/theme';

interface RadiusControlProps {
  value: number;
  onChange: (km: number) => void;
  min?: number;
  max?: number;
}

export default function RadiusControl({ value, onChange, min = 5, max = 50 }: RadiusControlProps) {
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.label}>Search radius</Text>
        <Text style={styles.value}>{value} km</Text>
      </View>
      <Slider
        minimumValue={min}
        maximumValue={max}
        step={5}
        value={value}
        onSlidingComplete={(v) => onChange(Math.round(v))}
        minimumTrackTintColor={colors.teal}
        maximumTrackTintColor={colors.border}
        thumbTintColor={colors.teal}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: spacing.sm },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  label: { color: colors.textMuted, fontSize: 13 },
  value: { color: colors.teal, fontWeight: '700', fontSize: 13 },
});
