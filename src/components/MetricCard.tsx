import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';

interface Props {
  label: string;
  value: string | number;
  unit?: string;
  color?: string;
  bgColor?: string;
  trend?: number;
  compact?: boolean;
}

export const MetricCard: React.FC<Props> = ({ label, value, unit, color = Colors.primary, bgColor, trend, compact }) => (
  <View style={[styles.card, compact && styles.compact, bgColor ? { backgroundColor: bgColor } : null]}>
    <Text style={[styles.value, { color }]}>
      {unit}{value}
    </Text>
    <Text style={styles.label}>{label}</Text>
    {trend !== undefined && (
      <Text style={[styles.trend, { color: trend >= 0 ? Colors.success : Colors.error }]}>
        {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
      </Text>
    )}
  </View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.white, borderRadius: 16, padding: 16,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3,
    flex: 1,
  },
  compact: { padding: 12, borderRadius: 12 },
  value:   { fontSize: 22, fontWeight: '800', marginBottom: 4 },
  label:   { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  trend:   { fontSize: 11, fontWeight: '600', marginTop: 4 },
});
