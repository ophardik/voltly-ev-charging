import { View, Text, StyleSheet } from 'react-native';
import { Link } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Battery3D from '@/components/Battery3D';
import Button from '@/components/ui/Button';
import { colors, spacing } from '@/constants/theme';

export default function WelcomeScreen() {
  return (
    <LinearGradient colors={['#0a0f1a', '#111827', '#0f172a']} style={styles.container}>
      <View style={styles.hero}>
        <Text style={styles.logo}>Voltly</Text>
        <Text style={styles.tagline}>India's smartest EV charging companion</Text>
        <Battery3D currentSoc={72} targetSoc={90} height={260} showLabel={false} />
      </View>

      <View style={styles.actions}>
        <Link href="/(auth)/signup" asChild>
          <Button title="Create account" onPress={() => {}} />
        </Link>
        <Link href="/(auth)/login" asChild>
          <Button title="Sign in" onPress={() => {}} variant="outline" style={{ marginTop: spacing.sm }} />
        </Link>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: spacing.lg, justifyContent: 'space-between', paddingBottom: 48 },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingTop: 60 },
  logo: { fontSize: 42, fontWeight: '800', color: colors.teal, letterSpacing: -1 },
  tagline: { fontSize: 16, color: colors.textMuted, marginTop: 8, marginBottom: spacing.lg, textAlign: 'center' },
  actions: { width: '100%' },
});
