export type TableStatus = 'available' | 'occupied' | 'reserved' | 'cleaning' | 'needs_attention';
export type TableFilter = 'All' | 'Available' | 'Occupied' | 'Reserved' | 'Cleaning';
export interface Table {
  id: string; number: string; seats: number; status: TableStatus; section: string;
  occupiedSince?: string; reservedFor?: string; reservedAt?: string; currentOrderId?: string;
}
export type OrderStatus = 'new' | 'accepted' | 'preparing' | 'ready' | 'served' | 'completed' | 'cancelled';
export type OrderType = 'dine_in' | 'takeaway' | 'qr_order';
export interface OrderItem {
  id: string; menuItemId: string; name: string; quantity: number; price: number;
  notes?: string; imageColor: string; imageUrl?: string;
}
export interface Order {
  id: string; orderNumber: string; tableId?: string; tableNumber?: string;
  customerName?: string; customerPhone?: string; type: OrderType; status: OrderStatus; rawStatus?: string;
  diningMode?: string; riderId?: string; riderName?: string; riderPhone?: string;
  deliveryAddress?: string;
  items: OrderItem[]; subtotal: number; discount: number; tax: number; total: number;
  placedAt: string; placedAtTimestamp?: number; prepDurationMinutes?: number; deliveryDurationMinutes?: number;
  acceptedAt?: string; preparingAt?: string; readyAt?: string;
  servedAt?: string; completedAt?: string; notes?: string;
}
export type MenuCategory = 'All' | 'Starters' | 'Main Course' | 'Beverages' | 'Desserts' | 'Breads' | 'Specials';
export type SpiceLevel = 'mild' | 'medium' | 'hot' | 'extra_hot';
export type FoodType = 'veg' | 'non_veg' | 'vegan';
export interface MenuItem {
  id: string; name: string; description: string; price: number; category: MenuCategory;
  imageColor: string; imageUrl?: string; prepTime: number; isAvailable: boolean; isPopular?: boolean;
  foodType: FoodType; spiceLevel: SpiceLevel; ingredients: string[];
  ordersToday?: number; revenueToday?: number;
}
export type LoyaltyTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum';
export interface Guest {
  id: string; name: string; phone: string; email?: string; avatarColor: string;
  totalVisits: number; totalSpend: number; lastVisit: string; loyaltyTier: LoyaltyTier;
  loyaltyPoints: number; favoriteItems: string[]; averageRating: number; notes?: string;
}
export type WaitlistPriority = 'Normal' | 'VIP' | 'Priority';
export type WaitlistStatus = 'waiting' | 'notified' | 'seated' | 'cancelled';
export interface WaitlistGuest {
  id: string; name: string; phone: string; partySize: number; arrivedAt: string;
  waitingMinutes: number; estimatedWaitMinutes: number; priority: WaitlistPriority;
  status: WaitlistStatus; preferredSeating?: string; notes?: string;
}
export type ReservationStatus = 'pending' | 'confirmed' | 'seated' | 'completed' | 'cancelled' | 'no_show';
export interface Reservation {
  id: string; guestName: string; phone: string; partySize: number; date: string;
  time: string; tableId?: string; tableNumber?: string; status: ReservationStatus;
  notes?: string; createdAt: string;
}
export type StaffRole = 'Owner' | 'Manager' | 'Waiter' | 'Cashier' | 'Chef' | 'Kitchen Staff';
export type StaffStatus = 'active' | 'inactive' | 'on_leave';
export interface Staff {
  id: string; name: string; role: StaffRole; phone: string; email: string;
  avatarColor: string; status: StaffStatus; joinedDate: string; lastActive: string;
  ordersHandled?: number;
}
export interface Reward {
  id: string; name: string; description: string; coinsRequired: number;
  discountType: 'percentage' | 'fixed' | 'free_item'; discountValue: number;
  expiryDays: number; usageLimit: number; usedCount: number; isActive: boolean; iconColor: string;
}
export interface Game {
  id: string; name: string; description: string; isActive: boolean;
  totalPlays: number; coinsDistributed: number; rewardConversions: number;
  iconColor: string; iconEmoji: string;
}
export type NotificationType = 'order' | 'table' | 'reservation' | 'reward' | 'system' | 'staff';
export interface AppNotification {
  id: string; type: NotificationType; title: string; message: string;
  isRead: boolean; createdAt: string; actionScreen?: string;
}
export type AnalyticsPeriod = 'Today' | '7 Days' | '30 Days' | 'Custom';
export interface RevenueDataPoint { label: string; value: number; }
export type ScreenName =
  | 'Login' | 'Register' | 'ForgotPassword' | 'Dashboard'
  | 'Tables' | 'AddTable' | 'Waitlist' | 'Orders' | 'OrderDetails'
  | 'Kitchen' | 'History'
  | 'Menu' | 'AddMenuItem' | 'Reservations' | 'Guests'
  | 'Rewards' | 'Games' | 'Analytics' | 'Staff'
  | 'Reports' | 'QR' | 'ScanQR' | 'Notifications' | 'RestaurantProfile' | 'DeliveryPartners'
  | 'SocialMedia'
  | 'Settings' | 'HelpSupport' | 'More';

export interface SocialMediaLinks {
  instagram?: string;
  facebook?: string;
  twitter?: string;
  youtube?: string;
  whatsapp?: string;
  website?: string;
  linkedin?: string;
}
export interface NavParams {
  orderId?: string;
  tableId?: string;
  guestId?: string;
  menuItemId?: string;
  /** Passed from QR Scanner to pre-filter the Orders screen by scanned table */
  scannedTableId?: string;
  scannedTableNumber?: string;
}
export interface NavigationProp {
  navigate: (screen: ScreenName, params?: NavParams) => void;
  goBack: () => void;
  params?: NavParams;
}
export type TabName = 'Dashboard' | 'Tables' | 'Orders' | 'Menu' | 'More';
export interface RestaurantUser {
  id: string;
  name: string;
  location?: string;
  ownerUsername: string;
  token?: string;
}

export interface ScreenProps extends NavigationProp {
  activeTab: TabName;
  setActiveTab: (tab: TabName) => void;
  restaurantUser?: RestaurantUser | null;
  ordersBadge?: number;
  setOrdersBadge?: React.Dispatch<React.SetStateAction<number>>;
}

