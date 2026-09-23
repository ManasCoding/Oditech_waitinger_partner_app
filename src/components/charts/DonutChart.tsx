import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, G } from 'react-native-svg';
import { Colors } from '../../theme/colors';

interface Segment { label: string; value: number; color: string; }
interface Props {
  segments: Segment[];
  size?: number;
  strokeWidth?: number;
  centerLabel?: string;
  centerSubLabel?: string;
}

export const DonutChart: React.FC<Props> = ({ segments, size = 150, strokeWidth = 20, centerLabel, centerSubLabel }) => {
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  const radius = (size - strokeWidth) / 2;
  const center = size / 2;
  
  let currentAngle = -90; // Start at top

  const paths = segments.map((s, i) => {
    if (total === 0) return null;
    const angle = (s.value / total) * 360;
    
    // Convert to radians
    const startRad = (currentAngle * Math.PI) / 180;
    const endRad = ((currentAngle + angle) * Math.PI) / 180;
    
    // Calculate points
    const x1 = center + radius * Math.cos(startRad);
    const y1 = center + radius * Math.sin(startRad);
    const x2 = center + radius * Math.cos(endRad);
    const y2 = center + radius * Math.sin(endRad);
    
    const largeArc = angle > 180 ? 1 : 0;
    
    // Edge case: if it's 100%, draw two arcs to make a full circle
    let d = '';
    if (angle === 360) {
      d = `M ${center},${center-radius} A ${radius},${radius} 0 1,1 ${center},${center+radius} A ${radius},${radius} 0 1,1 ${center},${center-radius}`;
    } else {
      d = `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}`;
    }
    
    currentAngle += angle;
    
    return <Path key={i} d={d} stroke={s.color} strokeWidth={strokeWidth} fill="none" strokeLinecap="round" />;
  });

  return (
    <View style={{ width: size, alignItems: 'center' }}>
      <View style={{ width: size, height: size, position: 'relative' }}>
        <Svg width={size} height={size}>
          {total === 0 ? (
            <Path d={`M ${center},${center-radius} A ${radius},${radius} 0 1,1 ${center},${center+radius} A ${radius},${radius} 0 1,1 ${center},${center-radius}`} stroke={Colors.border} strokeWidth={strokeWidth} fill="none" />
          ) : (
            <G>{paths}</G>
          )}
        </Svg>
        <View style={styles.centerTextContainer}>
          {centerLabel && <Text style={styles.centerLabel}>{centerLabel}</Text>}
          {centerSubLabel && <Text style={styles.centerSubLabel}>{centerSubLabel}</Text>}
        </View>
      </View>
      <View style={styles.legend}>
        {segments.map((s, i) => (
          <View key={i} style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: s.color }]} />
            <Text style={styles.legendText}>{s.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  centerTextContainer: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, justifyContent: 'center', alignItems: 'center' },
  centerLabel: { fontSize: 24, fontWeight: '800', color: Colors.text },
  centerSubLabel: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 16 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  legendText: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
});
