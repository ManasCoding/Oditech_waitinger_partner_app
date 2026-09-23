import { io, Socket } from 'socket.io-client';
import { Platform } from 'react-native';
import { getLocalHostIp } from './auth';

let socket: Socket | null = null;

export const getSocketUrl = (): string => {
  if (process.env.EXPO_PUBLIC_SOCKET_URL) {
    return process.env.EXPO_PUBLIC_SOCKET_URL.replace(/\/+$/, '');
  }
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/api\/?$/, '').replace(/\/+$/, '');
  }
  return 'https://api.waitinger.com';
};

export const initSocket = (): Socket => {
  if (!socket) {
    const url = getSocketUrl();
    socket = io(url, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
    });
  }
  return socket;
};

export { playOrderAlertSound, playOrderUpdateSound, playOrderChime, initAudio } from './sound';

