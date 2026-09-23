import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps } from '../../types';

const SettingRow = ({ label, sub, value, onChange }: { label: string; sub?: string; value: boolean; onChange: (v: boolean) => void }) => (
  <View style={styles.row}>
    <View style={styles.rowLeft}>
      <Text style={styles.rowLabel}>{label}</Text>
      {sub && <Text style={styles.rowSub}>{sub}</Text>}
    </View>
    <Switch value={value} onValueChange={onChange}
      trackColor={{ false: Colors.borderLight, true: Colors.primaryLight }}
      thumbColor={value ? Colors.primary : Colors.textLight} />
  </View>
);

export const SettingsScreen: React.FC<ScreenProps> = ({ goBack }) => {
  const [pushNotifs, setPushNotifs] = useState(true);
  const [orderAlerts, setOrderAlerts] = useState(true);
  const [tableAlerts, setTableAlerts] = useState(true);
  const [soundAlerts, setSoundAlerts] = useState(false);
  const [autoAccept, setAutoAccept] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="APP SETTINGS" showBack onBack={goBack} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>NOTIFICATIONS</Text>
          <SettingRow label="Push Notifications" sub="Receive all app alerts" value={pushNotifs} onChange={setPushNotifs} />
          <View style={styles.divider} />
          <SettingRow label="New Order Alerts" sub="Sound when a new ticket arrives" value={orderAlerts} onChange={setOrderAlerts} />
          <View style={styles.divider} />
          <SettingRow label="Table Status Alerts" sub="Notify when table status changes" value={tableAlerts} onChange={setTableAlerts} />
          <View style={styles.divider} />
          <SettingRow label="Sound Alerts" sub="Play notification sound" value={soundAlerts} onChange={setSoundAlerts} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>OPERATIONS</Text>
          <SettingRow label="Auto-Accept Orders" sub="Accept orders without confirmation" value={autoAccept} onChange={setAutoAccept} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>DISPLAY</Text>
          <SettingRow label="Dark Mode" sub="Coming soon" value={darkMode} onChange={setDarkMode} />
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>ABOUT</Text>
          <View style={styles.infoRow}><Text style={styles.infoLabel}>App Version</Text><Text style={styles.infoValue}>1.0.0</Text></View>
          <View style={styles.divider} />
          <View style={styles.infoRow}><Text style={styles.infoLabel}>SDK</Text><Text style={styles.infoValue}>Expo SDK 57</Text></View>
          <View style={styles.divider} />
          <View style={styles.infoRow}><Text style={styles.infoLabel}>Platform</Text><Text style={styles.infoValue}>Partner Kitchen Console</Text></View>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  card: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border, gap: 14 },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowLeft: { flex: 1, marginRight: 12 },
  rowLabel: { fontSize: 14, fontWeight: '600', color: Colors.text },
  rowSub: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.borderLight },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between' },
  infoLabel: { fontSize: 14, color: Colors.textSecondary },
  infoValue: { fontSize: 14, fontWeight: '600', color: Colors.text },
});
