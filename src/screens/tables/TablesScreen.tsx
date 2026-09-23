import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Rect } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { FilterChips } from '../../components/FilterChips';
import { ScreenProps, Table } from '../../types';
import { TableService } from '../../services/api';

const statusColor = (s: string) => {
  switch (s?.toLowerCase()) {
    case 'available': return Colors.success;
    case 'occupied': return Colors.primary;
    case 'reserved': return Colors.info;
    case 'cleaning': return Colors.warning;
    default: return Colors.error;
  }
};

const TableCard = ({
  table,
  onPress,
  onEdit,
  onDelete,
  onToggleStatus,
}: {
  table: Table;
  onPress: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleStatus: () => void;
}) => {
  const color = statusColor(table.status);
  return (
    <TouchableOpacity style={[styles.tableCard, { borderColor: color }]} onPress={onPress} activeOpacity={0.8}>
      <View style={styles.tableCardTop}>
        <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <Rect x="2" y="7" width="20" height="10" rx="2" stroke={color} strokeWidth="2" fill="none" />
          <Path d="M7 17v2M17 17v2" stroke={color} strokeWidth="2" strokeLinecap="round" />
        </Svg>
        <View style={[styles.statusDot, { backgroundColor: color }]} />
      </View>
      <Text style={styles.tableNum}>{table.number}</Text>
      <Text style={styles.tableSeats}>{table.seats} Seats</Text>
      <View style={[styles.statusPill, { backgroundColor: color + '20' }]}>
        <Text style={[styles.statusText, { color }]}>{table.status.toUpperCase()}</Text>
      </View>

      <View style={styles.cardActions}>
        <TouchableOpacity style={styles.iconBtn} onPress={onEdit}>
          <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke={Colors.primary} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.iconBtn, { backgroundColor: Colors.errorLight }]} onPress={onDelete}>
          <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <Path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke={Colors.error} strokeWidth="2" strokeLinecap="round" />
          </Svg>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.occupyBtn, { backgroundColor: color }]} onPress={onToggleStatus}>
          <Text style={styles.occupyText}>
            {table.status === 'available' ? 'OCCUPY' : 'FREE UP'}
          </Text>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

export const TablesScreen: React.FC<ScreenProps> = ({ activeTab, setActiveTab, navigate, restaurantUser }) => {
  const [filter, setFilter] = useState<string>('All');
  const filters = ['All', 'Available', 'Occupied'];
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const restId = restaurantUser?.id;

  const loadTables = async () => {
    if (!restId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const data = await TableService.getTables(restId);
      setTables(data);
    } catch (e) {
      console.error('Failed loading tables:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadTables();
  }, [restId]);

  const handleToggleStatus = async (table: Table) => {
    if (!restId) return;
    const newStatus = table.status === 'available' ? 'Occupied' : 'Available';
    const success = await TableService.updateTableStatus(restId, table.number, newStatus);
    if (success) {
      loadTables();
    } else {
      Alert.alert('Error', 'Failed to update table status on backend server.');
    }
  };

  const handleDeleteTable = (table: Table) => {
    if (!restId) return;
    Alert.alert('Delete Table', `Are you sure you want to remove Table ${table.number}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const success = await TableService.deleteTable(restId, table.number);
          if (success) {
            loadTables();
          } else {
            Alert.alert('Error', 'Failed to delete table from backend server.');
          }
        },
      },
    ]);
  };

  const filtered = tables.filter(t => filter === 'All' || t.status.toLowerCase() === filter.toLowerCase());
  const available = tables.filter(t => t.status === 'available').length;
  const occupied = tables.filter(t => t.status === 'occupied').length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="TABLES LAYOUT" notificationCount={0} />

      <View style={styles.topAddBar}>
        <TouchableOpacity style={styles.addTableBtn} onPress={() => navigate('AddTable')}>
          <Text style={styles.addTableBtnText}>+ ADD NEW TABLE</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsBar}>
        <View style={styles.stat}><Text style={styles.statNum}>{tables.length}</Text><Text style={styles.statLbl}>Total</Text></View>
        <View style={styles.statDivider} />
        <View style={styles.stat}><Text style={[styles.statNum, { color: Colors.success }]}>{available}</Text><Text style={styles.statLbl}>Available</Text></View>
        <View style={styles.statDivider} />
        <View style={styles.stat}><Text style={[styles.statNum, { color: Colors.primary }]}>{occupied}</Text><Text style={styles.statLbl}>Occupied</Text></View>
      </View>

      <View style={styles.filterBar}>
        <FilterChips options={filters} selected={filter} onSelect={setFilter} />
      </View>

      {isLoading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching tables from backend...</Text>
        </View>
      ) : tables.length === 0 ? (
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>No tables found for this restaurant.</Text>
          <TouchableOpacity style={styles.addBtnEmpty} onPress={() => navigate('AddTable')}>
            <Text style={styles.addBtnEmptyText}>+ ADD FIRST TABLE</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={i => i.id}
          numColumns={2}
          contentContainerStyle={styles.grid}
          columnWrapperStyle={styles.gridRow}
          renderItem={({ item }) => (
            <TableCard
              table={item}
              onPress={() => {}}
              onEdit={() => navigate('AddTable', { tableId: item.id })}
              onDelete={() => handleDeleteTable(item)}
              onToggleStatus={() => handleToggleStatus(item)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  topAddBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  addTableBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  addTableBtnText: { color: Colors.white, fontWeight: '800', fontSize: 14 },
  loaderBox: { flex: 1, padding: 40, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  emptyBox: { flex: 1, padding: 40, alignItems: 'center', justifyContent: 'center', gap: 16 },
  emptyText: { color: Colors.textSecondary, fontSize: 15, fontWeight: '600', textAlign: 'center' },
  addBtnEmpty: { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 10 },
  addBtnEmptyText: { color: Colors.white, fontWeight: '800', fontSize: 13 },
  statsBar: { flexDirection: 'row', backgroundColor: Colors.white, padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.border, justifyContent: 'space-around' },
  stat: { alignItems: 'center' },
  statNum: { fontSize: 22, fontWeight: '900', color: Colors.text },
  statLbl: { fontSize: 12, color: Colors.textSecondary, fontWeight: '500' },
  statDivider: { width: 1, backgroundColor: Colors.border },
  filterBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  grid: { padding: 12, paddingBottom: 32 },
  gridRow: { gap: 12, marginBottom: 12 },
  tableCard: { flex: 1, backgroundColor: Colors.white, borderRadius: 14, padding: 14, borderWidth: 1.5, minHeight: 160 },
  tableCardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  tableNum: { fontSize: 22, fontWeight: '900', color: Colors.text, marginBottom: 2 },
  tableSeats: { fontSize: 12, color: Colors.textSecondary, marginBottom: 8 },
  statusPill: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start', marginBottom: 4 },
  statusText: { fontSize: 10, fontWeight: '800' },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  iconBtn: { width: 30, height: 30, borderRadius: 8, backgroundColor: Colors.background, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: Colors.border },
  occupyBtn: { flex: 1, borderRadius: 8, height: 30, alignItems: 'center', justifyContent: 'center' },
  occupyText: { color: Colors.white, fontSize: 10, fontWeight: '800' },
});
