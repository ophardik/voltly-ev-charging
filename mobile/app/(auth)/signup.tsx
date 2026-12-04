import { useState } from 'react';
import { View, Text, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { Link, router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import Input from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Battery3D from '@/components/Battery3D';
import { useAuth } from '@/context/AuthContext';
import { colors, spacing } from '@/constants/theme';

export default function SignupScreen() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async () => {
    setError('');
    if (!name.trim() || !email.trim() || !password) {
      setError('Please fill all required fields');
      return;
    }
    setLoading(true);
    try {
      await signUp(name.trim(), email.trim(), password, phone.trim() || undefined);
      router.replace('/car-select');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Signup failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#0a0f1a', '#111827']} style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Battery3D currentSoc={30} targetSoc={80} height={160} showLabel={false} />
          <Text style={styles.title}>Join Voltly</Text>
          <Text style={styles.sub}>Built for India's EV drivers</Text>

          <Input label="Full name" value={name} onChangeText={setName} placeholder="Your name" />
          <Input label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@email.com" />
          <Input label="Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91 98765 43210" />
          <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Min 6 characters" />
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button title="Create account" onPress={handleSignup} loading={loading} />

          <TouchableOpacity onPress={() => router.back()} style={styles.back}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>

          <Text style={styles.footer}>
            Already have an account? <Link href="/(auth)/login" style={styles.link}>Sign in</Link>
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { padding: spacing.lg, paddingTop: 40 },
  title: { fontSize: 28, fontWeight: '800', color: colors.text, marginTop: spacing.sm },
  sub: { color: colors.textMuted, marginBottom: spacing.lg, marginTop: 4 },
  error: { color: colors.danger, marginBottom: spacing.sm, fontSize: 13 },
  back: { marginTop: spacing.md, alignItems: 'center' },
  backText: { color: colors.textMuted },
  footer: { textAlign: 'center', color: colors.textMuted, marginTop: spacing.lg, marginBottom: 32 },
  link: { color: colors.teal, fontWeight: '600' },
});
