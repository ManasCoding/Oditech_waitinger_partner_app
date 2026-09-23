import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { NotificationService } from './api';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
  }),
});

export const PARTNER_CHANNEL = 'partner-alerts';
export const ORDER_CHANNEL = 'order-updates';

export async function setupPartnerNotificationChannels(): Promise<void> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(PARTNER_CHANNEL, {
      name: 'Incoming Orders & Partner Alerts',
      description: 'Urgent alerts for incoming orders, pickup requests, and delivery status updates.',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#E10800',
      enableVibrate: true,
      showBadge: true,
    });

    await Notifications.setNotificationChannelAsync(ORDER_CHANNEL, {
      name: 'Order Lifecycle Updates',
      description: 'Order status transitions and preparation notifications.',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#E10800',
      enableVibrate: true,
      showBadge: true,
    });
  }
}

export async function registerPartnerPushToken(restaurantId?: string): Promise<string | null> {
  try {
    await setupPartnerNotificationChannels();
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') return null;

    let token: string | null = null;
    const easProjectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    if (easProjectId) {
      try {
        const tokenRes = await Notifications.getExpoPushTokenAsync({ projectId: easProjectId });
        token = tokenRes.data;
      } catch (e) {}
    }

    if (!token && Platform.OS === 'android') {
      try {
        const deviceTokenRes = await Notifications.getDevicePushTokenAsync();
        token = deviceTokenRes.data;
      } catch (e) {}
    }

    if (token && restaurantId) {
      await NotificationService.registerPushToken(token, Platform.OS, restaurantId);
    }

    return token;
  } catch (err) {
    console.warn('[Partner Notifications] Error registering push token:', err);
    return null;
  }
}

export async function showPartnerNotification(
  title: string,
  body: string,
  data: any = {}
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      data,
      sound: true,
      priority: Notifications.AndroidNotificationPriority.MAX,
      badge: 1,
    },
    trigger: {
      channelId: PARTNER_CHANNEL,
    } as any,
  });
}
