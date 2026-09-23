import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, ActivityIndicator, Modal } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, Order } from '../../types';
import { OrderService, DeliveryPartnerService } from '../../services/api';
import { CookingTimerProgressBar } from '../../components/CookingTimerProgressBar';
import { PrepTimeModal } from '../../components/PrepTimeModal';
import { initSocket } from '../../services/socket';

export const OrderDetailsScreen: React.FC<ScreenProps> = ({ navigate, goBack, params, restaurantUser }) => {
  const insets = useSafeAreaInsets();
  const orderId = params?.orderId as string;
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showPrepModal, setShowPrepModal] = useState(false);
  const [showRiderModal, setShowRiderModal] = useState(false);
  const [ridersList, setRidersList] = useState<any[]>([]);
  const [isAssigning, setIsAssigning] = useState(false);

  const restId = restaurantUser?.id;

  const loadOrder = async () => {
    if (!orderId || !restId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const fetched = await OrderService.getOrder(orderId, restId);
      setOrder(fetched || null);
    } catch (e) {
      console.error('Error fetching order details:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrder();

    if (!restId) return;
    const socket = initSocket();
    if (!socket.connected) socket.connect();
    socket.emit('join-restaurant', restId);

    const handleOrderSync = (data: any) => {
      console.log('Socket update received in OrderDetailsScreen:', data);
      loadOrder();
    };

    socket.on('order-status-sync', handleOrderSync);
    socket.on('order-status-updated', handleOrderSync);
    socket.on('order-cancelled', handleOrderSync);
    socket.on('order-declined', handleOrderSync);
    socket.on('pickup-confirmed', handleOrderSync);
    socket.on('rider-arrived-pickup', handleOrderSync);

    return () => {
      socket.off('order-status-sync', handleOrderSync);
      socket.off('order-status-updated', handleOrderSync);
      socket.off('order-cancelled', handleOrderSync);
      socket.off('order-declined', handleOrderSync);
      socket.off('pickup-confirmed', handleOrderSync);
      socket.off('rider-arrived-pickup', handleOrderSync);
    };
  }, [orderId, restId]);

  const handleOpenRiderModal = async () => {
    if (!restId) return;
    setShowRiderModal(true);
    try {
      const list = await DeliveryPartnerService.getDeliveryPartners(restId);
      setRidersList(list);
    } catch (e) {
      console.error('Error loading riders:', e);
    }
  };

  const handleAssignRiderConfirm = async (riderId: string, riderName: string) => {
    if (!order) return;
    setIsAssigning(true);
    try {
      const res = await DeliveryPartnerService.assignRiderToOrder(order.id, riderId);
      if (res.success) {
        Alert.alert('Rider Assigned!', `Order ${order.orderNumber} assigned to ${riderName}. Status updated to Out for Delivery.`);
        setShowRiderModal(false);
        loadOrder();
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
    if (!order) return;
    setShowPrepModal(false);
    const success = await OrderService.updateOrderStatus(order.id, 'preparing', prepMins, deliveryMins);
    if (success) {
      loadOrder();
    } else {
      Alert.alert('Error', 'Failed to accept order on backend server.');
    }
  };

  const handleDecline = () => {
    if (!order) return;
    Alert.alert('Decline Order', `Are you sure you want to decline Order ${order.orderNumber}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Decline',
        style: 'destructive',
        onPress: async () => {
          const success = await OrderService.updateOrderStatus(order.id, 'declined');
          if (success) {
            loadOrder();
          } else {
            Alert.alert('Error', 'Failed to decline order on backend server.');
          }
        },
      },
    ]);
  };

  const handleUpdateStatus = async (newStatus: string) => {
    if (!order) return;
    const success = await OrderService.updateOrderStatus(order.id, newStatus);
    if (success) {
      loadOrder();
    } else {
      Alert.alert('Error', 'Failed to update order status on backend server.');
    }
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppHeader title="ORDER DETAILS" showBack onBack={goBack} />
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching order details from backend...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!order) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['bottom']}>
        <AppHeader title="ORDER NOT FOUND" showBack onBack={goBack} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Could not load order details from backend.</Text>
          <TouchableOpacity style={styles.backBtn} onPress={goBack}>
            <Text style={styles.backText}>GO BACK</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const isSettlementRequested =
    (order.rawStatus || '').toLowerCase().includes('settlement') ||
    (order.rawStatus || '').toLowerCase().includes('payment') ||
    (order.rawStatus || '').toLowerCase().includes('cash');

  const isCompleted = order.status === 'completed' || order.status === 'served';
  const isDeclined = order.status === 'cancelled' || (order.status as string) === 'declined';
  const isNew = order.status === 'new' && !isSettlementRequested;
  const isPreparing = (order.status === 'preparing' || order.status === 'accepted') && !isSettlementRequested;
  const isReady = order.status === 'ready' || isSettlementRequested;

  const isOnlineOrder =
    order.diningMode === 'delivery' ||
    order.type === 'takeaway' ||
    (order.rawStatus || '').toLowerCase().includes('delivery') ||
    (order.tableNumber || '').toLowerCase().includes('delivery');

  const isRiderAssigned =
    !!order.riderName ||
    (order.rawStatus || '').toLowerCase().includes('assigned') ||
    (order.rawStatus || '').toLowerCase().includes('out for delivery');

  const statusDisplay = isSettlementRequested
    ? 'CASH SETTLEMENT REQUESTED'
    : (order.rawStatus || order.status).toUpperCase();

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title={`ORDER ${order.orderNumber}`} showBack onBack={goBack} />

      <ScrollView style={styles.scroll} contentContainerStyle={[styles.scrollContent, { paddingBottom: 140 }]}>
        {/* Top Info Card */}
        <View style={styles.card}>
          <View style={styles.cardTop}>
            <View>
              <Text style={styles.tableText}>{order.tableNumber}</Text>
              <Text style={styles.customerText}>{order.customerName || 'Guest Diner'}</Text>
            </View>
            <View style={[styles.statusBadge, isCompleted ? styles.statusCompleted : isSettlementRequested ? styles.statusSettlement : isNew ? styles.statusNew : isDeclined ? styles.statusDeclined : styles.statusActive]}>
              <Text style={[styles.statusText, isCompleted ? styles.statusTextCompleted : isSettlementRequested ? styles.statusTextSettlement : isNew ? styles.statusTextNew : isDeclined ? styles.statusTextDeclined : styles.statusTextActive]}>
                {statusDisplay}
              </Text>
            </View>
          </View>

          {isSettlementRequested && (
            <View style={styles.settlementBanner}>
              <Text style={styles.settlementBannerText}>💳 Customer requested cash / bill settlement for ₹{(order.total || 0).toFixed(2)}</Text>
            </View>
          )}

          {isRiderAssigned && (
            <View style={styles.riderBanner}>
              <Text style={styles.riderBannerText}>🛵 RIDER ASSIGNED: {order.riderName || 'Delivery Partner'}</Text>
            </View>
          )}

          {isPreparing && !isSettlementRequested && <CookingTimerProgressBar order={order} />}

          <View style={styles.timeline}>
            <Text style={styles.timeText}>Placed: {order.placedAt}</Text>
            <Text style={styles.timeText}>Dining Mode: {order.type.toUpperCase()}</Text>
          </View>
        </View>

        {/* Delivery Location Card */}
        {isOnlineOrder && (
          <>
            <Text style={styles.sectionTitle}>DELIVERY LOCATION</Text>
            <View style={styles.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <Text style={{ fontSize: 16 }}>📍</Text>
                <Text style={{ fontSize: 14, fontWeight: '800', color: Colors.primary }}>Customer Address</Text>
              </View>
              <Text style={{ fontSize: 13, color: Colors.text, lineHeight: 20, marginTop: 4 }}>
                {order.deliveryAddress || 'Customer Delivery Location (Online Order)'}
              </Text>
            </View>
          </>
        )}

        {/* Order Items */}
        <Text style={styles.sectionTitle}>ORDER ITEMS</Text>
        <View style={styles.card}>
          {(order.items || []).map((item, idx) => (
            <View key={item.id || `${idx}`} style={[styles.itemRow, idx < (order.items || []).length - 1 && styles.itemBorder]}>
              <View style={styles.qtyBox}><Text style={styles.qtyText}>{item.quantity}</Text></View>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>{item.name}</Text>
              </View>
              <Text style={styles.itemPrice}>₹{((item.price || 0) * (item.quantity || 1)).toFixed(2)}</Text>
            </View>
          ))}
        </View>

        {/* Bill Summary */}
        <Text style={styles.sectionTitle}>BILL SUMMARY</Text>
        <View style={styles.card}>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Subtotal</Text>
            <Text style={styles.billValue}>₹{(order.subtotal || 0).toFixed(2)}</Text>
          </View>
          {(order.discount || 0) > 0 && (
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Discount</Text>
              <Text style={styles.billValue}>-₹{(order.discount || 0).toFixed(2)}</Text>
            </View>
          )}
          <View style={styles.divider} />
          <View style={styles.billRowTotal}>
            <Text style={styles.totalLabel}>TOTAL TO SETTLE</Text>
            <Text style={styles.totalValue}>₹{(order.total || 0).toFixed(2)}</Text>
          </View>
        </View>

        {/* Inline Actions Below Bill Summary */}
        <View style={styles.inlineActionSection}>
          {isNew && !isSettlementRequested && (
            <View style={styles.actionRow}>
              <TouchableOpacity style={styles.declineBtn} onPress={handleDecline}>
                <Text style={styles.declineText}>DECLINE ORDER</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => setShowPrepModal(true)}>
                <Text style={styles.primaryBtnText}>ACCEPT ORDER</Text>
              </TouchableOpacity>
            </View>
          )}

          {isPreparing && !isSettlementRequested && (
            <View style={{ gap: 10 }}>
              <TouchableOpacity style={styles.primaryBtn} onPress={() => handleUpdateStatus('ready')}>
                <Text style={styles.primaryBtnText}>MARK READY FOR SERVING</Text>
              </TouchableOpacity>
              {isOnlineOrder && (
                <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: '#f97316' }]} onPress={handleOpenRiderModal}>
                  <Text style={styles.primaryBtnText}>🛵 {isRiderAssigned ? 'RE-ASSIGN RIDER' : 'ASSIGN RIDER'}</Text>
                </TouchableOpacity>
              )}
            </View>
          )}


          {(isReady || isSettlementRequested) && !isCompleted && !isDeclined && (
            <View style={{ gap: 10 }}>
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: Colors.success }]} onPress={() => handleUpdateStatus('completed')}>
                <Text style={styles.primaryBtnText}>SETTLE & COMPLETE BILL (₹{order.total.toFixed(2)})</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: '#DC2626' }]}
                onPress={() =>
                  Alert.alert(
                    'Not Received?',
                    'Mark this order as not received? This will cancel the order and notify the customer.',
                    [
                      { text: 'Back', style: 'cancel' },
                      {
                        text: 'Confirm Not Received',
                        style: 'destructive',
                        onPress: () => handleUpdateStatus('not_received'),
                      },
                    ]
                  )
                }
              >
                <Text style={styles.primaryBtnText}>🚫 NOT RECEIVED</Text>
              </TouchableOpacity>
            </View>
          )}


          {(isCompleted || isDeclined) && (
            <TouchableOpacity style={styles.secondaryBtn} onPress={goBack}>
              <Text style={styles.secondaryBtnText}>← BACK TO ORDERS MANAGER</Text>
            </TouchableOpacity>
          )}
        </View>

      </ScrollView>

      {/* Sticky Bottom Action Bar with Dynamic Insets */}
      {/* <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {isNew && !isSettlementRequested && (
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.declineBtn} onPress={handleDecline}>
              <Text style={styles.declineText}>DECLINE ORDER</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => setShowPrepModal(true)}>
              <Text style={styles.primaryBtnText}>ACCEPT ORDER</Text>
            </TouchableOpacity>
          </View>
        )}

        {isPreparing && !isSettlementRequested && (
          <View style={{ gap: 10 }}>
            <TouchableOpacity style={styles.primaryBtn} onPress={() => handleUpdateStatus('ready')}>
              <Text style={styles.primaryBtnText}>MARK READY FOR SERVING</Text>
            </TouchableOpacity>
            {isOnlineOrder && (
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: '#f97316' }]} onPress={handleOpenRiderModal}>
                <Text style={styles.primaryBtnText}>🛵 {isRiderAssigned ? 'RE-ASSIGN RIDER' : 'ASSIGN RIDER'}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {(isReady || isSettlementRequested) && !isCompleted && !isDeclined && (
          <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: Colors.success }]} onPress={() => handleUpdateStatus('completed')}>
            <Text style={styles.primaryBtnText}>SETTLE & COMPLETE BILL (₹{order.total.toFixed(2)})</Text>
          </TouchableOpacity>
        )}

        {(isCompleted || isDeclined) && (
          <TouchableOpacity style={styles.secondaryBtn} onPress={goBack}>
            <Text style={styles.secondaryBtnText}>← BACK TO ORDERS MANAGER</Text>
          </TouchableOpacity>
        )}
      </View> */}

      {showPrepModal && order && (
        <PrepTimeModal
          visible={showPrepModal}
          orderNumber={order.orderNumber}
          orderType={order.type}
          onCancel={() => setShowPrepModal(false)}
          onConfirm={handleConfirmAccept}
        />
      )}

      {/* Assign Delivery Partner Modal */}
      <Modal visible={showRiderModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.riderModalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.riderModalTitle}>ASSIGN DELIVERY PARTNER</Text>
              <TouchableOpacity onPress={() => setShowRiderModal(false)}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.riderModalSub}>
              Select a created delivery partner for Order {order?.orderNumber}
            </Text>

            {ridersList.length === 0 ? (
              <View style={styles.emptyRiderBox}>
                <Text style={styles.emptyRiderText}>No delivery partners found.</Text>
                <TouchableOpacity
                  style={styles.createRiderNavBtn}
                  onPress={() => {
                    setShowRiderModal(false);
                    navigate('DeliveryPartners');
                  }}
                >
                  <Text style={styles.createRiderNavText}>+ Create Rider Account</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.riderListWrapper}>
                {ridersList.map((rider) => (
                  <TouchableOpacity
                    key={rider._id || rider.id}
                    style={styles.riderItemRow}
                    onPress={() => handleAssignRiderConfirm(rider._id || rider.id, rider.fullName)}
                    disabled={isAssigning}
                  >
                    <View style={styles.riderAvatar}>
                      <Text style={styles.riderAvatarText}>{(rider.fullName || 'R').charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.riderItemName}>{rider.fullName}</Text>
                      <Text style={styles.riderItemMeta}>@{rider.username} • 📞 {rider.phone}</Text>
                    </View>
                    <Text style={styles.assignActionText}>ASSIGN →</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <TouchableOpacity style={styles.cancelRiderBtn} onPress={() => setShowRiderModal(false)}>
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
  loaderBox: { padding: 40, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 16 },
  card: { backgroundColor: Colors.white, borderRadius: 12, padding: 16, borderWidth: 1, borderColor: Colors.border },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 },
  tableText: { fontSize: 18, fontWeight: '900', color: Colors.primary },
  customerText: { fontSize: 13, color: Colors.textSecondary, marginTop: 2 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 },
  statusCompleted: { backgroundColor: Colors.successLight },
  statusSettlement: { backgroundColor: '#FEF3C7' },
  statusDeclined: { backgroundColor: Colors.errorLight },
  statusNew: { backgroundColor: Colors.errorLight },
  statusActive: { backgroundColor: Colors.warningLight },
  statusText: { fontSize: 11, fontWeight: '800' },
  statusTextCompleted: { color: Colors.success },
  statusTextSettlement: { color: '#D97706' },
  statusTextDeclined: { color: Colors.error },
  statusTextNew: { color: Colors.error },
  statusTextActive: { color: Colors.warning },
  settlementBanner: { backgroundColor: '#FFFBEB', borderWidth: 1, borderColor: '#FCD34D', padding: 12, borderRadius: 10, marginVertical: 10 },
  settlementBannerText: { color: '#B45309', fontSize: 13, fontWeight: '700', textAlign: 'center' },
  riderBanner: { backgroundColor: '#FFF7ED', borderWidth: 1, borderColor: '#F97316' + '40', padding: 10, borderRadius: 10, marginVertical: 10 },
  riderBannerText: { color: '#C2410C', fontSize: 12, fontWeight: '800', textAlign: 'center' },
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
  timeline: { borderTopWidth: 1, borderTopColor: Colors.border, paddingTop: 10, marginTop: 10, gap: 4 },
  timeText: { fontSize: 12, color: Colors.textSecondary },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1, marginLeft: 4 },
  itemRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12 },
  itemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  qtyBox: { width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  qtyText: { fontSize: 14, fontWeight: '800', color: Colors.primary },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 14, fontWeight: '600', color: Colors.text },
  itemPrice: { fontSize: 14, fontWeight: '700', color: Colors.text },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  billLabel: { fontSize: 13, color: Colors.textSecondary },
  billValue: { fontSize: 13, color: Colors.text, fontWeight: '500' },
  divider: { height: 1, backgroundColor: Colors.border, marginVertical: 12 },
  billRowTotal: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { fontSize: 15, fontWeight: '800', color: Colors.text },
  totalValue: { fontSize: 20, fontWeight: '900', color: Colors.primary },
  inlineActionSection: { marginTop: 10 },
  bottomBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingTop: 14, borderTopWidth: 1, borderTopColor: Colors.border },
  actionRow: { flexDirection: 'row', gap: 10 },
  declineBtn: { flex: 1, backgroundColor: Colors.errorLight, borderRadius: 10, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.error + '40' },
  declineText: { color: Colors.error, fontSize: 13, fontWeight: '800' },
  primaryBtn: { flex: 1.5, backgroundColor: Colors.primary, borderRadius: 10, paddingVertical: 14, alignItems: 'center', flexDirection: 'row', justifyContent: 'center' },
  primaryBtnText: { color: Colors.white, fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  secondaryBtn: { backgroundColor: Colors.warmCard, borderRadius: 10, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  secondaryBtnText: { color: Colors.text, fontSize: 13, fontWeight: '800' },
  errorContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16 },
  errorText: { fontSize: 16, color: Colors.textSecondary },
  backBtn: { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 8 },
  backText: { color: Colors.white, fontWeight: '700' },
});
