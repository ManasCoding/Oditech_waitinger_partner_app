import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';

interface Props { title: string; actionLabel?: string; onAction?: () => void; count?: number; }

export const SectionHeader: React.FC<Props> = ({ title, actionLabel, onAction, count }) => (
  <View style={styles.row}>
    <View style={styles.left}>
      <Text style={styles.title}>{title}</Text>
      {count !== undefined && <View style={styles.countBadge}><Text style={styles.countText}>{count}</Text></View>}
    </View>
    {actionLabel && onAction && (
      <TouchableOpacity onPress={onAction}><Text style={styles.action}>{actionLabel}</Text></TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  row:        { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  left:       { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title:      { fontSize: 17, fontWeight: '800', color: Colors.text },
  action:     { fontSize: 13, fontWeight: '600', color: Colors.primary },
  countBadge: { backgroundColor: Colors.primaryLight, borderRadius: 100, paddingHorizontal: 8, paddingVertical: 2 },
  countText:  { fontSize: 12, fontWeight: '700', color: Colors.primary },
});
