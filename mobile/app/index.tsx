import { useEffect } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { Redirect } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useCar } from '@/context/CarContext';
import { colors } from '@/constants/theme';

export default function Index() {
  const { user, loading: authLoading } = useAuth();
  const { car, ready: carReady } = useCar();

  if (authLoading || !carReady) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.teal} />
      </View>
    );
  }

  if (!user) return <Redirect href="/(auth)/welcome" />;
  if (!car) return <Redirect href="/car-select" />;
  return <Redirect href="/(tabs)" />;
}
