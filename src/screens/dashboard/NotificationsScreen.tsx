import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, AppNotification } from '../../types';
import { NotificationService } from '../../services/api';
import { initSocket, playOrderAlertSound } from '../../services/socket';

const typeIcon = (t: string) => {
  switch (t) {
    case 'order':
    case 'order_placed':
    case 'order_confirmed':
    case 'order_ready':
    case 'order_delivered':
      return '🎫';
    case 'table':
    case 'table_update':
      return '🪑';
    case 'delivery_assigned':
    case 'rider_arrived_pickup':
    case 'pickup_confirmed':
    case 'out_for_delivery':
    case 'rider_arrived_drop':
      return '🛵';
    case 'order_cancelled':
    case 'order_declined':
      return '❌';
    default:
      return '🔔';
  }
};

const NotificationCard = ({ notif, onRead }: { notif: AppNotification; onRead: () => void }) => (
  <TouchableOpacity style={[styles.card, !notif.isRead && styles.cardUnread]} onPress={onRead} activeOpacity={0.8}>
    <View style={styles.iconBox}>
      <Text style={styles.icon}>{typeIcon(notif.type)}</Text>
    </View>
    <View style={styles.body}>
      <View style={styles.titleRow}>
        <Text style={styles.title}>{notif.title}</Text>
        {!notif.isRead && <View style={styles.unreadDot} />}
      </View>
      <Text style={styles.message}>{notif.message}</Text>
      <Text style={styles.time}>{notif.createdAt}</Text>
    </View>
  </TouchableOpacity>
);

export const NotificationsScreen: React.FC<ScreenProps> = ({ goBack, restaurantUser }) => {
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const restId = restaurantUser?.id;

  const loadNotifications = async () => {
    if (!restId) {
      setIsLoading(false);
      return;
    }
    try {
      const res = await NotificationService.getNotifications(restId);
      setNotifs(res.notifications);
    } catch (e) {
      console.error('Error loading notifications:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();

    if (!restId) return;
    const socket = initSocket();
    if (!socket.connected) socket.connect();
    socket.emit('join-restaurant', restId);

    const handleNewNotification = (freshNotif: any) => {
      console.log('[Partner App Socket] Received live notification:', freshNotif);
      if (freshNotif?.type === 'order_placed' || freshNotif?.type === 'order') {
        playOrderAlertSound();
      }
      setNotifs(prev => [
        {
          id: freshNotif.id || freshNotif._id,
          type: freshNotif.type || 'order',
          title: freshNotif.title,
          message: freshNotif.message,
          isRead: false,
          createdAt: 'Just now',
        },
        ...prev,
      ]);
    };

    socket.on('new-notification', handleNewNotification);
    socket.on('notification', handleNewNotification);

    return () => {
      socket.off('new-notification', handleNewNotification);
      socket.off('notification', handleNewNotification);
    };
  }, [restId]);

  const markAllRead = async () => {
    if (restId) {
      await NotificationService.markAllAsRead(restId);
    }
    setNotifs(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const markRead = async (id: string) => {
    await NotificationService.markAsRead(id);
    setNotifs(prev => prev.map(n => (n.id === id ? { ...n, isRead: true } : n)));
  };

  const unreadCount = notifs.filter(n => !n.isRead).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="NOTIFICATIONS" showBack onBack={goBack} />
      <View style={styles.topBar}>
        <Text style={styles.countText}>{unreadCount} unread</Text>
        {unreadCount > 0 && (
          <TouchableOpacity onPress={markAllRead}>
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>
      {isLoading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading notifications...</Text>
        </View>
      ) : (
        <FlatList
          data={notifs}
          keyExtractor={i => i.id}
          contentContainerStyle={[styles.list, notifs.length === 0 && { flex: 1 }]}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🔔</Text>
              <Text style={styles.emptyTitle}>No notifications</Text>
              <Text style={styles.emptySub}>Live system alerts will appear here as orders progress.</Text>
            </View>
          }
          renderItem={({ item }) => <NotificationCard notif={item} onRead={() => markRead(item.id)} />}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: Colors.white, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: Colors.border },
  countText: { fontSize: 14, fontWeight: '600', color: Colors.textSecondary },
  markAllText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  list: { padding: 16, gap: 10 },
  card: { backgroundColor: Colors.white, borderRadius: 12, padding: 14, flexDirection: 'row', gap: 12, borderWidth: 1, borderColor: Colors.border },
  cardUnread: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight + '40' },
  iconBox: { width: 42, height: 42, borderRadius: 21, backgroundColor: Colors.warmCard, alignItems: 'center', justifyContent: 'center' },
  icon: { fontSize: 20 },
  body: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 4 },
  title: { fontSize: 14, fontWeight: '800', color: Colors.text, flex: 1 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.primary },
  message: { fontSize: 13, color: Colors.textSecondary, lineHeight: 18, marginBottom: 6 },
  time: { fontSize: 11, color: Colors.textMuted },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 40 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
  loaderBox: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 14, color: Colors.textSecondary },
});
