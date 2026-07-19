import React, { useRef, useEffect } from 'react';
import { Animated, View, StyleSheet, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');
const ORB_SIZE = Math.round(width * 2.2);

export default function GlowBackground() {
  const breathe = useRef(new Animated.Value(1)).current;
  const drift   = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const breatheLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1.18, duration: 4000, useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0.88, duration: 4000, useNativeDriver: true }),
      ])
    );
    const driftLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(drift, { toValue: 1, duration: 5500, useNativeDriver: true }),
        Animated.timing(drift, { toValue: 0, duration: 5500, useNativeDriver: true }),
      ])
    );
    breatheLoop.start();
    driftLoop.start();
    return () => { breatheLoop.stop(); driftLoop.stop(); };
  }, []);

  const translateY = drift.interpolate({ inputRange: [0, 1], outputRange: [0, 30] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[gb.container, { transform: [{ scale: breathe }, { translateY }] }]}
    >
      <View style={gb.ring4} />
      <View style={gb.ring3} />
      <View style={gb.ring2} />
      <View style={gb.core} />
    </Animated.View>
  );
}

const gb = StyleSheet.create({
  container: {
    position: 'absolute',
    top:   -Math.round(ORB_SIZE * 0.52),
    right: -Math.round(ORB_SIZE * 0.42),
    width:  ORB_SIZE,
    height: ORB_SIZE,
    borderRadius: ORB_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring4: {
    position: 'absolute',
    width: '100%', height: '100%',
    borderRadius: ORB_SIZE / 2,
    backgroundColor: 'rgba(72,22,160,0.09)',
  },
  ring3: {
    position: 'absolute',
    width: '78%', height: '78%',
    borderRadius: ORB_SIZE / 2,
    backgroundColor: 'rgba(80,20,175,0.14)',
  },
  ring2: {
    position: 'absolute',
    width: '55%', height: '55%',
    borderRadius: ORB_SIZE / 2,
    backgroundColor: 'rgba(88,18,200,0.20)',
  },
  core: {
    position: 'absolute',
    width: '32%', height: '32%',
    borderRadius: ORB_SIZE / 2,
    backgroundColor: 'rgba(105,35,230,0.32)',
  },
});
