import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { FilterChips } from '../../components/FilterChips';
import { ScreenProps, Order } from '../../types';
import { OrderService, DeliveryPartnerService } from '../../services/api';
import { initSocket, playOrderAlertSound } from '../../services/socket';
import { PrepTimeModal } from '../../components/PrepTimeModal';
import { CookingTimerProgressBar } from '../../components/CookingTimerProgressBar';

const EmptyOrders = () => (
  <View style={styles.empty}>
    <Text style={styles.emptyIcon}>🎫</Text>
    <Text style={styles.emptyTitle}>No active incoming orders</Text>
    <Text style={styles.emptySub}>New order requests from customers will appear here live with sound alerts.</Text>
  </View>
);

const OrderCard = ({
  order,
  onView,
  onAccept,
  onDecline,
  onMarkReady,
  onSettle,
  onAssignRider,
  onNotReceived,
}: {
  order: Order;
  onView: () => void;
  onAccept: () => void;
  onDecline: () => void;
  onMarkReady: () => void;
  onSettle: () => void;
  onAssignRider: () => void;
  onNotReceived: () => void;
}) => {
  const isCashRequested =
    (order.rawStatus || '').toLowerCase().includes('settlement') ||
    (order.rawStatus || '').toLowerCase().includes('payment') ||
    (order.rawStatus || '').toLowerCase().includes('cash');

  const isNew = order.status === 'new' && !isCashRequested;
  const isPreparing = (order.status === 'preparing' || order.status === 'accepted') && !isCashRequested;
  const isReady = order.status === 'ready' || isCashRequested;
  const isOnlineOrder =
    order.diningMode === 'delivery' ||
    order.type === 'takeaway' ||
    (order.rawStatus || '').toLowerCase().includes('delivery') ||
    (order.tableNumber || '').toLowerCase().includes('delivery');
  const isRiderAssigned =
    !!order.riderName ||
    (order.rawStatus || '').toLowerCase().includes('assigned') ||
    (order.rawStatus || '').toLowerCase().includes('out for delivery');

  return (
    <View style={[styles.card, isCashRequested ? styles.cardCash : isNew ? styles.cardNew : null]}>
      <View style={styles.cardTop}>
        <View>
          <Text style={styles.orderNo}>ORDER {order.orderNumber}</Text>
          <Text style={styles.customerName}>{order.customerName || 'Guest Diner'}</Text>
        </View>
        <View style={styles.tableTag}>
          <Text style={styles.tableTagText}>{order.tableNumber}</Text>
          <Text style={styles.seatsText}>{order.type.toUpperCase()}</Text>
        </View>
      </View>

      {/* Delivery Address Banner */}
      {isOnlineOrder && (
        <View style={styles.deliveryAddressBanner}>
          <Text style={styles.deliveryAddressBannerLabel}>📍 DELIVERY LOCATION:</Text>
          <Text style={styles.deliveryAddressBannerText}>
            {order.deliveryAddress || 'Customer Delivery Location (Online Order)'}
          </Text>
        </View>
      )}

      {/* Embedded Cash Settlement Banner */}
      {isCashRequested && (
        <View style={styles.cashAlertBanner}>
          <Text style={styles.cashAlertBannerText}>💵 CUSTOMER REQUESTED CASH PAYMENT: ₹{(order.total || 0).toFixed(2)}</Text>
        </View>
      )}

      {/* Rider Assignment Banner */}
      {isRiderAssigned && (
        <View style={styles.riderAssignedBanner}>
          <Text style={styles.riderAssignedBannerText}>🛵 RIDER ASSIGNED: {order.riderName || 'Delivery Partner'}</Text>
        </View>
      )}

      {/* Embedded Live Kitchen Cooking Progress Bar */}
      {isPreparing && <CookingTimerProgressBar order={order} />}

      <View style={styles.divider} />

      <Text style={styles.itemsCount}>{(order.items || []).length} Items</Text>
      {(order.items || []).map((item, idx) => (
        <Text key={item.id || `${idx}`} style={styles.itemLine}>
          • {item.name} × {item.quantity} <Text style={styles.itemPrice}>₹{item.price}</Text>
        </Text>
      ))}

      <View style={styles.divider} />

      <View style={styles.cardBottom}>
        <Text style={styles.total}>₹{(order.total || 0).toFixed(2)}</Text>
        <View style={styles.actions}>
          {isNew && (
            <>
              <TouchableOpacity style={styles.declineBtn} onPress={onDecline}>
                <Text style={styles.declineText}>DECLINE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.acceptBtn} onPress={onAccept}>
                <Text style={styles.acceptText}>ACCEPT</Text>
              </TouchableOpacity>
            </>
          )}

          {isPreparing && (
            <>
              <TouchableOpacity style={styles.readyBtn} onPress={onMarkReady}>
                <Text style={styles.readyText}>MARK READY</Text>
              </TouchableOpacity>

              {isOnlineOrder && (
                <TouchableOpacity style={styles.riderBtn} onPress={onAssignRider}>
                  <Text style={styles.riderBtnText}>🛵 {isRiderAssigned ? 'RE-ASSIGN RIDER' : 'RIDER'}</Text>
                </TouchableOpacity>
              )}
            </>
          )}

          {isReady && (
            <>
              <TouchableOpacity style={[styles.settleBtn, isCashRequested && styles.settleBtnHighlight]} onPress={onSettle}>
                <Text style={styles.settleText}>{isCashRequested ? 'SETTLE CASH' : (order.rawStatus || '').toLowerCase().includes('delivered') ? 'MARK COMPLETE' : 'SETTLE ORDER'}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.settleBtn, { backgroundColor: '#DC2626' }]}
                onPress={onNotReceived}
              >
                <Text style={styles.settleText}> NOT RCV'D</Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity style={styles.viewBtn} onPress={onView}>
            <Text style={styles.viewText}>VIEW</Text>
          </TouchableOpacity>
        </View>
      </View>

      {isCashRequested ? (
        <View style={styles.cashBadge}>
          <Text style={styles.cashBadgeText}>💵 CASH REQUEST</Text>
        </View>
      ) : isNew ? (
        <View style={styles.newBadge}>
          <Text style={styles.newBadgeText}>NEW ORDER</Text>
        </View>
      ) : null}

    </View>
  );
};

export const OrdersScreen: React.FC<ScreenProps> = ({ activeTab, setActiveTab, navigate, restaurantUser, params }) => {
  const [filter, setFilter] = useState('All');
  const filters = ['All', 'New', 'Preparing', 'Cash / Ready'];
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedOrderForAccept, setSelectedOrderForAccept] = useState<Order | null>(null);

  // QR Scanner integration — when navigated from QRScannerScreen with a scanned table
  const scannedTableId = params?.scannedTableId;
  const scannedTableNumber = params?.scannedTableNumber;
  const [tableFilter, setTableFilter] = useState<string | null>(
    scannedTableNumber ? (scannedTableNumber.toLowerCase().startsWith('table') ? scannedTableNumber : `Table ${scannedTableNumber}`) : null
  );

  // Delivery Partner Assignment State
  const [selectedOrderForRider, setSelectedOrderForRider] = useState<Order | null>(null);
  const [ridersList, setRidersList] = useState<any[]>([]);
  const [isAssigning, setIsAssigning] = useState<boolean>(false);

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
      console.error('Error loading orders:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();

    if (!restId) return;

    const socket = initSocket();
    if (!socket.connected) {
      socket.connect();
    }

    socket.emit('join-restaurant', restId);

    const handleOrderPlaced = (newOrderData: any) => {
      console.log('Socket: new order placed event received:', newOrderData);
      playOrderAlertSound();
      loadOrders();
    };

    const handleOrderStatusSync = (data?: any) => {
      console.log('Socket: order status update received:', data);
      loadOrders();
    };

    const handleTableUpdate = (data?: any) => {
      console.log('Socket: table update received:', data);
      loadOrders();
    };

    socket.on('order-placed', handleOrderPlaced);
    socket.on('order-status-sync', handleOrderStatusSync);
    socket.on('order-status-updated', handleOrderStatusSync);
    socket.on('order-cancelled', handleOrderStatusSync);
    socket.on('order-declined', handleOrderStatusSync);
    socket.on('pickup-confirmed', handleOrderStatusSync);
    socket.on('rider-arrived-pickup', handleOrderStatusSync);
    socket.on('new-notification', handleOrderStatusSync);
    socket.on('table-updated', handleTableUpdate);

    return () => {
      socket.off('order-placed', handleOrderPlaced);
      socket.off('order-status-sync', handleOrderStatusSync);
      socket.off('order-status-updated', handleOrderStatusSync);
      socket.off('order-cancelled', handleOrderStatusSync);
      socket.off('order-declined', handleOrderStatusSync);
      socket.off('pickup-confirmed', handleOrderStatusSync);
      socket.off('rider-arrived-pickup', handleOrderStatusSync);
      socket.off('new-notification', handleOrderStatusSync);
      socket.off('table-updated', handleTableUpdate);
    };
  }, [restId]);

  const handleOpenRiderModal = async (order: Order) => {
    if (!restId) return;
    setSelectedOrderForRider(order);
    try {
      const list = await DeliveryPartnerService.getDeliveryPartners(restId);
      setRidersList(list);
    } catch (e) {
      console.error('Error loading riders:', e);
    }
  };

  const handleAssignRiderConfirm = async (riderId: string, riderName: string) => {
    if (!selectedOrderForRider) return;
    setIsAssigning(true);
    try {
      const res = await DeliveryPartnerService.assignRiderToOrder(selectedOrderForRider.id, riderId);
      if (res.success) {
        Alert.alert('Rider Assigned!', `Order ${selectedOrderForRider.orderNumber} assigned to ${riderName}. Status updated to Out for Delivery.`);
        setSelectedOrderForRider(null);
        loadOrders();
      } else {
        Alert.alert('Assignment Failed', res.error || 'Failed to assign rider to order.');
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Network error');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleConfirmAccept = async (prepMins: number, deliveryMins: number) => {
    if (!selectedOrderForAccept) return;
    const orderId = selectedOrderForAccept.id;
    setSelectedOrderForAccept(null);

    const success = await OrderService.updateOrderStatus(orderId, 'preparing', prepMins, deliveryMins);
    if (success) {
      loadOrders();
    } else {
      Alert.alert('Error', 'Failed to accept order on backend server.');
    }
  };

  const handleDecline = (order: Order) => {
    Alert.alert('Decline Order', `Are you sure you want to decline Order ${order.orderNumber}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: async () => {
          const success = await OrderService.updateOrderStatus(order.id, 'declined');
          if (success) {
            loadOrders();
          } else {
            Alert.alert('Error', 'Failed to decline order on backend server.');
          }
        },
      },
    ]);
  };

  const handleMarkReady = async (orderId: string) => {
    const success = await OrderService.updateOrderStatus(orderId, 'ready');
    if (success) {
      loadOrders();
    } else {
      Alert.alert('Error', 'Failed to mark order ready on backend server.');
    }
  };

  const handleSettle = async (orderId: string) => {
    const success = await OrderService.updateOrderStatus(orderId, 'completed');
    if (success) {
      loadOrders();
    } else {
      Alert.alert('Error', 'Failed to complete & settle order on backend server.');
    }
  };

  const handleNotReceived = (order: Order) => {
    Alert.alert(
      'Not Received?',
      `Mark Order ${order.orderNumber} as not received? The customer will be notified.`,
      [
        { text: 'Back', style: 'cancel' },
        {
          text: 'Confirm Not Received',
          style: 'destructive',
          onPress: async () => {
            const success = await OrderService.updateOrderStatus(order.id, 'not_received');
            if (success) {
              loadOrders();
            } else {
              Alert.alert('Error', 'Failed to mark order as not received.');
            }
          },
        },
      ]
    );
  };


  const uniqueOrdersMap = new Map<string, Order>();
  orders.forEach(o => {
    if (o.id) uniqueOrdersMap.set(o.id, o);
  });
  const uniqueOrders = Array.from(uniqueOrdersMap.values());

  const incomingOrders = uniqueOrders.filter(o => {
    if (o.status === 'completed' || o.status === 'cancelled') return false;
    const isCashReq = (o.rawStatus || '').toLowerCase().includes('settlement') || (o.rawStatus || '').toLowerCase().includes('payment');
    // Table filter applied when navigated from QR scanner
    if (tableFilter) {
      const orderTable = (o.tableNumber || '').toLowerCase();
      const filterTable = tableFilter.toLowerCase();
      if (!orderTable.includes(filterTable.replace('table ', '')) && !filterTable.includes(orderTable)) return false;
    }
    if (filter === 'New') return o.status === 'new' && !isCashReq;
    if (filter === 'Preparing') return (o.status === 'preparing' || o.status === 'accepted') && !isCashReq;
    if (filter === 'Cash / Ready') return o.status === 'ready' || isCashReq;
    return true;
  });

  const newCount = uniqueOrders.filter(o => o.status === 'new' || (o.rawStatus || '').toLowerCase().includes('settlement')).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader
        title="ORDERS MANAGER"
        notificationCount={newCount}
        onNotificationPress={() => navigate('Notifications')}
      />

      {/* QR SCAN TABLE FILTER BANNER — shown when navigated from QR scanner */}
      {tableFilter && (
        <View style={styles.tableFilterBanner}>
          <Text style={styles.tableFilterBannerIcon}>📷</Text>
          <Text style={styles.tableFilterBannerText}>
            Showing orders for <Text style={styles.tableFilterBannerBold}>{tableFilter}</Text>
          </Text>
          <TouchableOpacity
            style={styles.tableFilterClearBtn}
            onPress={() => setTableFilter(null)}
            activeOpacity={0.8}
          >
            <Text style={styles.tableFilterClearText}>✕ Show All</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.topFilterBar}>
        <FilterChips options={filters} selected={filter} onSelect={setFilter} />
      </View>

      {isLoading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Syncing live order tickets...</Text>
        </View>
      ) : (
        <FlatList
          data={incomingOrders}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            tableFilter ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>🪑</Text>
                <Text style={styles.emptyTitle}>No orders for {tableFilter}</Text>
                <Text style={styles.emptySub}>No active orders found for this table yet.</Text>
              </View>
            ) : <EmptyOrders />
          }
          renderItem={({ item }) => (
            <OrderCard
              order={item}
              onView={() => navigate('OrderDetails', { orderId: item.id })}
              onAccept={() => setSelectedOrderForAccept(item)}
              onDecline={() => handleDecline(item)}
              onMarkReady={() => handleMarkReady(item.id)}
              onSettle={() => handleSettle(item.id)}
              onAssignRider={() => handleOpenRiderModal(item)}
              onNotReceived={() => handleNotReceived(item)}
            />
          )}
        />
      )}

      {selectedOrderForAccept && (
        <PrepTimeModal
          visible={!!selectedOrderForAccept}
          orderNumber={selectedOrderForAccept.orderNumber}
          orderType={selectedOrderForAccept.type}
          onCancel={() => setSelectedOrderForAccept(null)}
          onConfirm={handleConfirmAccept}
        />
      )}

      {/* Assign Delivery Partner Modal */}
      <Modal visible={!!selectedOrderForRider} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.riderModalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.riderModalTitle}>ASSIGN DELIVERY PARTNER</Text>
              <TouchableOpacity onPress={() => setSelectedOrderForRider(null)}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.riderModalSub}>
              Select a created delivery partner for Order {selectedOrderForRider?.orderNumber}
            </Text>

            {ridersList.length === 0 ? (
              <View style={styles.emptyRiderBox}>
                <Text style={styles.emptyRiderText}>No delivery partners found.</Text>
                <TouchableOpacity
                  style={styles.createRiderNavBtn}
                  onPress={() => {
                    setSelectedOrderForRider(null);
                    navigate('DeliveryPartners');
                  }}
                >
                  <Text style={styles.createRiderNavText}>+ Create Rider Account</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.riderListWrapper}>
                {ridersList.filter((r: any) => r.availability !== 'on_delivery').length === 0 ? (
                  <View style={styles.emptyRiderBox}>
                    <Text style={styles.emptyRiderText}>All delivery partners are currently on deliveries.</Text>
                  </View>
                ) : (
                  ridersList.map((rider) => {
                    const isAvailable = rider.availability === 'online';
                    const isOffline = rider.availability === 'offline';
                    const isBusy = rider.availability === 'on_delivery';
                    return (
                      <TouchableOpacity
                        key={rider._id || rider.id}
                        style={[styles.riderItemRow, isBusy && { opacity: 0.4 }]}
                        onPress={() => {
                          if (isBusy) {
                            Alert.alert('Rider Busy', 'This rider is currently on another delivery.');
                            return;
                          }
                          if (isOffline) {
                            Alert.alert('Rider Offline', 'This rider is currently offline. They need to go online first.');
                            return;
                          }
                          handleAssignRiderConfirm(rider._id || rider.id, rider.fullName);
                        }}
                        disabled={isAssigning}
                      >
                        <View style={styles.riderAvatar}>
                          <Text style={styles.riderAvatarText}>{(rider.fullName || 'R').charAt(0).toUpperCase()}</Text>
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.riderItemName}>{rider.fullName}</Text>
                          <Text style={styles.riderItemMeta}>@{rider.username} • 📞 {rider.phone}</Text>
                        </View>
                        <View style={{ alignItems: 'flex-end', gap: 4 }}>
                          <View style={[{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }, isAvailable ? { backgroundColor: '#dcfce7' } : isBusy ? { backgroundColor: '#fef3c7' } : { backgroundColor: '#f3f4f6' }]}>
                            <Text style={[{ fontSize: 8, fontWeight: '900' }, isAvailable ? { color: '#15803d' } : isBusy ? { color: '#92400e' } : { color: '#6b7280' }]}>
                              {isAvailable ? 'ONLINE' : isBusy ? 'ON DELIVERY' : 'OFFLINE'}
                            </Text>
                          </View>
                          {isAvailable && <Text style={styles.assignActionText}>ASSIGN →</Text>}
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </View>
            )}

            <TouchableOpacity style={styles.cancelRiderBtn} onPress={() => setSelectedOrderForRider(null)}>
              <Text style={styles.cancelRiderText}>CLOSE</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  // QR scan table filter banner
  tableFilterBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderBottomWidth: 1,
    borderBottomColor: '#BFDBFE',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  tableFilterBannerIcon: { fontSize: 14 },
  tableFilterBannerText: { flex: 1, fontSize: 13, color: '#1D4ED8', fontWeight: '600' },
  tableFilterBannerBold: { fontWeight: '900', color: '#1E40AF' },
  tableFilterClearBtn: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#93C5FD',
  },
  tableFilterClearText: { color: '#1D4ED8', fontSize: 11, fontWeight: '800' },
  topFilterBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  loaderBox: { flex: 1, padding: 40, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  list: { padding: 16, paddingBottom: 32, gap: 14 },
  card: { backgroundColor: Colors.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: Colors.border, position: 'relative' },
  cardNew: { borderColor: Colors.primary, borderWidth: 1.5 },
  cardCash: { borderColor: Colors.success, borderWidth: 2, backgroundColor: Colors.successLight + '10' },
  deliveryAddressBanner: { backgroundColor: '#eff6ff', borderRadius: 8, padding: 10, marginBottom: 10, borderWidth: 1, borderColor: '#3b82f6' + '35' },
  deliveryAddressBannerLabel: { color: '#1d4ed8', fontSize: 10, fontWeight: '900', letterSpacing: 0.5, marginBottom: 2 },
  deliveryAddressBannerText: { color: '#1e3a8a', fontSize: 12, fontWeight: '700', lineHeight: 17 },
  cashAlertBanner: { backgroundColor: Colors.successLight, borderRadius: 8, padding: 8, marginBottom: 10, borderWidth: 1, borderColor: Colors.success + '40' },
  cashAlertBannerText: { color: Colors.success, fontSize: 11, fontWeight: '800', textAlign: 'center' },
  riderAssignedBanner: { backgroundColor: '#fff7ed', borderRadius: 8, padding: 8, marginBottom: 10, borderWidth: 1, borderColor: '#f97316' + '40' },
  riderAssignedBannerText: { color: '#c2410c', fontSize: 11, fontWeight: '800', textAlign: 'center' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  orderNo: { fontSize: 16, fontWeight: '900', color: Colors.text },
  customerName: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  tableTag: { backgroundColor: Colors.warmCard, borderRadius: 10, padding: 8, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  tableTagText: { fontSize: 12, fontWeight: '800', color: Colors.primary },
  seatsText: { fontSize: 10, color: Colors.textSecondary, marginTop: 2 },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 10 },
  itemsCount: { fontSize: 13, fontWeight: '700', color: Colors.text, marginBottom: 6 },
  itemLine: { fontSize: 13, color: Colors.textSecondary, marginBottom: 4 },
  itemPrice: { color: Colors.primary, fontWeight: '700' },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  total: { fontSize: 20, fontWeight: '900', color: Colors.text },
  actions: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' },
  acceptBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  acceptText: { color: Colors.white, fontWeight: '800', fontSize: 11 },
  declineBtn: { backgroundColor: Colors.errorLight, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: Colors.error + '40' },
  declineText: { color: Colors.error, fontWeight: '800', fontSize: 11 },
  readyBtn: { backgroundColor: Colors.warning, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  readyText: { color: Colors.white, fontWeight: '800', fontSize: 11 },
  riderBtn: { backgroundColor: '#f97316', borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  riderBtnText: { color: '#ffffff', fontWeight: '800', fontSize: 11 },
  settleBtn: { backgroundColor: Colors.success, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8 },
  settleBtnHighlight: { backgroundColor: Colors.success, paddingHorizontal: 12 },
  settleText: { color: Colors.white, fontWeight: '800', fontSize: 11 },
  viewBtn: { backgroundColor: Colors.warmCard, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, borderWidth: 1, borderColor: Colors.border },
  viewText: { color: Colors.text, fontWeight: '700', fontSize: 11 },
  newBadge: { position: 'absolute', top: -10, left: 16, backgroundColor: Colors.error, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  newBadgeText: { color: Colors.white, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  cashBadge: { position: 'absolute', top: -10, left: 16, backgroundColor: Colors.success, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  cashBadgeText: { color: Colors.white, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40, gap: 10 },
  emptyIcon: { fontSize: 52, marginBottom: 8 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  emptySub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', paddingHorizontal: 20 },
  riderModalCard: { backgroundColor: Colors.white, borderRadius: 20, padding: 20, gap: 12 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  riderModalTitle: { fontSize: 15, fontWeight: '900', color: Colors.text },
  closeText: { fontSize: 18, fontWeight: '800', color: Colors.textMuted },
  riderModalSub: { fontSize: 12, color: Colors.textSecondary },
  emptyRiderBox: { padding: 20, alignItems: 'center', gap: 10 },
  emptyRiderText: { fontSize: 13, color: Colors.textMuted },
  createRiderNavBtn: { backgroundColor: Colors.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 8 },
  createRiderNavText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  riderListWrapper: { gap: 8, marginVertical: 6 },
  riderItemRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.warmCard, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, gap: 10 },
  riderAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary + '20', alignItems: 'center', justifyContent: 'center' },
  riderAvatarText: { fontSize: 15, fontWeight: '900', color: Colors.primary },
  riderItemName: { fontSize: 14, fontWeight: '800', color: Colors.text },
  riderItemMeta: { fontSize: 11, color: Colors.textSecondary, marginTop: 1 },
  assignActionText: { fontSize: 11, fontWeight: '900', color: Colors.primary },
  cancelRiderBtn: { marginTop: 4, height: 40, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  cancelRiderText: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
});
