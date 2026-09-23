import { Table, Order, MenuItem, Guest, WaitlistGuest, Reservation, Staff, Reward, Game, AppNotification, SocialMediaLinks } from '../types';
import { getApiBaseUrl, getLocalHostIp, AuthService } from './auth';

export { AuthService };

/**
 * Smart fetch wrapper that tries local URLs first, then falls back to cloud backend.
 */
export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const localIp = getLocalHostIp();
  const urlsToTry = [
    getApiBaseUrl(),
    `http://${localIp}:5000/api`,
    'http://10.0.2.2:5000/api',
    'http://localhost:5000/api',

  ];

  const uniqueUrls = Array.from(new Set(urlsToTry));
  let lastError: any = null;

  for (const baseUrl of uniqueUrls) {
    try {
      const endpoint = path.startsWith('/') ? path : `/${path}`;
      const res = await fetch(`${baseUrl}${endpoint}`, options);
      return res;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('Network request failed');
}

export const TableService = {
  getTables: async (restaurantId?: string): Promise<Table[]> => {
    if (!restaurantId) return [];
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/tables`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data.map((t: any) => ({
            id: t.id || t._id,
            number: t.id,
            seats: t.seats || 4,
            status: (t.status?.toLowerCase() === 'occupied' ? 'occupied' : 'available') as Table['status'],
            section: 'Main Dining',
          }));
        }
      }
    } catch (e) {
      console.error('Error fetching tables from backend:', e);
    }
    return [];
  },

  getTable: async (id: string, restaurantId?: string): Promise<Table | undefined> => {
    const tables = await TableService.getTables(restaurantId);
    return tables.find(t => t.id === id);
  },

  addTable: async (restaurantId: string, tableData: { id: string; seats: number; label?: string; isEdit?: boolean; editingId?: string }): Promise<boolean> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/tables`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(tableData),
      });
      return res.ok;
    } catch (e) {
      console.error('Error adding table:', e);
      return false;
    }
  },

  updateTableStatus: async (restaurantId: string, tableId: string, status: 'Available' | 'Occupied'): Promise<boolean> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/tables`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableId, action: 'setStatus', status }),
      });
      return res.ok;
    } catch (e) {
      console.error('Error updating table status:', e);
      return false;
    }
  },

  deleteTable: async (restaurantId: string, tableId: string): Promise<boolean> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/tables`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tableId, action: 'delete' }),
      });
      return res.ok;
    } catch (e) {
      console.error('Error deleting table:', e);
      return false;
    }
  },
};

export const OrderService = {
  getOrders: async (status?: Order['status'], restaurantId?: string): Promise<Order[]> => {
    if (!restaurantId) return [];
    try {
      const res = await apiFetch(`/orders?restaurantId=${restaurantId}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          const uniqueMap = new Map<string, Order>();
          data.forEach((o: any) => {
            const idKey = o.orderId || o._id;
            if (!idKey) return;

            const rawStatusStr = (o.status || '').toString();
            const rawStatus = rawStatusStr.toLowerCase();
            let mappedStatus: Order['status'] = 'new';

            if (
              rawStatus === 'preparing' ||
              rawStatus === 'accepted' ||
              rawStatus.includes('out for delivery') ||
              rawStatus.includes('assigned')
            ) {
              mappedStatus = 'preparing';
            } else if (
              rawStatus === 'ready' ||
              rawStatus === 'served' ||
              rawStatus.includes('settlement') ||
              rawStatus.includes('payment')
            ) {
              mappedStatus = 'ready';
            } else if (rawStatus === 'completed' || rawStatus === 'settled') {
              mappedStatus = 'completed';
            } else if (rawStatus === 'delivered') {
              mappedStatus = 'ready';
            } else if (rawStatus === 'declined' || rawStatus === 'cancelled') {
              mappedStatus = 'cancelled';
            } else {
              mappedStatus = 'new';
            }

            let formattedAddr: string | undefined = undefined;
            if (o.deliveryAddress) {
              if (typeof o.deliveryAddress === 'string') {
                formattedAddr = o.deliveryAddress;
              } else if (typeof o.deliveryAddress === 'object') {
                const a = o.deliveryAddress;
                formattedAddr = a.fullAddress || a.address || a.line1 || [a.houseNo, a.street, a.city, a.pincode].filter(Boolean).join(', ') || undefined;
              }
            }

            const itemObj: Order = {
              id: idKey,
              orderNumber: o.orderId ? `#${o.orderId.replace('ORD-', '')}` : '#1001',
              tableId: o.tableId,
              tableNumber: o.tableNumber || (o.tableId ? `Table ${o.tableId}` : (o.diningMode === 'delivery' ? '🛵 Delivery' : 'Takeaway')),
              customerName: o.username || 'Guest Diner',
              type: (o.diningMode === 'delivery' || o.diningMode === 'pickup' ? 'takeaway' : 'dine_in') as Order['type'],
              diningMode: o.diningMode,
              riderId: o.riderId || (o.assignedRider ? (o.assignedRider._id || o.assignedRider.id || o.assignedRider) : undefined),
              riderName: o.riderName || (o.assignedRider ? (o.assignedRider.fullName || o.assignedRider.username) : undefined),
              riderPhone: o.riderPhone || (o.assignedRider ? o.assignedRider.phone : undefined),
              deliveryAddress: formattedAddr,
              status: mappedStatus,
              rawStatus: rawStatusStr,
              items: (o.items || []).map((item: any, idx: number) => ({
                id: item.itemId || `${idx}`,
                menuItemId: item.itemId || '',
                name: item.name || 'Food Item',
                quantity: item.qty || 1,
                price: item.price || item.unitPrice || 0,
                imageColor: '#FF6500',
              })),
              subtotal: o.total || 0,
              discount: o.discountAmount || 0,
              tax: 0,
              total: o.finalTotal || o.total || 0,
              placedAt: o.placedAt ? new Date(o.placedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
              placedAtTimestamp: typeof o.placedAt === 'number' ? o.placedAt : (o.placedAt ? new Date(o.placedAt).getTime() : Date.now()),
              prepDurationMinutes: o.prepDurationMinutes || 25,
              deliveryDurationMinutes: o.deliveryDurationMinutes || 0,
            };

            uniqueMap.set(idKey, itemObj);
          });

          const mapped = Array.from(uniqueMap.values());
          return status ? mapped.filter(o => o.status === status) : mapped;
        }
      }
    } catch (e) {
      console.error('Error fetching orders from backend:', e);
    }
    return [];
  },

  getOrder: async (id: string, restaurantId?: string): Promise<Order | undefined> => {
    const orders = await OrderService.getOrders(undefined, restaurantId);
    return orders.find(o => o.id === id);
  },

  updateOrderStatus: async (
    orderId: string,
    status: string,
    prepDurationMinutes?: number,
    deliveryDurationMinutes?: number
  ): Promise<boolean> => {
    try {
      let backendStatus = status;
      if (status === 'preparing') backendStatus = 'Preparing';
      else if (status === 'ready') backendStatus = 'Ready';
      else if (status === 'served') backendStatus = 'Served';
      else if (status === 'completed' || status === 'settled') backendStatus = 'Completed';
      else if (status === 'cancelled' || status === 'declined') backendStatus = 'Declined';
      else if (status === 'accepted') backendStatus = 'Preparing';

      const payload: any = { status: backendStatus };
      if (typeof prepDurationMinutes === 'number') payload.prepDurationMinutes = prepDurationMinutes;
      if (typeof deliveryDurationMinutes === 'number') payload.deliveryDurationMinutes = deliveryDurationMinutes;

      const res = await apiFetch(`/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      return res.ok;
    } catch (e) {
      console.error('Error updating order status:', e);
      return false;
    }
  },

  cancelOrder: async (orderId: string): Promise<boolean> => {
    try {
      const res = await apiFetch(`/orders/${orderId}`, {
        method: 'DELETE',
      });
      return res.ok;
    } catch (e) {
      console.error('Error cancelling order:', e);
      return false;
    }
  },
};

export const MenuService = {
  getMenuItems: async (restaurantId?: string): Promise<MenuItem[]> => {
    if (!restaurantId) return [];
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/menu`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data.map((item: any) => ({
            id: item.id || item._id,
            name: item.name,
            description: item.desc || '',
            price: item.price || 0,
            category: (item.category || 'Main Course') as MenuItem['category'],
            imageColor: '#FF6500',
            imageUrl: item.image,
            prepTime: 15,
            isAvailable: true,
            foodType: (item.diet === 'veg' ? 'veg' : 'non_veg') as MenuItem['foodType'],
            spiceLevel: 'medium',
            ingredients: [],
          }));
        }
      }
    } catch (e) {
      console.error('Error fetching menu items from backend:', e);
    }
    return [];
  },

  addMenuItem: async (restaurantId: string, item: { name: string; price: number; desc?: string; category?: string; diet?: string; image?: string }): Promise<boolean> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/menu`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(item),
      });
      return res.ok;
    } catch (e) {
      console.error('Error adding menu item:', e);
      return false;
    }
  },

  updateMenuItem: async (restaurantId: string, item: { id: string; name: string; price: number; desc?: string; category?: string; diet?: string; image?: string }): Promise<boolean> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/menu`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...item, isEdit: true }),
      });
      return res.ok;
    } catch (e) {
      console.error('Error updating menu item:', e);
      return false;
    }
  },

  deleteMenuItem: async (restaurantId: string, itemId: string): Promise<boolean> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/menu`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, action: 'delete' }),
      });
      return res.ok;
    } catch (e) {
      console.error('Error deleting menu item:', e);
      return false;
    }
  },
};

export const RestaurantService = {
  getRestaurantProfile: async (restaurantId: string): Promise<any | null> => {
    try {
      const res = await apiFetch('/restaurants');
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          return data.find((r: any) => r.id === restaurantId || r._id === restaurantId) || null;
        }
      }
    } catch (e) {
      console.error('Error fetching restaurant profile:', e);
    }
    return null;
  },

  updateRestaurantProfile: async (restaurantId: string, profileData: { name?: string; location?: string; ownerUsername?: string }): Promise<boolean> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData),
      });
      return res.ok;
    } catch (e) {
      console.error('Error updating restaurant profile:', e);
      return false;
    }
  },
};

export const SocialMediaService = {
  getSocialMedia: async (restaurantId: string): Promise<SocialMediaLinks | null> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/social-media`);
      if (res.ok) {
        const data = await res.json();
        return data.socialMedia || null;
      }
    } catch (e) {
      console.error('Error fetching social media handles:', e);
    }
    return null;
  },

  updateSocialMedia: async (
    restaurantId: string,
    socialMedia: SocialMediaLinks
  ): Promise<{ success: boolean; error?: string; socialMedia?: SocialMediaLinks }> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/social-media`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ socialMedia }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        return { success: true, socialMedia: data.socialMedia };
      }
      return { success: false, error: data.error || 'Failed to update social media handles' };
    } catch (e: any) {
      console.error('Error updating social media handles:', e);
      return { success: false, error: e?.message || 'Network request failed' };
    }
  },
};

export const GuestService = {
  getGuests: async (): Promise<Guest[]> => [],
  getGuest: async (): Promise<Guest | undefined> => undefined,
};

export const WaitlistService = {
  getWaitlist: async (): Promise<WaitlistGuest[]> => [],
  addToWaitlist: async (guest: Omit<WaitlistGuest, 'id'>): Promise<WaitlistGuest> => ({ ...guest, id: Date.now().toString() }),
  removeFromWaitlist: async (): Promise<boolean> => true,
  seatGuest: async (): Promise<boolean> => true,
  notifyGuest: async (): Promise<boolean> => true,
};

export const ReservationService = {
  getReservations: async (): Promise<Reservation[]> => [],
  addReservation: async (res: Omit<Reservation, 'id' | 'createdAt'>): Promise<Reservation> => ({ ...res, id: Date.now().toString(), createdAt: new Date().toISOString() }),
  updateReservationStatus: async (): Promise<boolean> => true,
};

export const StaffService = {
  getStaff: async (): Promise<Staff[]> => [],
};

export const RewardService = {
  getRewards: async (): Promise<Reward[]> => [],
};

export const GameService = {
  getGames: async (): Promise<Game[]> => [],
  toggleGame: async (): Promise<boolean> => true,
};

export const NotificationService = {
  getNotifications: async (restaurantId?: string): Promise<{ notifications: AppNotification[]; unreadCount: number }> => {
    if (!restaurantId) return { notifications: [], unreadCount: 0 };
    try {
      const res = await apiFetch(`/notifications?recipientType=restaurant&recipientId=${encodeURIComponent(restaurantId)}`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.notifications)) {
          const mapped: AppNotification[] = json.notifications.map((n: any) => ({
            id: n._id || n.id,
            type: n.type || 'order',
            title: n.title,
            message: n.message,
            isRead: !!n.isRead,
            createdAt: n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now',
          }));
          return { notifications: mapped, unreadCount: Number(json.unreadCount) || 0 };
        }
      }
    } catch (e) {
      console.error('Error fetching notifications from backend:', e);
    }
    return { notifications: [], unreadCount: 0 };
  },

  markAsRead: async (id: string): Promise<boolean> => {
    try {
      const res = await apiFetch(`/notifications/${id}/read`, { method: 'PUT' });
      return res.ok;
    } catch (e) {
      console.error('Error marking notification read:', e);
      return false;
    }
  },

  markAllAsRead: async (restaurantId: string): Promise<boolean> => {
    try {
      const res = await apiFetch('/notifications/read-all', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipientType: 'restaurant', recipientId: restaurantId }),
      });
      return res.ok;
    } catch (e) {
      console.error('Error marking all notifications read:', e);
      return false;
    }
  },

  registerPushToken: async (token: string, platform: string, restaurantId?: string): Promise<boolean> => {
    if (!restaurantId || !token) return false;
    try {
      const res = await apiFetch('/notifications/register-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          platform,
          recipientType: 'restaurant',
          recipientId: restaurantId,
        }),
      });
      return res.ok;
    } catch (e) {
      console.warn('Register push token warning:', e);
      return false;
    }
  },
};

export const DeliveryPartnerService = {
  getDeliveryPartners: async (restaurantId: string): Promise<any[]> => {
    if (!restaurantId) return [];
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/delivery-partners`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && Array.isArray(json.riders)) {
          return json.riders;
        }
      }
    } catch (e) {
      console.error('Error fetching delivery partners:', e);
    }
    return [];
  },

  createDeliveryPartner: async (
    restaurantId: string,
    riderData: { username: string; password: string; fullName: string; phone: string; email: string; vehicleType: string; vehicleNumber: string }
  ): Promise<{ success: boolean; rider?: any; error?: string }> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/delivery-partners`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(riderData),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        return { success: true, rider: json.rider };
      }
      return { success: false, error: json.error || 'Failed to create delivery partner' };
    } catch (e: any) {
      console.error('Error creating delivery partner:', e);
      return { success: false, error: e?.message || 'Network error' };
    }
  },

  assignRiderToOrder: async (orderId: string, riderId: string): Promise<{ success: boolean; message?: string; error?: string }> => {
    try {
      const res = await apiFetch(`/orders/${orderId}/assign-rider`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ riderId }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        return { success: true, message: json.message };
      }
      return { success: false, error: json.error || 'Failed to assign rider' };
    } catch (e: any) {
      console.error('Error assigning rider:', e);
      return { success: false, error: e?.message || 'Network error' };
    }
  },

  updateDeliveryPartner: async (
    restaurantId: string,
    riderId: string,
    riderData: { fullName?: string; phone?: string; email?: string; vehicleType?: string; vehicleNumber?: string }
  ): Promise<{ success: boolean; rider?: any; error?: string }> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/delivery-partners/${riderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(riderData),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        return { success: true, rider: json.rider };
      }
      return { success: false, error: json.error || 'Failed to update delivery partner' };
    } catch (e: any) {
      console.error('Error updating delivery partner:', e);
      return { success: false, error: e?.message || 'Network error' };
    }
  },

  deleteDeliveryPartner: async (
    restaurantId: string,
    riderId: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await apiFetch(`/restaurants/${restaurantId}/delivery-partners/${riderId}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (res.ok && json.success) {
        return { success: true };
      }
      return { success: false, error: json.error || 'Failed to delete delivery partner' };
    } catch (e: any) {
      console.error('Error deleting delivery partner:', e);
      return { success: false, error: e?.message || 'Network error' };
    }
  },
};
