import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { FilterChips } from '../../components/FilterChips';
import { ScreenProps, Reservation } from '../../types';

const ReservationCard = ({ item, onEdit }: { item: Reservation, onEdit: () => void }) => {
  return (
    <View style={styles.card}>
      <View style={styles.cardTop}>
        <View style={styles.timeBox}>
          <Text style={styles.timeText}>{item.time}</Text>
          <Text style={styles.dateText}>{item.date}</Text>
        </View>
        <View style={styles.infoBox}>
          <Text style={styles.nameText}>{item.guestName}</Text>
          <Text style={styles.phoneText}>{item.phone}</Text>
          <View style={styles.detailsRow}>
            <View style={styles.detailPill}>
              <Text style={styles.detailText}>👤 {item.partySize} Guests</Text>
            </View>
            <View style={styles.detailPill}>
              <Text style={styles.detailText}>🪑 {item.tableNumber || 'Auto Assign'}</Text>
            </View>
          </View>
        </View>
      </View>

      {item.notes && (
        <View style={styles.notesBox}>
          <Text style={styles.notesText}>Note: {item.notes}</Text>
        </View>
      )}

      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.editBtn} onPress={onEdit}>
          <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke={Colors.primary} strokeWidth="2" strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>
      </View>
    </View>
  );
};

export const ReservationsScreen: React.FC<ScreenProps> = ({ goBack }) => {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState('Upcoming');
  const filters = ['Upcoming', 'Pending', 'Seated', 'Completed'];
  const [reservations] = useState<Reservation[]>([]);

  const filtered = reservations.filter(r => {
    if (filter === 'Upcoming') return r.status === 'confirmed' || r.status === 'pending';
    return r.status.toLowerCase() === filter.toLowerCase();
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="RESERVATIONS" showBack onBack={goBack} />

      <View style={styles.topBar}>
        <FilterChips options={filters} selected={filter} onSelect={setFilter} />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        contentContainerStyle={[styles.list, filtered.length === 0 && { flex: 1 }]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>📅</Text>
            <Text style={styles.emptyTitle}>No reservations found</Text>
            <Text style={styles.emptySub}>Table reservations submitted by guests will be listed here.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ReservationCard
            item={item}
            onEdit={() => Alert.alert('Edit Reservation', 'Edit form')}
          />
        )}
      />

      <TouchableOpacity
        style={[styles.fab, { bottom: Math.max(insets.bottom, 24) + 16 }]}
        onPress={() => Alert.alert('New Reservation', 'Feature coming soon')}
      >
        <Text style={styles.fabText}>+ NEW RESERVATION</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  topBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  list: { padding: 16, gap: 14, paddingBottom: 100 },
  card: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border },
  cardTop: { flexDirection: 'row', gap: 16 },
  timeBox: { alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.primaryLight, padding: 12, borderRadius: 10, minWidth: 80 },
  timeText: { fontSize: 16, fontWeight: '900', color: Colors.primary },
  dateText: { fontSize: 11, color: Colors.primaryDark, marginTop: 4, fontWeight: '600' },
  infoBox: { flex: 1, justifyContent: 'center' },
  nameText: { fontSize: 16, fontWeight: '800', color: Colors.text, marginBottom: 2 },
  phoneText: { fontSize: 12, color: Colors.textSecondary, marginBottom: 8 },
  detailsRow: { flexDirection: 'row', gap: 8 },
  detailPill: { backgroundColor: Colors.background, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: Colors.borderLight },
  detailText: { fontSize: 11, fontWeight: '600', color: Colors.text },
  notesBox: { backgroundColor: Colors.warningLight, padding: 10, borderRadius: 8, marginTop: 12 },
  notesText: { fontSize: 12, color: Colors.warning, fontWeight: '600' },
  cardActions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', marginTop: 16, gap: 10 },
  editBtn: { width: 34, height: 34, borderRadius: 8, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  fab: { position: 'absolute', bottom: 30, right: 16, backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 100, elevation: 4 },
  fabText: { color: Colors.white, fontWeight: '900', fontSize: 14 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 40 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
});
