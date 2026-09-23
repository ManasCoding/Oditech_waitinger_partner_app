import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { RestaurantUser } from '../types';

export const getLocalHostIp = (): string => {
  try {
    const hostUri = Constants.expoConfig?.hostUri || (Constants as any).manifest?.debuggerHost || '';
    if (hostUri) {
      const ip = hostUri.split(':')[0];
      if (ip && ip !== 'localhost' && ip !== '127.0.0.1') {
        return ip;
      }
    }
  } catch (e) { }
  return '192.168.1.14';
};

export const getApiBaseUrl = (): string => {
  if (process.env.EXPO_PUBLIC_API_URL) {
    const raw = process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '');
    return raw.endsWith('/api') ? raw : `${raw}/api`;
  }
  return 'https://api.waitinger.com/api';
};

export interface LoginParams {
  username?: string;
  password?: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  restaurant?: RestaurantUser;
  error?: string;
}

export const AuthService = {
  loginRestaurant: async ({ username, password }: LoginParams): Promise<AuthResponse> => {
    const localIp = getLocalHostIp();
    const urlsToTry = [
      getApiBaseUrl(),
      `http://${localIp}:5000/api`,
      'http://10.0.2.2:5000/api',
      'http://localhost:5000/api',

    ];

    const uniqueUrls = Array.from(new Set(urlsToTry));
    let lastDataError: string | undefined = undefined;

    for (const baseUrl of uniqueUrls) {
      try {
        const response = await fetch(`${baseUrl}/auth/restaurant-login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ username, password }),
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          lastDataError = data.error || 'Authentication failed. Please check your credentials.';
          return {
            success: false,
            error: lastDataError,
          };
        }

        let formattedLocation = 'Bhubaneswar';
        if (data.restaurant && data.restaurant.location) {
          if (typeof data.restaurant.location === 'string') {
            formattedLocation = data.restaurant.location;
          } else if (typeof data.restaurant.location === 'object') {
            const loc = data.restaurant.location;
            formattedLocation = loc.city || loc.address || loc.line1 || 'Bhubaneswar';
          }
        }

        return {
          success: true,
          token: data.token,
          restaurant: {
            id: data.restaurant?.id || data.restaurant?._id || '',
            name: typeof data.restaurant?.name === 'string' ? data.restaurant.name : 'WAITINGER PARTNER',
            location: formattedLocation,
            ownerUsername: data.restaurant?.ownerUsername || username,
            token: data.token,
          },
        };
      } catch (err: any) {
        console.warn(`Connection to ${baseUrl} failed:`, err?.message);
      }
    }

    return {
      success: false,
      error: lastDataError || 'Unable to connect to Waitinger backend server. Please make sure backend is running.',
    };
  },

  logout: async (): Promise<boolean> => {
    const localIp = getLocalHostIp();
    const urlsToTry = [getApiBaseUrl(), `http://${localIp}:5000/api`, 'http://10.0.2.2:5000/api',];
    for (const baseUrl of Array.from(new Set(urlsToTry))) {
      try {
        await fetch(`${baseUrl}/auth/logout`, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
        return true;
      } catch (err) { }
    }
    return true;
  },

  getCurrentSession: async (): Promise<RestaurantUser | null> => {
    const localIp = getLocalHostIp();
    const urlsToTry = [getApiBaseUrl(), `http://${localIp}:5000/api`, 'http://10.0.2.2:5000/api',];
    for (const baseUrl of Array.from(new Set(urlsToTry))) {
      try {
        const response = await fetch(`${baseUrl}/auth/me`, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
        const data = await response.json();
        if (data && data.role === 'restaurant' && data.user) {
          return {
            id: data.user.restaurantId || '',
            name: data.user.restaurantName || '',
            ownerUsername: data.user.username || '',
          };
        }
      } catch (err) { }
    }
    return null;
  },
};
