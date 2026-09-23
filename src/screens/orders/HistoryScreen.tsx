import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { FilterChips } from '../../components/FilterChips';
import { ScreenProps, Order } from '../../types';
import { OrderService } from '../../services/api';

const HistoryCard = ({ order, onView }: { order: Order; onView: () => void }) => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <View>
        <View style={styles.orderNoRow}>
          <Text style={styles.orderNo}>{order.orderNumber}</Text>
          <Text style={styles.customerName}> ({order.customerName || 'Guest Diner'})</Text>
        </View>
        <Text style={styles.orderMeta}>
          {order.type === 'takeaway' ? 'Takeaway Order' : `Dine-In, ${order.tableNumber}`}
        </Text>
      </View>
      <View style={styles.settledBadge}>
        <Text style={styles.settledText}>{order.status.toUpperCase()}</Text>
      </View>
    </View>

    <View style={styles.divider} />

    {order.items.map((item, idx) => (
      <View key={item.id || `${idx}`} style={styles.itemRow}>
        <Text style={styles.itemName}>{item.quantity}x {item.name}</Text>
        <Text style={styles.itemPrice}>₹{(item.price * item.quantity).toFixed(2)}</Text>
      </View>
    ))}

    <View style={styles.divider} />

    <View style={styles.totalRow}>
      <Text style={styles.totalLabel}>TOTAL</Text>
      <Text style={styles.totalValue}>₹{order.total.toFixed(2)}</Text>
    </View>

    <View style={styles.actionsRow}>
      <TouchableOpacity style={styles.actionBtn} onPress={onView}>
        <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <Path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 9a3 3 0 100 6 3 3 0 000-6z" stroke={Colors.primary} strokeWidth="2" />
        </Svg>
        <Text style={styles.actionText}>View Details</Text>
      </TouchableOpacity>
    </View>
  </View>
);

export const HistoryScreen: React.FC<ScreenProps> = ({ activeTab, setActiveTab, navigate, goBack, restaurantUser }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All');
  const filters = ['All', 'Completed', 'Cancelled'];
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const restId = restaurantUser?.id;

  useEffect(() => {
    let isMounted = true;
    const loadHistory = async () => {
      if (!restId) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const fetched = await OrderService.getOrders(undefined, restId);
        if (isMounted) setOrders(fetched);
      } catch (e) {
        console.error('Error fetching order history:', e);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    loadHistory();
    return () => { isMounted = false; };
  }, [restId]);

  const handleExportHistory = () => {
    const completedOrders = orders.filter(o => o.status === 'completed' || (o.rawStatus || '').toLowerCase() === 'completed');
    Alert.alert(
      '📥 Export History Records',
      `Found ${completedOrders.length} completed tickets for ${restaurantUser?.name || 'Restaurant'}.\n\nRecords ready for audit download.`,
      [{ text: 'Close' }]
    );
  };

  const uniqueOrdersMap = new Map<string, Order>();
  orders.forEach(o => {
    if (o.id) uniqueOrdersMap.set(o.id, o);
  });
  const uniqueOrders = Array.from(uniqueOrdersMap.values());

  const filteredOrders = uniqueOrders.filter(o => {
    const matchesSearch =
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      (o.customerName || '').toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;

    if (filter === 'Completed') return o.status === 'completed';
    if (filter === 'Cancelled') return o.status === 'cancelled';
    return true;
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="ORDER HISTORY" showBack onBack={goBack} />

      <View style={styles.exportBar}>
        <TouchableOpacity style={styles.exportBtn} onPress={handleExportHistory}>
          <Text style={styles.exportBtnText}>📥 EXPORT HISTORY (JSON)</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.topBar}>
        <View style={styles.searchRow}>
          <Svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
            <Path d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" stroke={Colors.textLight} strokeWidth="2" strokeLinecap="round" />
          </Svg>
          <TextInput
            style={styles.searchInput}
            placeholder="Search history by order ID or diner name..."
            placeholderTextColor={Colors.textLight}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <FilterChips options={filters} selected={filter} onSelect={setFilter} />
      </View>

      {isLoading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching order history from backend...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredOrders}
          keyExtractor={i => i.id}
          contentContainerStyle={[styles.list, filteredOrders.length === 0 && { flex: 1 }]}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyTitle}>No orders matching filter</Text>
            </View>
          }
          renderItem={({ item }) => (
            <HistoryCard order={item} onView={() => navigate('OrderDetails', { orderId: item.id })} />
          )}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  exportBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingTop: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  exportBtn: { backgroundColor: Colors.primaryLight, borderRadius: 10, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: Colors.primary + '30' },
  exportBtnText: { color: Colors.primary, fontWeight: '800', fontSize: 12, letterSpacing: 0.5 },
  topBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.background, borderRadius: 10, paddingHorizontal: 12, height: 42, marginBottom: 10, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: 13, color: Colors.text },
  loaderBox: { flex: 1, padding: 40, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  list: { padding: 16, paddingBottom: 32, gap: 12 },
  card: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  orderNoRow: { flexDirection: 'row', alignItems: 'center' },
  orderNo: { fontSize: 15, fontWeight: '900', color: Colors.text },
  customerName: { fontSize: 13, color: Colors.textSecondary },
  orderMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 4 },
  settledBadge: { backgroundColor: Colors.successLight, borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  settledText: { fontSize: 10, fontWeight: '800', color: Colors.success },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 10 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  itemName: { fontSize: 13, color: Colors.textSecondary },
  itemPrice: { fontSize: 13, color: Colors.text, fontWeight: '600' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  totalValue: { fontSize: 17, fontWeight: '900', color: Colors.primary },
  actionsRow: { flexDirection: 'row', gap: 12, marginTop: 14 },
  actionBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 },
  actionText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
});
