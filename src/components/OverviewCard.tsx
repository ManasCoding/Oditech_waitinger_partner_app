import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';
import { StatItem } from './StatItem';

interface OverviewCardProps {
  date?: string;
  totalBookings?: number;
  walkIns?: number;
  totalGuests?: number;
  seated?: number;
  waiting?: number;
  cancelled?: number;
  period?: string;
}

export const OverviewCard: React.FC<OverviewCardProps> = ({
  date = 'Monday, 17 June 2024',
  totalBookings = 24,
  walkIns = 18,
  totalGuests = 96,
  seated = 72,
  waiting = 12,
  cancelled = 6,
  period = 'Today',
}) => {
  return (
    <View style={styles.card}>
      {/* Card Header */}
      <View style={styles.cardHeader}>
        <View>
          <Text style={styles.title}>Today Overview</Text>
          <Text style={styles.date}>{date}</Text>
        </View>
        <TouchableOpacity style={styles.filterPill}>
          <Text style={styles.filterText}>{period}  ▾</Text>
        </TouchableOpacity>
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Row 1 */}
      <View style={styles.statsRow}>
        <StatItem label="Total Bookings" value={totalBookings} />
        <StatItem label="Walk-ins" value={walkIns} />
        <StatItem label="Total Guests" value={totalGuests} />
      </View>

      {/* Divider */}
      <View style={styles.divider} />

      {/* Row 2 */}
      <View style={styles.statsRow}>
        <StatItem label="Seated" value={seated} />
        <StatItem label="Waiting" value={waiting} />
        <StatItem label="Cancelled" value={cancelled} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.orange,
    borderRadius: 16,
    padding: 18,
    marginHorizontal: 16,
    marginTop: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.white,
    marginBottom: 2,
  },
  date: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.85)',
  },
  filterPill: {
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  filterText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    marginVertical: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
