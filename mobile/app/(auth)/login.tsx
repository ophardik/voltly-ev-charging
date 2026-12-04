import { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { Link, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Battery3D from '@/components/Battery3D';
import { useAuth } from '@/context/AuthContext';
import { colors, spacing } from '@/constants/theme';

export default function LoginScreen() {
  const { signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setError('');
    setLoading(true);
    try {
      await signIn(email.trim(), password);
      router.replace('/');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#0a0f1a', '#111827']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Battery3D currentSoc={55} height={180} showLabel={false} />
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.sub}>Sign in to continue charging smarter</Text>

          <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@email.com" />
          <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="••••••••" />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button title="Sign in" onPress={handleLogin} loading={loading} />

          <TouchableOpacity onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.footer}>
            New here? <Link href="/(auth)/signup" style={styles.link}>Create account</Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing.lg, paddingTop: 48 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, marginTop: spacing.md },
  sub: { color: colors.textMuted, marginBottom: spacing.lg, marginTop: 4 },
  error: { color: colors.danger, marginBottom: spacing.sm, fontSize: 13 },
  back: { marginTop: spacing.md, alignItems: 'center' },
  backText: { color: colors.textMuted },
  footer: { textAlign: 'center', color: colors.textMuted, marginTop: spacing.lg },
  link: { color: colors.teal, fontWeight: '600' },
});
