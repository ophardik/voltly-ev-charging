import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius, spacing } from '@/constants/theme';

export default function DisclaimerBanner({ text }: { text?: string }) {
  return (
    <View style={styles.wrap}>
      <Ionicons name="information-circle-outline" size={16} color={colors.gold} />
      <Text style={styles.text}>
        {text ??
          'Estimates only. Verify price, connector compatibility, and station status before you travel.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: 'rgba(251,191,36,0.1)',
    borderRadius: radius.md,
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.25)',
  },
  text: { flex: 1, color: colors.textMuted, fontSize: 11, lineHeight: 16 },
});
