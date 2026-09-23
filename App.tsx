import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoginScreen } from './src/screens/auth/LoginScreen';
import { RegisterScreen } from './src/screens/auth/RegisterScreen';
import { ForgotPasswordScreen } from './src/screens/auth/ForgotPasswordScreen';

import { DashboardScreen } from './src/screens/dashboard/DashboardScreen';
import { AnalyticsScreen } from './src/screens/dashboard/AnalyticsScreen';
import { NotificationsScreen } from './src/screens/dashboard/NotificationsScreen';

import { TablesScreen } from './src/screens/tables/TablesScreen';
import { AddTableScreen } from './src/screens/tables/AddTableScreen';
import { WaitlistScreen } from './src/screens/tables/WaitlistScreen';
import { ReservationsScreen } from './src/screens/tables/ReservationsScreen';

import { OrdersScreen } from './src/screens/orders/OrdersScreen';
import { OrderDetailsScreen } from './src/screens/orders/OrderDetailsScreen';
import { KitchenScreen } from './src/screens/orders/KitchenScreen';
import { HistoryScreen } from './src/screens/orders/HistoryScreen';
import { QRScreen } from './src/screens/orders/QRScreen';
import { QRScannerScreen } from './src/screens/orders/QRScannerScreen';

import { MenuScreen } from './src/screens/menu/MenuScreen';
import { AddMenuItemScreen } from './src/screens/menu/AddMenuItemScreen';

import { GuestsScreen } from './src/screens/crm/GuestsScreen';
import { RewardsScreen } from './src/screens/crm/RewardsScreen';

import { RestaurantProfileScreen } from './src/screens/settings/RestaurantProfileScreen';
import { DeliveryPartnersScreen } from './src/screens/settings/DeliveryPartnersScreen';
import { SettingsScreen } from './src/screens/settings/SettingsScreen';
import { HelpSupportScreen } from './src/screens/settings/HelpSupportScreen';
import { SocialMediaScreen } from './src/screens/settings/SocialMediaScreen';
import { MoreScreen } from './src/screens/more/MoreScreen';
import { BottomTabBar } from './src/components/BottomTabBar';
import { AppUpdateModal } from './src/components/AppUpdateModal';

import { ScreenName, TabName, NavParams, RestaurantUser } from './src/types';
import { AuthService } from './src/services/auth';
import { initAudio, initSocket, playOrderAlertSound } from './src/services/socket';
import * as Notifications from 'expo-notifications';
import { registerPartnerPushToken, setupPartnerNotificationChannels, showPartnerNotification } from './src/services/notifications';

const TAB_BAR_SCREENS: ScreenName[] = [
  'Dashboard',
  'Orders',
  'Tables',
  'Menu',
  'More',
  'Kitchen',
  'History',
  'Waitlist',
  'DeliveryPartners',
];

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [restaurantUser, setRestaurantUser] = useState<RestaurantUser | null>(null);
  const [currentScreen, setCurrentScreen] = useState<ScreenName>('Login');
  const [navParams, setNavParams] = useState<NavParams>({});
  const [activeTab, setActiveTab] = useState<TabName>('Dashboard');
  const [ordersBadge, setOrdersBadge] = useState<number>(0);
  const [liveBanner, setLiveBanner] = useState<{ title: string; message: string; orderId?: string } | null>(null);

  // Initialize audio, notification channels, and handle cold/background notification taps
  useEffect(() => {
    initAudio();
    setupPartnerNotificationChannels().catch(() => {});

    // Check if app was opened by tapping a notification when app was closed/killed
    Notifications.getLastNotificationResponseAsync().then((response) => {
      const data = response?.notification?.request?.content?.data as Record<string, any> | undefined;
      if (data?.orderId) {
        navigate('OrderDetails', { orderId: String(data.orderId) });
      } else if (data) {
        navigate('Orders');
      }
    }).catch(() => {});

    // Listener for when user taps a notification while app is running in background or foreground
    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response?.notification?.request?.content?.data as Record<string, any> | undefined;
      if (data?.orderId) {
        navigate('OrderDetails', { orderId: String(data.orderId) });
      } else if (data) {
        navigate('Orders');
      }
    });

    return () => {
      responseSub.remove();
    };
  }, []);

  // Global socket listener for order sound alerts & notification banners
  useEffect(() => {
    if (!isAuthenticated || !restaurantUser?.id) return;
    const restId = restaurantUser.id;

    // Register push token for remote background alerts
    registerPartnerPushToken(restId).catch(() => {});

    const socket = initSocket();
    if (!socket.connected) socket.connect();
    socket.emit('join-restaurant', restId);

    const handleGlobalNewOrder = (data: any) => {
      console.log('[App Global Socket] New order received:', data);
      playOrderAlertSound();
      setOrdersBadge((prev) => prev + 1);
      const orderId = data?.orderId || data?.id || '';
      const total = data?.finalTotal || data?.total || '';
      
      setLiveBanner({
        title: 'NEW ORDER RECEIVED! 🍲',
        message: `Order #${orderId.slice(-4) || 'LIVE'} • ${(data?.items || []).length || 1} Item(s) • ₹${total}`,
        orderId,
      });

      showPartnerNotification(
        'New Order Received! 🍲',
        `Order #${orderId.slice(-4) || 'LIVE'} received with ${(data?.items || []).length || 1} item(s). Total: ₹${total}`,
        { orderId, type: 'order_placed', ...data }
      ).catch(() => {});
    };

    const handleGlobalNotification = (notif: any) => {
      console.log('[App Global Socket] Notification received:', notif);
      if (notif?.type === 'order_placed' || notif?.type === 'order') {
        playOrderAlertSound();
        setOrdersBadge((prev) => prev + 1);
      }
      if (notif && notif.title && notif.message) {
        setLiveBanner({
          title: notif.title,
          message: notif.message,
          orderId: notif.data?.orderId || notif.orderId,
        });
        showPartnerNotification(notif.title, notif.message, notif.data).catch(() => {});
      }
    };

    const handleGlobalOrderUpdate = (data: any) => {
      console.log('[App Global Socket] Order update received:', data);
    };

    socket.on('order-placed', handleGlobalNewOrder);
    socket.on('order-received', handleGlobalNewOrder);
    socket.on('new-notification', handleGlobalNotification);
    socket.on('notification', handleGlobalNotification);
    socket.on('order-status-sync', handleGlobalOrderUpdate);
    socket.on('order-status-updated', handleGlobalOrderUpdate);
    socket.on('order-cancelled', handleGlobalOrderUpdate);
    socket.on('order-declined', handleGlobalOrderUpdate);
    socket.on('pickup-confirmed', handleGlobalOrderUpdate);
    socket.on('rider-arrived-pickup', handleGlobalOrderUpdate);

    return () => {
      socket.off('order-placed', handleGlobalNewOrder);
      socket.off('order-received', handleGlobalNewOrder);
      socket.off('new-notification', handleGlobalNotification);
      socket.off('notification', handleGlobalNotification);
      socket.off('order-status-sync', handleGlobalOrderUpdate);
      socket.off('order-status-updated', handleGlobalOrderUpdate);
      socket.off('order-cancelled', handleGlobalOrderUpdate);
      socket.off('order-declined', handleGlobalOrderUpdate);
      socket.off('pickup-confirmed', handleGlobalOrderUpdate);
      socket.off('rider-arrived-pickup', handleGlobalOrderUpdate);
    };
  }, [isAuthenticated, restaurantUser?.id]);

  const navigate = (screen: ScreenName, params: NavParams = {}) => {
    setCurrentScreen(screen);
    setNavParams(params);
    if (['Dashboard', 'Orders', 'Tables', 'Menu', 'More'].includes(screen)) {
      setActiveTab(screen as TabName);
    }
    if (screen === 'Orders') {
      setOrdersBadge(0);
    }
  };

  const goBack = () => navigate(activeTab);

  const handleLogout = async () => {
    await AuthService.logout();
    setRestaurantUser(null);
    setIsAuthenticated(false);
    setCurrentScreen('Login');
  };

  if (!isAuthenticated) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        {currentScreen === 'Register' ? (
          <RegisterScreen onBack={() => setCurrentScreen('Login')} />
        ) : currentScreen === 'ForgotPassword' ? (
          <ForgotPasswordScreen onBack={() => setCurrentScreen('Login')} />
        ) : (
          <LoginScreen
            onLogin={(user) => {
              if (user) {
                setRestaurantUser(user);
                registerPartnerPushToken(user.id).catch(() => {});
              }
              setIsAuthenticated(true);
              navigate('Dashboard');
            }}
            onNavigateRegister={() => setCurrentScreen('Register')}
            onNavigateForgot={() => setCurrentScreen('ForgotPassword')}
          />
        )}
      </SafeAreaProvider>
    );
  }

  const screenProps = {
    activeTab,
    setActiveTab: (tab: TabName) => navigate(tab),
    navigate,
    goBack,
    params: navParams,
    restaurantUser,
    ordersBadge,
    setOrdersBadge,
  };

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />

      <View style={styles.appContainer}>
        <View style={styles.screenContainer}>
          {/* Dashboard */}
          {currentScreen === 'Dashboard' && <DashboardScreen {...screenProps} />}
          {currentScreen === 'Analytics' && <AnalyticsScreen {...screenProps} />}
          {currentScreen === 'Notifications' && <NotificationsScreen {...screenProps} />}

          {/* Tables */}
          {currentScreen === 'Tables' && <TablesScreen {...screenProps} />}
          {currentScreen === 'AddTable' && <AddTableScreen {...screenProps} />}
          {currentScreen === 'Waitlist' && <WaitlistScreen {...screenProps} />}
          {currentScreen === 'Reservations' && <ReservationsScreen {...screenProps} />}

          {/* Orders */}
          {currentScreen === 'Orders' && <OrdersScreen {...screenProps} />}
          {currentScreen === 'OrderDetails' && <OrderDetailsScreen {...screenProps} />}
          {currentScreen === 'Kitchen' && <KitchenScreen {...screenProps} />}
          {currentScreen === 'History' && <HistoryScreen {...screenProps} />}
          {currentScreen === 'QR' && <QRScreen {...screenProps} />}
          {currentScreen === 'ScanQR' && <QRScannerScreen {...screenProps} />}

          {/* Menu */}
          {currentScreen === 'Menu' && <MenuScreen {...screenProps} />}
          {currentScreen === 'AddMenuItem' && <AddMenuItemScreen {...screenProps} />}

          {/* CRM */}
          {currentScreen === 'Guests' && <GuestsScreen {...screenProps} />}
          {currentScreen === 'Rewards' && <RewardsScreen {...screenProps} />}

          {/* Settings */}
          {currentScreen === 'RestaurantProfile' && <RestaurantProfileScreen {...screenProps} />}
          {currentScreen === 'DeliveryPartners' && <DeliveryPartnersScreen {...screenProps} />}
          {currentScreen === 'SocialMedia' && <SocialMediaScreen {...screenProps} />}
          {currentScreen === 'Settings' && <SettingsScreen {...screenProps} />}
          {currentScreen === 'HelpSupport' && <HelpSupportScreen {...screenProps} />}

          {/* More */}
          {currentScreen === 'More' && <MoreScreen {...screenProps} onLogout={handleLogout} />}
        </View>

        {/* Persistent Bottom Tab Bar - stays mounted across tabs to prevent icon flicker */}
        {TAB_BAR_SCREENS.includes(currentScreen) && (
          <BottomTabBar
            activeTab={activeTab}
            onTabPress={(tab) => navigate(tab)}
            ordersBadge={ordersBadge}
          />
        )}
      </View>

      {/* Floating In-App Live Order Notification Banner */}
      {liveBanner && (
        <View style={styles.floatingBannerContainer}>
          <View style={styles.floatingBanner}>
            <View style={styles.bannerIconBox}>
              <Text style={styles.bannerIcon}>🔔</Text>
            </View>
            <View style={styles.bannerBody}>
              <Text style={styles.bannerTitle} numberOfLines={1}>
                {liveBanner.title}
              </Text>
              <Text style={styles.bannerMessage} numberOfLines={2}>
                {liveBanner.message}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.bannerViewBtn}
              onPress={() => {
                setLiveBanner(null);
                navigate('Orders');
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.bannerViewText}>VIEW</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.bannerCloseBtn}
              onPress={() => setLiveBanner(null)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Text style={styles.bannerCloseText}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
      <AppUpdateModal />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  appContainer: {
    flex: 1,
    backgroundColor: '#FAF3E8',
  },
  screenContainer: {
    flex: 1,
  },
  floatingBannerContainer: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    zIndex: 9999,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  floatingBanner: {
    backgroundColor: '#1E1B18',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderColor: '#E10800',
  },
  bannerIconBox: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E10800',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerIcon: {
    fontSize: 18,
  },
  bannerBody: {
    flex: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  bannerMessage: {
    fontSize: 12,
    color: '#D1D5DB',
    marginTop: 2,
    lineHeight: 16,
  },
  bannerViewBtn: {
    backgroundColor: '#E10800',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  bannerViewText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
  bannerCloseBtn: {
    padding: 4,
  },
  bannerCloseText: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '700',
  },
});
