import { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, radius } from '@/constants/theme';

const PHASES = [
  { icon: 'map-outline' as const, text: 'Mapping your route...' },
  { icon: 'battery-charging-outline' as const, text: 'Calculating battery range...' },
  { icon: 'flash-outline' as const, text: 'Planning charging stops...' },
  { icon: 'restaurant-outline' as const, text: 'Finding dhabas & cafés nearby...' },
  { icon: 'navigate-outline' as const, text: 'Building full journey to destination...' },
];

interface TripPlanLoaderProps {
  destination?: string;
}

export default function TripPlanLoader({ destination }: TripPlanLoaderProps) {
  const pulse = useRef(new Animated.Value(0)).current;
  const progress = useRef(new Animated.Value(0)).current;
  const phaseIdx = useRef(0);
  const fade = useRef(new Animated.Value(1)).current;
  const slide = useRef(new Animated.Value(0)).current;
  const [phaseText, setPhaseText] = useState(PHASES[0].text);
  const [phaseIcon, setPhaseIcon] = useState(PHASES[0].icon);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ])
    ).start();

    Animated.timing(progress, {
      toValue: 1,
      duration: 12000,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();

    const interval = setInterval(() => {
      phaseIdx.current = (phaseIdx.current + 1) % PHASES.length;
      Animated.sequence([
        Animated.timing(fade, { toValue: 0, duration: 150, useNativeDriver: true }),
        Animated.timing(slide, { toValue: 8, duration: 0, useNativeDriver: true }),
      ]).start(() => {
        setPhaseText(PHASES[phaseIdx.current].text);
        setPhaseIcon(PHASES[phaseIdx.current].icon);
        Animated.parallel([
          Animated.timing(fade, { toValue: 1, duration: 250, useNativeDriver: true }),
          Animated.timing(slide, { toValue: 0, duration: 250, useNativeDriver: true }),
        ]).start();
      });
    }, 1800);

    return () => clearInterval(interval);
  }, [fade, progress, pulse, slide]);

  const scale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const progressWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['8%', '92%'] });

  return (
    <LinearGradient colors={['rgba(45,212,191,0.12)', 'rgba(45,212,191,0.02)']} style={styles.wrap}>
      <Animated.View style={[styles.iconRing, { transform: [{ scale }] }]}>
        <Ionicons name="car-sport" size={32} color={colors.teal} />
      </Animated.View>

      <Text style={styles.title}>Planning your EV journey</Text>
      {destination ? <Text style={styles.dest}>→ {destination}</Text> : null}

      <Animated.View style={{ opacity: fade, transform: [{ translateY: slide }] }}>
        <View style={styles.phaseRow}>
          <Ionicons name={phaseIcon} size={16} color={colors.teal} />
          <Text style={styles.phase}>{phaseText}</Text>
        </View>
      </Animated.View>

      <View style={styles.track}>
        <Animated.View style={[styles.bar, { width: progressWidth }]} />
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 16,
    borderRadius: radius.lg,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(45,212,191,0.2)',
  },
  iconRing: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(45,212,191,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    borderWidth: 2,
    borderColor: 'rgba(45,212,191,0.35)',
  },
  title: { color: colors.text, fontWeight: '800', fontSize: 17 },
  dest: { color: colors.teal, fontWeight: '700', fontSize: 14, marginTop: 4, marginBottom: 16 },
  phaseRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16 },
  phase: { color: colors.textMuted, fontSize: 13, fontWeight: '600' },
  track: {
    width: '100%',
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  bar: {
    height: 4,
    backgroundColor: colors.teal,
    borderRadius: 2,
  },
});
