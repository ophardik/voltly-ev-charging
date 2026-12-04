import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { colors, radius } from '@/constants/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  variant?: 'primary' | 'outline' | 'ghost';
  style?: ViewStyle;
}

export default function Button({ title, onPress, loading, variant = 'primary', style }: ButtonProps) {
  if (variant === 'primary') {
    return (
      <TouchableOpacity onPress={onPress} disabled={loading} activeOpacity={0.85} style={[styles.wrap, style]}>
        <LinearGradient colors={['#2dd4bf', '#0d9488']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.gradient}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>{title}</Text>}
        </LinearGradient>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={loading}
      style={[styles.wrap, variant === 'outline' ? styles.outline : styles.ghost, style]}
    >
      {loading ? <ActivityIndicator color={colors.teal} /> : (
        <Text style={variant === 'outline' ? styles.outlineText : styles.ghostText}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden' },
  gradient: { paddingVertical: 16, alignItems: 'center', borderRadius: radius.lg },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  outline: { paddingVertical: 15, alignItems: 'center', borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg },
  outlineText: { color: colors.text, fontSize: 16, fontWeight: '600' },
  ghost: { paddingVertical: 12, alignItems: 'center' },
  ghostText: { color: colors.teal, fontSize: 14, fontWeight: '600' },
});
