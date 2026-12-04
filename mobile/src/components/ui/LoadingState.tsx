import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { colors, spacing } from '@/constants/theme';

export default function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <View style={styles.wrap}>
      <ActivityIndicator size="small" color={colors.teal} />
      <Text style={styles.text}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.sm },
  text: { color: colors.textMuted, fontSize: 13 },
});
