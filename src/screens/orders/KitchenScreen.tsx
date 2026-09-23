import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { FilterChips } from '../../components/FilterChips';
import { ScreenProps, Order } from '../../types';
import { OrderService } from '../../services/api';
import { CookingTimerProgressBar } from '../../components/CookingTimerProgressBar';
import { initSocket, playOrderAlertSound } from '../../services/socket';

const KitchenTicket = ({
  order,
  onMarkReady,
  onSettle,
}: {
  order: Order;
  onMarkReady: () => void;
  onSettle: () => void;
}) => {
  const isPreparing = order.status === 'preparing' || order.status === 'accepted';
  const isReady = order.status === 'ready';

  return (
    <View style={styles.ticket}>
      <View style={styles.ticketHeader}>
        <View>
          <Text style={styles.ticketNo}>{order.orderNumber}</Text>
          <Text style={styles.ticketTable}>{order.tableNumber}</Text>
        </View>
        <View style={styles.timerBox}>
          <Text style={styles.timerVal}>{order.status.toUpperCase()}</Text>
          <Text style={styles.timerLabel}>Status</Text>
        </View>
      </View>

      {/* Embedded Live Kitchen Cooking Progress Bar */}
      {isPreparing && <CookingTimerProgressBar order={order} />}

      <View style={styles.itemsBox}>
        <Text style={styles.itemCount}>{order.items.length} ITEMS</Text>
        {order.items.map((item, idx) => (
          <View key={item.id || `${idx}`} style={styles.itemRow}>
            <View style={styles.qtyBox}><Text style={styles.qtyText}>×{item.quantity}</Text></View>
            <Text style={styles.itemName}>{item.name}</Text>
          </View>
        ))}
      </View>

      <View style={styles.ticketFooter}>
        <Text style={styles.placedAt}>{order.placedAt}</Text>

        {isPreparing && (
          <TouchableOpacity style={styles.actionBtn} onPress={onMarkReady}>
            <Text style={styles.actionText}>MARK READY</Text>
          </TouchableOpacity>
        )}

        {isReady && (
          <TouchableOpacity style={[styles.actionBtn, { backgroundColor: Colors.success }]} onPress={onSettle}>
            <Text style={styles.actionText}>COMPLETE & SETTLE</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const EmptyKitchen = () => (
  <View style={styles.empty}>
    <Text style={styles.emptyIcon}>🍳</Text>
    <Text style={styles.emptyTitle}>No active kitchen preparations</Text>
    <Text style={styles.emptySub}>Kitchen preparation tickets will show real-time progress bars here.</Text>
  </View>
);

export const KitchenScreen: React.FC<ScreenProps> = ({ activeTab, setActiveTab, goBack, restaurantUser }) => {
  const [filter, setFilter] = useState('Cooking');
  const filters = ['Cooking', 'Preparing', 'Ready', 'Served'];
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const restId = restaurantUser?.id;

  const loadOrders = async () => {
    if (!restId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const fetched = await OrderService.getOrders(undefined, restId);
      setOrders(fetched);
    } catch (e) {
      console.error('Error loading kitchen orders:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();

    if (!restId) return;
    const socket = initSocket();
    if (!socket.connected) socket.connect();
    socket.emit('join-restaurant', restId);

    const handleNewOrder = (data: any) => {
      console.log('Kitchen received new order:', data);
      playOrderAlertSound();
      loadOrders();
    };

    const handleSync = (data?: any) => {
      console.log('Kitchen received order update:', data);
      loadOrders();
    };

    socket.on('order-placed', handleNewOrder);
    socket.on('order-status-sync', handleSync);
    socket.on('order-status-updated', handleSync);
    socket.on('order-cancelled', handleSync);
    socket.on('order-declined', handleSync);
    socket.on('pickup-confirmed', handleSync);

    return () => {
      socket.off('order-placed', handleNewOrder);
      socket.off('order-status-sync', handleSync);
      socket.off('order-status-updated', handleSync);
      socket.off('order-cancelled', handleSync);
      socket.off('order-declined', handleSync);
      socket.off('pickup-confirmed', handleSync);
    };
  }, [restId]);

  const handleMarkReady = async (orderId: string) => {
    const success = await OrderService.updateOrderStatus(orderId, 'ready');
    if (success) {
      loadOrders();
    } else {
      Alert.alert('Error', 'Failed to mark order ready on backend.');
    }
  };

  const handleSettle = async (orderId: string) => {
    const success = await OrderService.updateOrderStatus(orderId, 'completed');
    if (success) {
      loadOrders();
    } else {
      Alert.alert('Error', 'Failed to complete order on backend.');
    }
  };

  const uniqueOrdersMap = new Map<string, Order>();
  orders.forEach(o => {
    if (o.id) uniqueOrdersMap.set(o.id, o);
  });
  const uniqueOrders = Array.from(uniqueOrdersMap.values());

  const kitchenOrders = uniqueOrders.filter(o => {
    if (filter === 'Cooking') return o.status === 'preparing' || o.status === 'accepted';
    if (filter === 'Preparing') return o.status === 'new' || o.status === 'accepted';
    if (filter === 'Ready') return o.status === 'ready';
    if (filter === 'Served') return o.status === 'served' || o.status === 'completed';
    return false;
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="COOKING / ACTIVE ORDERS" showBack onBack={goBack} />
      <View style={styles.filterBar}>
        <FilterChips options={filters} selected={filter} onSelect={setFilter} />
      </View>

      {isLoading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching kitchen tickets from backend...</Text>
        </View>
      ) : (
        <FlatList
          data={kitchenOrders}
          keyExtractor={i => i.id}
          contentContainerStyle={[styles.list, kitchenOrders.length === 0 && { flex: 1 }]}
          ListEmptyComponent={<EmptyKitchen />}
          renderItem={({ item }) => (
            <KitchenTicket
              order={item}
              onMarkReady={() => handleMarkReady(item.id)}
              onSettle={() => handleSettle(item.id)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  filterBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  loaderBox: { flex: 1, padding: 40, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  list: { padding: 16, paddingBottom: 32, gap: 14 },
  ticket: { backgroundColor: Colors.warmCard, borderRadius: 16, padding: 16, borderWidth: 1.5, borderColor: Colors.border },
  ticketHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  ticketNo: { fontSize: 17, fontWeight: '900', color: Colors.text },
  ticketTable: { fontSize: 12, fontWeight: '700', color: Colors.primary, marginTop: 2 },
  timerBox: { backgroundColor: Colors.white, borderRadius: 10, padding: 8, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  timerVal: { fontSize: 12, fontWeight: '900', color: Colors.warning },
  timerLabel: { fontSize: 10, color: Colors.textSecondary, fontWeight: '500' },
  itemsBox: { backgroundColor: Colors.white, borderRadius: 10, padding: 12, marginTop: 12, marginBottom: 14, borderWidth: 1, borderColor: Colors.borderLight },
  itemCount: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 0.8, marginBottom: 8 },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 6 },
  qtyBox: { backgroundColor: Colors.primaryLight, borderRadius: 6, width: 30, height: 24, alignItems: 'center', justifyContent: 'center' },
  qtyText: { fontSize: 12, fontWeight: '800', color: Colors.primary },
  itemName: { fontSize: 14, color: Colors.text, fontWeight: '600' },
  ticketFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  placedAt: { fontSize: 12, color: Colors.textSecondary },
  actionBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 10 },
  actionText: { color: Colors.white, fontWeight: '800', fontSize: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10, padding: 40 },
  emptyIcon: { fontSize: 52, marginBottom: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  emptySub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
});
