import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Slider from '@react-native-community/slider';
import { colors, spacing } from '@/constants/theme';

interface ChargeSliderProps {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  accent?: 'teal' | 'gold';
}

export default function ChargeSlider({ label, hint, value, onChange, accent = 'teal' }: ChargeSliderProps) {
  const thumb = accent === 'teal' ? colors.teal : colors.gold;
  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={styles.label}>{label}</Text>
          {hint && <Text style={styles.hint}>{hint}</Text>}
        </View>
        <Text style={[styles.value, { color: thumb }]}>{value}%</Text>
      </View>
      <Slider
        value={value}
        onValueChange={onChange}
        minimumValue={5}
        maximumValue={100}
        step={1}
        minimumTrackTintColor={thumb}
        maximumTrackTintColor={colors.bgElevated}
        thumbTintColor={thumb}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing.md },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 },
  label: { color: colors.text, fontSize: 15, fontWeight: '600' },
  hint: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  value: { fontSize: 22, fontWeight: '800' },
});
