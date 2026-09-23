import { SafeAreaView } from 'react-native-safe-area-context';
import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, WaitlistGuest } from '../../types';

export const WaitlistScreen: React.FC<ScreenProps> = ({ activeTab, setActiveTab, navigate, restaurantUser }) => {
  const [waitlist] = useState<WaitlistGuest[]>([]);
  const restName = restaurantUser?.name || 'Restaurant Console';

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader restaurantName={restName} isOpen={true} notificationCount={0} />

      <View style={styles.topBar}>
        <View style={styles.tabs}>
          <TouchableOpacity style={styles.inactiveTab} onPress={() => navigate('Tables')}><Text style={styles.inactiveTabText}>Tables</Text></TouchableOpacity>
          <TouchableOpacity style={styles.activeTab}><Text style={styles.activeTabText}>Waitlist</Text></TouchableOpacity>
        </View>
        <View style={styles.statsRow}>
          <View style={styles.stat}><Text style={styles.statVal}>{waitlist.length}</Text><Text style={styles.statLbl}>Waiting</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><Text style={styles.statVal}>0</Text><Text style={styles.statLbl}>Seated</Text></View>
          <View style={styles.statDivider} />
          <View style={styles.stat}><Text style={styles.statVal}>0m</Text><Text style={styles.statLbl}>Avg Wait</Text></View>
        </View>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, waitlist.length === 0 && { flex: 1, justifyContent: 'center', alignItems: 'center' }]} showsVerticalScrollIndicator={false}>
        {waitlist.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>⏳</Text>
            <Text style={styles.emptyTitle}>Waitlist is currently empty</Text>
            <Text style={styles.emptySub}>Walk-in queue entries will appear here.</Text>
          </View>
        ) : (
          waitlist.map((guest, index) => (
            <View key={guest.id} style={styles.card}>
              <View style={styles.queueNumber}><Text style={styles.queueText}>#{index + 1}</Text></View>
              <View style={styles.cardContent}>
                <Text style={styles.name}>{guest.name}</Text>
                <Text style={styles.details}>{guest.partySize} Guests • Arr: {guest.arrivedAt}</Text>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <TouchableOpacity style={styles.fab} onPress={() => Alert.alert('Add Walk-in', 'Walk-in queue form')}><Text style={styles.fabText}>+ Add Walk-in</Text></TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  topBar: { backgroundColor: Colors.white, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  tabs: { flexDirection: 'row', paddingHorizontal: 16, paddingTop: 12, marginBottom: 16, gap: 12 },
  activeTab: { paddingVertical: 8, paddingHorizontal: 16, backgroundColor: Colors.primary, borderRadius: 20 },
  activeTabText: { color: Colors.white, fontWeight: '700' },
  inactiveTab: { paddingVertical: 8, paddingHorizontal: 16, backgroundColor: Colors.backgroundAlt, borderRadius: 20 },
  inactiveTabText: { color: Colors.textSecondary, fontWeight: '600' },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 32 },
  stat: { alignItems: 'center' },
  statVal: { fontSize: 20, fontWeight: '800', color: Colors.text },
  statLbl: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  statDivider: { width: 1, backgroundColor: Colors.border, height: '80%', alignSelf: 'center' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 80, gap: 12 },
  card: { backgroundColor: Colors.white, borderRadius: 12, flexDirection: 'row', overflow: 'hidden', borderWidth: 1, borderColor: Colors.borderLight },
  queueNumber: { width: 48, backgroundColor: Colors.backgroundAlt, alignItems: 'center', justifyContent: 'center', borderRightWidth: 1, borderRightColor: Colors.borderLight },
  queueText: { fontSize: 16, fontWeight: '800', color: Colors.textLight },
  cardContent: { flex: 1, padding: 16 },
  name: { fontSize: 16, fontWeight: '700', color: Colors.text },
  details: { fontSize: 13, color: Colors.textSecondary, marginBottom: 12 },
  fab: { position: 'absolute', bottom: 24, right: 16, backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 100, elevation: 5 },
  fabText: { color: Colors.white, fontWeight: '700', fontSize: 16 },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 8, padding: 40 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
});
