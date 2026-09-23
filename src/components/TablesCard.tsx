import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';

interface TablesCardProps {
  available?: number;
  onViewPress?: () => void;
}

export const TablesCard: React.FC<TablesCardProps> = ({
  available = 5,
  onViewPress,
}) => {
  return (
    <View style={styles.card}>
      <Text style={styles.label}>Available Tables</Text>
      <View style={styles.row}>
        <Text style={styles.count}>{available}</Text>
        <TouchableOpacity onPress={onViewPress} style={styles.badge}>
          <Text style={styles.badgeIcon}>⊞</Text>
          <Text style={styles.badgeView}>View</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flex: 1,
    backgroundColor: Colors.cardBg,
    borderRadius: 14,
    padding: 14,
    marginLeft: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  label: {
    fontSize: 13,
    color: Colors.subtext,
    marginBottom: 8,
    fontWeight: '500',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  count: {
    fontSize: 30,
    fontWeight: '700',
    color: Colors.text,
  },
  badge: {
    backgroundColor: Colors.greenLight,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
  },
  badgeIcon: {
    fontSize: 14,
    color: Colors.green,
    fontWeight: '700',
  },
  badgeView: {
    fontSize: 11,
    color: Colors.green,
    fontWeight: '500',
  },
});
