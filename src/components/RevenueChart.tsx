import React from 'react';
import { View, Text, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop, Line } from 'react-native-svg';
import { Colors } from '../theme/colors';

interface RevenueChartProps {
  amount?: number;
  growthPercent?: number;
}

// Simple mock revenue data points (12AM -> 12AM)
const DATA_POINTS = [
  0.15, 0.12, 0.1, 0.13, 0.11, 0.16, 0.2, 0.25, 0.35, 0.45,
  0.5, 0.55, 0.6, 0.65, 0.7, 0.72, 0.75, 0.8, 0.85, 0.88, 0.9, 0.95, 1.0,
];

const X_LABELS = ['12 AM', '6 AM', '12 PM', '6 PM', '12 AM'];

export const RevenueChart: React.FC<RevenueChartProps> = ({
  amount = 45680,
  growthPercent = 12.5,
}) => {
  const cardWidth = Dimensions.get('window').width - 32;
  const chartWidth = cardWidth - 32;
  const chartHeight = 100;
  const points = DATA_POINTS;
  const n = points.length;

  // Build SVG path
  const stepX = chartWidth / (n - 1);
  const coords = points.map((p, i) => ({
    x: i * stepX,
    y: chartHeight - p * chartHeight,
  }));

  const linePath =
    coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ');

  const areaPath = `${linePath} L${coords[n - 1].x},${chartHeight} L0,${chartHeight} Z`;

  return (
    <View style={styles.card}>
      {/* Header */}
      <Text style={styles.title}>Today's Revenue</Text>
      <View style={styles.amountRow}>
        <Text style={styles.amount}>₹ {amount.toLocaleString('en-IN')}</Text>
        <View style={styles.growthBadge}>
          <Text style={styles.growthText}>+{growthPercent}%</Text>
        </View>
      </View>

      {/* Chart */}
      <Svg width={chartWidth} height={chartHeight + 4} style={styles.chart}>
        <Defs>
          <LinearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={Colors.orange} stopOpacity="0.25" />
            <Stop offset="100%" stopColor={Colors.orange} stopOpacity="0.02" />
          </LinearGradient>
        </Defs>
        {/* Filled area */}
        <Path d={areaPath} fill="url(#chartGrad)" />
        {/* Line */}
        <Path d={linePath} stroke={Colors.orange} strokeWidth="2.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>

      {/* X Axis Labels */}
      <View style={styles.xLabels}>
        {X_LABELS.map((label, index) => (
          <Text key={`${label}-${index}`} style={styles.xLabel}>
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.cardBg,
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.text,
    marginBottom: 6,
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 10,
  },
  amount: {
    fontSize: 26,
    fontWeight: '700',
    color: Colors.text,
  },
  growthBadge: {
    backgroundColor: Colors.greenLight,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  growthText: {
    fontSize: 13,
    color: Colors.green,
    fontWeight: '600',
  },
  chart: {
    marginBottom: 6,
  },
  xLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  xLabel: {
    fontSize: 11,
    color: Colors.subtext,
  },
});
