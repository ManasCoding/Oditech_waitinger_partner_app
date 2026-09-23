import { Table, Order, MenuItem, Guest, WaitlistGuest, Reservation, Staff, Reward, Game, AppNotification, RevenueDataPoint } from '../types';

export const RESTAURANT_INFO = {
  name: 'Restaurant Console',
  displayName: 'RESTAURANT CONSOLE',
  id: '',
  branch: 'Main Operations',
  phone: '',
  email: '',
  cuisine: '',
  openTime: '11:00 AM',
  closeTime: '10:30 PM',
  totalTables: 0,
  status: 'open' as 'open' | 'closed',
  address: '',
};

export const TODAY_STATS = {
  revenue: 0,
  orders: 0,
  activeTables: 0,
  totalTables: 0,
  averageTicket: 0,
  tableOccupancy: 0,
  waitingGuests: 0,
  preparingOrders: 0,
  readyOrders: 0,
  gamesPlayed: 0,
  coinsEarned: 0,
  rewardsRedeemed: 0,
  guestSatisfaction: 0,
  coinsIssued: 0,
  coinsTotalRedeemed: 0,
  engagementRate: 0,
  repeatVisitors: 0,
};

export const TABLES: Table[] = [];
export const ORDERS: Order[] = [];
export const MENU_ITEMS: MenuItem[] = [];
export const GUESTS: Guest[] = [];
export const WAITLIST: WaitlistGuest[] = [];
export const RESERVATIONS: Reservation[] = [];
export const STAFF_MEMBERS: Staff[] = [];
export const REWARDS: Reward[] = [];
export const GAMES: Game[] = [];
export const NOTIFICATIONS: AppNotification[] = [];
export const WEEKLY_REVENUE: RevenueDataPoint[] = [];
