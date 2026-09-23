import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, Order, Table } from '../../types';
import { OrderService, TableService } from '../../services/api';
import { initSocket, playOrderAlertSound } from '../../services/socket';

import { RevenueChart } from '../../components/RevenueChart';

const StatTile = ({ title, value, unit, change, badgeColor, icon, subtitle }: {
  title: string; value: string; unit?: string; change?: string;
  badgeColor?: string; icon: string; subtitle?: string;
}) => (
  <View style={styles.tile}>
    <View style={styles.tileTop}>
      <Text style={styles.tileTitle}>{title}</Text>
      <Text style={{ fontSize: 18 }}>{icon}</Text>
    </View>
    <View style={styles.tileMiddle}>
      <Text style={styles.tileValue}>{value}</Text>
      {unit && <Text style={styles.tileUnit}> {unit}</Text>}
    </View>
    {subtitle ? (
      <Text style={styles.tileSubtitle}>{subtitle}</Text>
    ) : change ? (
      <View style={[styles.badge, { backgroundColor: badgeColor || Colors.successLight }]}>
        <Text style={[styles.badgeText, { color: badgeColor ? Colors.white : Colors.success }]}>{change}</Text>
      </View>
    ) : null}
  </View>
);

export const DashboardScreen: React.FC<ScreenProps> = ({ activeTab, setActiveTab, navigate, restaurantUser, setOrdersBadge }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const restId = restaurantUser?.id;

  const loadDashboardData = async () => {
    if (!restId) {
      setIsLoading(false);
      return;
    }
    try {
      const [fetchedOrders, fetchedTables] = await Promise.all([
        OrderService.getOrders(undefined, restId),
        TableService.getTables(restId),
      ]);
      setOrders(Array.isArray(fetchedOrders) ? fetchedOrders : []);
      setTables(Array.isArray(fetchedTables) ? fetchedTables : []);
    } catch (e) {
      console.error('Error fetching dashboard data:', e);
      setOrders([]);
      setTables([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();

    if (!restId) return;
    const socket = initSocket();
    if (!socket.connected) socket.connect();
    socket.emit('join-restaurant', restId);

    const handleNewOrder = (data: any) => {
      console.log('Socket new order placed received on Dashboard:', data);
      playOrderAlertSound();
      loadDashboardData();
    };

    const handleOrderUpdate = (data: any) => {
      console.log('Socket order update received on Dashboard:', data);
      loadDashboardData();
    };

    const handleTableUpdate = (tableData: any) => {
      console.log('Table socket update on Dashboard:', tableData);
      loadDashboardData();
    };

    socket.on('order-placed', handleNewOrder);
    socket.on('order-status-sync', handleOrderUpdate);
    socket.on('order-status-updated', handleOrderUpdate);
    socket.on('order-cancelled', handleOrderUpdate);
    socket.on('order-declined', handleOrderUpdate);
    socket.on('new-notification', handleOrderUpdate);
    socket.on('table-updated', handleTableUpdate);

    return () => {
      socket.off('order-placed', handleNewOrder);
      socket.off('order-status-sync', handleOrderUpdate);
      socket.off('order-status-updated', handleOrderUpdate);
      socket.off('order-cancelled', handleOrderUpdate);
      socket.off('order-declined', handleOrderUpdate);
      socket.off('new-notification', handleOrderUpdate);
      socket.off('table-updated', handleTableUpdate);
    };
  }, [restId]);

  const uniqueOrdersMap = new Map<string, Order>();
  orders.forEach(o => {
    if (o.id) uniqueOrdersMap.set(o.id, o);
  });
  const uniqueOrders = Array.from(uniqueOrdersMap.values());

  const settledOrders = uniqueOrders.filter(o => o.status === 'completed');
  const revenue = uniqueOrders.reduce((sum, o) => sum + (o.total || 0), 0);
  const occupiedTables = tables.filter(t => (t.status as string) === 'Occupied' || t.status === 'occupied').length;
  const occupancyRate = tables.length > 0 ? Math.round((occupiedTables / tables.length) * 100) : 0;
  const averageTicket = uniqueOrders.length > 0 ? Math.round(revenue / uniqueOrders.length) : 0;

  const incomingOrders = uniqueOrders.filter(o => o.status !== 'completed' && o.status !== 'cancelled');
  const newOrdersCount = uniqueOrders.filter(o => o.status === 'new' || (o.rawStatus || '').toLowerCase().includes('settlement')).length;

  useEffect(() => {
    if (setOrdersBadge) {
      setOrdersBadge(newOrdersCount);
    }
  }, [newOrdersCount, setOrdersBadge]);

  const handleQuickSettle = async (orderId: string) => {
    const success = await OrderService.updateOrderStatus(orderId, 'completed');
    if (success) {
      loadDashboardData();
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader
        restaurantName={restaurantUser?.name || 'WAITINGER PARTNER'}
        branch={restaurantUser?.location || 'Main Branch'}
        isOpen={true}
        notificationCount={newOrdersCount}
        onNotificationPress={() => navigate('Notifications')}
      />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Live Metrics Grid */}
        <View style={styles.grid}>
          <StatTile title="TOTAL REVENUE" value={`₹${revenue.toFixed(0)}`} icon="💰" subtitle="Live settled total" />
          <StatTile title="ORDERS" value={`${orders.length}`} icon="📋" subtitle="Total incoming tickets" />
          <StatTile title="OCCUPANCY" value={`${occupancyRate}%`} icon="🪑" subtitle={`${occupiedTables}/${tables.length} occupied`} />
          <StatTile title="AVG CHECK" value={`₹${averageTicket}`} icon="🎫" subtitle="Average check per ticket" />
        </View>

        {/* Revenue Trend Chart */}
        <RevenueChart amount={revenue} growthPercent={15.4} />

        {/* Section Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>LIVE INCOMING ORDERS</Text>
          <TouchableOpacity onPress={() => navigate('Orders')}>
            <Text style={styles.seeAllText}>View All ({orders.length}) →</Text>
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Fetching live metrics from backend...</Text>
          </View>
        ) : incomingOrders.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyIcon}>🎫</Text>
            <Text style={styles.emptyTitle}>No active incoming tickets</Text>
            <Text style={styles.emptySub}>Incoming customer orders will trigger live chimes & update here.</Text>
          </View>
        ) : (
          <FlatList
            data={incomingOrders.slice(0, 5)}
            keyExtractor={i => i.id}
            scrollEnabled={false}
            renderItem={({ item }) => {
              const isCashReq = (item.rawStatus || '').toLowerCase().includes('settlement') || (item.rawStatus || '').toLowerCase().includes('payment') || item.status === 'ready';

              return (
                <TouchableOpacity
                  style={[styles.orderCard, isCashReq && styles.cardCashHighlight]}
                  onPress={() => navigate('OrderDetails', { orderId: item.id })}
                  activeOpacity={0.85}
                >
                  <View style={styles.orderTop}>
                    <View>
                      <Text style={styles.orderNo}>{item.orderNumber}</Text>
                      <Text style={styles.customerName}>{item.customerName || 'Guest'}</Text>
                    </View>
                    <View style={[styles.statusBadge, isCashReq ? styles.badgeCash : item.status === 'new' ? styles.badgeNew : styles.badgePrep]}>
                      <Text style={[styles.statusText, isCashReq ? styles.statusTextCash : item.status === 'new' ? styles.statusTextNew : styles.statusTextPrep]}>
                        {isCashReq ? '💵 PAY CASH REQUEST' : item.status.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  {isCashReq && (
                    <View style={styles.cashAlertBox}>
                      <Text style={styles.cashAlertText}>💳 Customer requested cash / bill settlement (₹{(item.total || 0).toFixed(2)})</Text>
                    </View>
                  )}

                  <View style={styles.orderBottom}>
                    <Text style={styles.itemSummary}>{(item.items || []).length} items • {item.tableNumber}</Text>
                    {isCashReq ? (
                      <TouchableOpacity style={styles.quickSettleBtn} onPress={() => handleQuickSettle(item.id)}>
                        <Text style={styles.quickSettleText}>SETTLE (₹{(item.total || 0).toFixed(0)})</Text>
                      </TouchableOpacity>
                    ) : (
                      <Text style={styles.totalPrice}>₹{(item.total || 0).toFixed(2)}</Text>
                    )}
                  </View>
                </TouchableOpacity>
              );
            }}
          />
        )}

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32, gap: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: { width: '48%', backgroundColor: Colors.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: Colors.border, gap: 6 },
  tileTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  tileTitle: { fontSize: 10, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 0.8 },
  tileMiddle: { flexDirection: 'row', alignItems: 'baseline' },
  tileValue: { fontSize: 20, fontWeight: '900', color: Colors.text },
  tileUnit: { fontSize: 11, color: Colors.textSecondary },
  tileSubtitle: { fontSize: 10, color: Colors.textSecondary, marginTop: 2 },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2, alignSelf: 'flex-start' },
  badgeText: { fontSize: 10, fontWeight: '800' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1 },
  seeAllText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  loaderBox: { padding: 30, alignItems: 'center', justifyContent: 'center', gap: 10, minHeight: 200 },
  loadingText: { color: Colors.textSecondary, fontSize: 13, fontWeight: '600' },
  emptyCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 24, alignItems: 'center', borderWidth: 1, borderColor: Colors.border, gap: 6 },
  emptyIcon: { fontSize: 36 },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center' },
  orderCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: Colors.border, marginBottom: 10 },
  cardCashHighlight: { borderColor: Colors.success, borderWidth: 1.5, backgroundColor: Colors.successLight + '15' },
  orderTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 },
  orderNo: { fontSize: 14, fontWeight: '800', color: Colors.text },
  customerName: { fontSize: 12, color: Colors.textSecondary },
  statusBadge: { borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  badgeNew: { backgroundColor: Colors.errorLight },
  badgePrep: { backgroundColor: Colors.warningLight },
  badgeCash: { backgroundColor: Colors.successLight },
  statusText: { fontSize: 10, fontWeight: '800' },
  statusTextNew: { color: Colors.error },
  statusTextPrep: { color: Colors.warning },
  statusTextCash: { color: Colors.success },
  cashAlertBox: { backgroundColor: Colors.successLight, borderRadius: 8, padding: 8, marginVertical: 6, borderWidth: 1, borderColor: Colors.success + '30' },
  cashAlertText: { fontSize: 11, fontWeight: '800', color: Colors.success, textAlign: 'center' },
  orderBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  itemSummary: { fontSize: 12, color: Colors.textSecondary },
  totalPrice: { fontSize: 15, fontWeight: '900', color: Colors.primary },
  quickSettleBtn: { backgroundColor: Colors.success, borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  quickSettleText: { color: Colors.white, fontSize: 11, fontWeight: '800' },
});
