import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';

interface Props {
  icon: string;
  title: string;
  message?: string;
}

export const EmptyState: React.FC<Props> = ({ icon, title, message }) => (
  <View style={styles.container}>
    <View style={styles.iconBox}>
      <Text style={styles.icon}>{icon}</Text>
    </View>
    <Text style={styles.title}>{title}</Text>
    {message && <Text style={styles.message}>{message}</Text>}
  </View>
);

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  iconBox: { width: 80, height: 80, borderRadius: 40, backgroundColor: Colors.warmCard, alignItems: 'center', justifyContent: 'center', marginBottom: 8, borderWidth: 1, borderColor: Colors.borderLight },
  icon: { fontSize: 40 },
  title: { fontSize: 18, fontWeight: '800', color: Colors.text, textAlign: 'center' },
  message: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
});
