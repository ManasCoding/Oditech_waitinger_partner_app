import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';
import { Order } from '../types';

interface Props {
  order: Order;
}

export const CookingTimerProgressBar: React.FC<Props> = ({ order }) => {
  const [elapsed, setElapsed] = useState<number>(0);

  const placedAtMs = order.placedAtTimestamp || (order.placedAt ? new Date(order.placedAt).getTime() : Date.now());

  useEffect(() => {
    setElapsed(Math.max(0, Date.now() - placedAtMs));

    const interval = setInterval(() => {
      setElapsed(Math.max(0, Date.now() - placedAtMs));
    }, 1000);

    return () => clearInterval(interval);
  }, [placedAtMs]);

  const prepMins = order.prepDurationMinutes || 25;
  const transitMins = order.deliveryDurationMinutes || 0;
  const totalMins = prepMins + transitMins;

  const totalPrepMs = prepMins * 60 * 1000;
  const totalMs = totalMins * 60 * 1000;

  const remainingSecs = Math.max(0, Math.round((totalMs - elapsed) / 1000));
  const m = Math.floor(remainingSecs / 60);
  const s = remainingSecs % 60;
  const formattedTime = `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;

  const prepProgress = Math.min(100, Math.round((elapsed / (totalPrepMs || 1)) * 100));

  let progressColor = Colors.success;
  if (prepProgress >= 90) {
    progressColor = Colors.error;
  } else if (prepProgress >= 70) {
    progressColor = Colors.warning;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>KITCHEN PREP PROGRESS</Text>
        <Text style={[styles.timerText, { color: progressColor }]}>
          {prepProgress}% ({formattedTime} Left)
        </Text>
      </View>

      <View style={styles.barBackground}>
        <View style={[styles.barFill, { width: `${prepProgress}%`, backgroundColor: progressColor }]} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { marginTop: 10 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 10, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 0.8 },
  timerText: { fontSize: 11, fontWeight: '900' },
  barBackground: { height: 6, width: '100%', backgroundColor: Colors.borderLight, borderRadius: 3, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: 3 },
});
