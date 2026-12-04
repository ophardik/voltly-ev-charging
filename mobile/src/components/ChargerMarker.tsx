import { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated } from 'react-native';
import { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';

interface ChargerMarkerProps {
  latitude: number;
  longitude: number;
  isFastCharge: boolean;
  selected: boolean;
  onPress: () => void;
}

export default function ChargerMarker({
  latitude,
  longitude,
  isFastCharge,
  selected,
  onPress,
}: ChargerMarkerProps) {
  const pulse = useRef(new Animated.Value(1)).current;
  const glow = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulse, { toValue: 1.18, duration: 900, useNativeDriver: true }),
          Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(glow, { toValue: 0.75, duration: 900, useNativeDriver: true }),
          Animated.timing(glow, { toValue: 0.35, duration: 900, useNativeDriver: true }),
        ]),
      ])
    );
    animation.start();
    return () => animation.stop();
  }, [pulse, glow]);

  const accent = isFastCharge ? colors.gold : colors.teal;

  return (
    <Marker
      coordinate={{ latitude, longitude }}
      onPress={onPress}
      tracksViewChanges={selected}
      anchor={{ x: 0.5, y: 0.5 }}
    >
      <View style={styles.wrap}>
        <Animated.View
          style={[
            styles.ring,
            {
              borderColor: accent,
              opacity: glow,
              transform: [{ scale: pulse }],
            },
          ]}
        />
        <View style={[styles.dot, { backgroundColor: accent }, selected && styles.dotSelected]}>
          <Ionicons name={isFastCharge ? 'flash' : 'battery-charging'} size={14} color="#0a0f1a" />
        </View>
      </View>
    </Marker>
  );
}

const styles = StyleSheet.create({
  wrap: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
  },
  dot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  dotSelected: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
});
