import { useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Animated, {
  Easing,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/constants/theme';

const ORBIT_DOTS = 8;
const SPARKS = 5;

function socColor(soc: number) {
  if (soc > 60) return '#2dd4bf';
  if (soc > 25) return '#fbbf24';
  return '#f87171';
}

interface ChargeEnergyVisualizerProps {
  currentSoc: number;
  targetSoc?: number;
  isCharging?: boolean;
  height?: number;
}

export default function ChargeEnergyVisualizer({
  currentSoc,
  targetSoc,
  isCharging = false,
  height = 300,
}: ChargeEnergyVisualizerProps) {
  const fill = useSharedValue(currentSoc / 100);
  const targetFill = useSharedValue((targetSoc ?? currentSoc) / 100);
  const ring1 = useSharedValue(0);
  const ring2 = useSharedValue(0);
  const ring3 = useSharedValue(0);
  const pulse = useSharedValue(0);
  const bolt = useSharedValue(0);
  const wave = useSharedValue(0);
  const glow = useSharedValue(0);

  useEffect(() => {
    fill.value = withSpring(currentSoc / 100, { damping: 14, stiffness: 90 });
    targetFill.value = withSpring((targetSoc ?? currentSoc) / 100, { damping: 14, stiffness: 90 });
  }, [currentSoc, targetSoc, fill, targetFill]);

  useEffect(() => {
    ring1.value = withRepeat(withTiming(360, { duration: 12000, easing: Easing.linear }), -1);
    ring2.value = withRepeat(withTiming(-360, { duration: 9000, easing: Easing.linear }), -1);
    ring3.value = withRepeat(withTiming(360, { duration: 6000, easing: Easing.linear }), -1);
    pulse.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.ease) }),
        withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.ease) })
      ),
      -1
    );
    wave.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.sin) }), -1, true);
    glow.value = withRepeat(
      withSequence(withTiming(1, { duration: 900 }), withTiming(0.4, { duration: 900 })),
      -1,
      true
    );
  }, [ring1, ring2, ring3, pulse, wave, glow]);

  useEffect(() => {
    if (isCharging && targetSoc && targetSoc > currentSoc) {
      bolt.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 120 }),
          withTiming(0.2, { duration: 120 }),
          withTiming(1, { duration: 120 }),
          withDelay(600, withTiming(0, { duration: 200 }))
        ),
        -1
      );
    } else {
      bolt.value = withTiming(0, { duration: 200 });
    }
  }, [isCharging, currentSoc, targetSoc, bolt]);

  const ringStyle1 = useAnimatedStyle(() => ({
    transform: [{ rotate: `${ring1.value}deg` }],
  }));
  const ringStyle2 = useAnimatedStyle(() => ({
    transform: [{ rotate: `${ring2.value}deg` }],
  }));
  const ringStyle3 = useAnimatedStyle(() => ({
    transform: [{ rotate: `${ring3.value}deg` }],
  }));

  const coreGlow = useAnimatedStyle(() => ({
    opacity: interpolate(glow.value, [0.4, 1], [0.25, 0.7]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 1.12]) }],
  }));

  const fillStyle = useAnimatedStyle(() => ({
    height: `${Math.max(8, fill.value * 100)}%`,
  }));

  const targetLineStyle = useAnimatedStyle(() => ({
    bottom: `${targetFill.value * 100}%`,
    opacity: targetSoc !== undefined ? 0.9 : 0,
  }));

  const boltStyle = useAnimatedStyle(() => ({
    opacity: interpolate(bolt.value, [0, 1], [0.35, 1]),
    transform: [{ scale: interpolate(bolt.value, [0, 1], [0.9, 1.15]) }],
  }));

  const waveStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(wave.value, [0, 1], [0, -6]) }],
    opacity: interpolate(wave.value, [0, 0.5, 1], [0.3, 0.7, 0.3]),
  }));

  const fillColor = socColor(currentSoc);
  const gap = targetSoc !== undefined ? Math.max(0, targetSoc - currentSoc) : 0;

  return (
    <View style={[styles.wrap, { height }]}>
      <Animated.View style={[styles.glowOrb, { backgroundColor: fillColor }, coreGlow]} />

      <Animated.View style={[styles.orbitRing, styles.orbitOuter, ringStyle1]}>
        {Array.from({ length: ORBIT_DOTS }).map((_, i) => (
          <View
            key={`o1-${i}`}
            style={[
              styles.orbitDot,
              {
                transform: [
                  { rotate: `${(360 / ORBIT_DOTS) * i}deg` },
                  { translateY: -92 },
                ],
                backgroundColor: i % 2 === 0 ? colors.teal : 'transparent',
                borderWidth: i % 2 === 0 ? 0 : 1,
                borderColor: colors.teal,
              },
            ]}
          />
        ))}
      </Animated.View>

      <Animated.View style={[styles.orbitRing, styles.orbitMid, ringStyle2]}>
        {Array.from({ length: 6 }).map((_, i) => (
          <View
            key={`o2-${i}`}
            style={[
              styles.orbitDotSm,
              {
                transform: [
                  { rotate: `${(360 / 6) * i}deg` },
                  { translateY: -72 },
                ],
                backgroundColor: colors.gold,
              },
            ]}
          />
        ))}
      </Animated.View>

      <Animated.View style={[styles.orbitRing, styles.orbitInner, ringStyle3]}>
        <View style={[styles.orbitArc, { borderColor: `${fillColor}55` }]} />
      </Animated.View>

      <View style={styles.core}>
        <LinearGradient
          colors={['#1a2332', '#0f172a', '#0a0f1a']}
          style={styles.coreShell}
        >
          <View style={styles.coreCap} />
          <View style={styles.coreBody}>
            <Animated.View style={[styles.liquid, { backgroundColor: fillColor }, fillStyle]}>
              <Animated.View style={[styles.liquidWave, waveStyle]}>
                <LinearGradient
                  colors={[`${fillColor}00`, `${fillColor}88`, `${fillColor}00`]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.waveGrad}
                />
              </Animated.View>
            </Animated.View>
            <Animated.View style={[styles.targetLine, targetLineStyle]} />
          </View>
        </LinearGradient>

        <View style={styles.centerOverlay}>
          <Animated.View style={boltStyle}>
            <Ionicons name="flash" size={28} color={colors.gold} />
          </Animated.View>
          <Text style={styles.percent}>{Math.round(currentSoc)}%</Text>
          {targetSoc !== undefined && gap > 0 ? (
            <View style={styles.gapBadge}>
              <Ionicons name="arrow-up" size={10} color={colors.gold} />
              <Text style={styles.gapText}>+{gap}% to {targetSoc}%</Text>
            </View>
          ) : null}
        </View>
      </View>

      {isCharging && gap > 0
        ? Array.from({ length: SPARKS }).map((_, i) => (
            <Spark key={i} index={i} color={fillColor} />
          ))
        : null}
    </View>
  );
}

function Spark({ index, color }: { index: number; color: string }) {
  const y = useSharedValue(0);
  const op = useSharedValue(0);

  useEffect(() => {
    const delay = index * 320;
    y.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0, { duration: 0 }),
          withTiming(-80, { duration: 1100, easing: Easing.out(Easing.quad) })
        ),
        -1
      )
    );
    op.value = withDelay(
      delay,
      withRepeat(
        withSequence(
          withTiming(0.9, { duration: 200 }),
          withTiming(0, { duration: 900 })
        ),
        -1
      )
    );
  }, [index, y, op]);

  const style = useAnimatedStyle(() => ({
    opacity: op.value,
    transform: [
      { translateY: y.value },
      { translateX: (index - 2) * 18 },
    ],
  }));

  return (
    <Animated.View style={[styles.spark, style]}>
      <Ionicons name="flash-outline" size={14} color={color} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  glowOrb: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
  },
  orbitRing: {
    position: 'absolute',
    width: 200,
    height: 200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  orbitOuter: { width: 220, height: 220 },
  orbitMid: { width: 170, height: 170 },
  orbitInner: { width: 130, height: 130 },
  orbitDot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  orbitDotSm: {
    position: 'absolute',
    width: 5,
    height: 5,
    borderRadius: 3,
    opacity: 0.8,
  },
  orbitArc: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 1,
  },
  core: {
    width: 110,
    height: 190,
    alignItems: 'center',
    zIndex: 2,
  },
  coreShell: {
    width: '100%',
    height: '100%',
    borderRadius: 22,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
    alignItems: 'center',
  },
  coreCap: {
    width: 36,
    height: 10,
    backgroundColor: '#334155',
    borderBottomLeftRadius: 4,
    borderBottomRightRadius: 4,
    marginTop: -2,
  },
  coreBody: {
    flex: 1,
    width: '88%',
    marginBottom: 10,
    borderRadius: 14,
    backgroundColor: 'rgba(0,0,0,0.35)',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  liquid: {
    width: '100%',
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
    minHeight: 8,
    overflow: 'hidden',
  },
  liquidWave: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 12,
  },
  waveGrad: { flex: 1 },
  targetLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: colors.gold,
    shadowColor: colors.gold,
    shadowOpacity: 0.8,
    shadowRadius: 4,
  },
  centerOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 20,
  },
  percent: {
    fontSize: 32,
    fontWeight: '900',
    color: colors.text,
    marginTop: 4,
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  gapBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginTop: 6,
    backgroundColor: 'rgba(251,191,36,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
  },
  gapText: { color: colors.gold, fontSize: 11, fontWeight: '700' },
  spark: {
    position: 'absolute',
    bottom: 40,
    zIndex: 1,
  },
});
