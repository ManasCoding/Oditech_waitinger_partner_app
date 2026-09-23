import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, ViewStyle, DimensionValue } from 'react-native';
import { Colors } from '../theme/colors';

interface Props {
  width?: DimensionValue;
  height?: DimensionValue;
  borderRadius?: number;
  style?: ViewStyle;
}

export const SkeletonBox: React.FC<Props> = ({ width = '100%', height = 20, borderRadius = 8, style }) => {
  const opacity = useRef(new Animated.Value(0.4)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ])
    ).start();
  }, []);
  return <Animated.View style={[styles.box, { width, height, borderRadius, opacity }, style]} />;
};

export const SkeletonCard: React.FC = () => (
  <View style={styles.card}>
    <SkeletonBox width="60%" height={24} style={{ marginBottom: 16 }} />
    <SkeletonBox height={16} style={{ marginBottom: 8 }} />
    <SkeletonBox height={16} width="80%" />
  </View>
);

const styles = StyleSheet.create({
  box: { backgroundColor: Colors.border },
  card: { backgroundColor: Colors.white, padding: 16, borderRadius: 16, borderWidth: 1, borderColor: Colors.borderLight, marginBottom: 12 },
});
