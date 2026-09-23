import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { BarChart } from '../../components/charts/BarChart';
import { ScreenProps, Order, MenuItem } from '../../types';
import { OrderService, MenuService } from '../../services/api';

const StatCard = ({ label, value, sub, color }: { label: string; value: string; sub: string; color: string }) => (
  <View style={[styles.statCard, { borderLeftColor: color, borderLeftWidth: 4 }]}>
    <Text style={styles.statLabel}>{label}</Text>
    <Text style={[styles.statValue, { color }]}>{value}</Text>
    <Text style={styles.statSub}>{sub}</Text>
  </View>
);

export const AnalyticsScreen: React.FC<ScreenProps> = ({ goBack, restaurantUser }) => {
  const [period, setPeriod] = useState<'Today' | 'Week' | 'Month'>('Week');
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const restId = restaurantUser?.id;

  useEffect(() => {
    let isMounted = true;
    const loadAnalytics = async () => {
      if (!restId) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      try {
        const [fetchedOrders, fetchedMenu] = await Promise.all([
          OrderService.getOrders(undefined, restId),
          MenuService.getMenuItems(restId),
        ]);
        if (isMounted) {
          setOrders(fetchedOrders);
          setMenuItems(fetchedMenu);
        }
      } catch (e) {
        console.error('Error fetching analytics data:', e);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    loadAnalytics();
    return () => { isMounted = false; };
  }, [restId]);

  const totalRevenue = orders.reduce((sum, o) => sum + (o.total || 0), 0);
  const completedOrders = orders.filter(o => o.status === 'completed');
  const avgTicket = completedOrders.length > 0 ? Math.round(totalRevenue / completedOrders.length) : 0;

  const barData = orders.length > 0
    ? orders.slice(-7).map((o, idx) => ({ label: `Day ${idx + 1}`, value: o.total || 0 }))
    : [
        { label: 'Mon', value: 0 },
        { label: 'Tue', value: 0 },
        { label: 'Wed', value: 0 },
        { label: 'Thu', value: 0 },
        { label: 'Fri', value: 0 },
        { label: 'Sat', value: 0 },
        { label: 'Sun', value: 0 },
      ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="ANALYTICS" showBack onBack={goBack} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

        <View style={styles.periodRow}>
          {(['Today', 'Week', 'Month'] as const).map(p => (
            <TouchableOpacity key={p} onPress={() => setPeriod(p)} style={[styles.periodBtn, period === p && styles.periodBtnActive]}>
              <Text style={[styles.periodText, period === p && styles.periodTextActive]}>{p}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {isLoading ? (
          <View style={styles.loaderBox}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.loadingText}>Computing live analytics...</Text>
          </View>
        ) : (
          <>
            <View style={styles.statsGrid}>
              <StatCard label="Revenue" value={`₹${totalRevenue.toFixed(0)}`} sub="Settled transactions" color={Colors.primary} />
              <StatCard label="Orders" value={`${orders.length}`} sub="Total order volume" color={Colors.success} />
              <StatCard label="Avg Ticket" value={`₹${avgTicket}`} sub="Average check" color={Colors.info} />
              <StatCard label="Menu Items" value={`${menuItems.length}`} sub="Active items" color={Colors.warning} />
            </View>

            <View style={styles.chartCard}>
              <Text style={styles.sectionTitle}>REVENUE BREAKDOWN</Text>
              <BarChart data={barData} width={320} height={180} barColor={Colors.primary} />
            </View>

            <Text style={styles.sectionTitle}>MENU ITEMS PERFORMANCE</Text>
            {menuItems.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>No menu items found in backend.</Text>
              </View>
            ) : (
              <View style={styles.rankCard}>
                {menuItems.slice(0, 5).map((item, idx) => (
                  <View key={item.id} style={[styles.rankRow, idx < Math.min(menuItems.length, 5) - 1 && styles.rankBorder]}>
                    <View style={[styles.rankNum, { backgroundColor: idx === 0 ? Colors.primary : Colors.background }]}>
                      <Text style={[styles.rankNumText, { color: idx === 0 ? Colors.white : Colors.textSecondary }]}>#{idx + 1}</Text>
                    </View>
                    <Text style={styles.rankName}>{item.name}</Text>
                    <View style={styles.rankRight}>
                      <Text style={styles.rankRevenue}>₹{item.price}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  loaderBox: { padding: 40, alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 250 },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  periodRow: { flexDirection: 'row', backgroundColor: Colors.white, borderRadius: 10, padding: 4, borderWidth: 1, borderColor: Colors.border, gap: 2 },
  periodBtn: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  periodBtnActive: { backgroundColor: Colors.primary },
  periodText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  periodTextActive: { color: Colors.white },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: { backgroundColor: Colors.white, borderRadius: 12, padding: 14, width: '47%', borderWidth: 1, borderColor: Colors.border },
  statLabel: { fontSize: 12, color: Colors.textSecondary, marginBottom: 6 },
  statValue: { fontSize: 22, fontWeight: '900', marginBottom: 2 },
  statSub: { fontSize: 11, color: Colors.textMuted },
  chartCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1, marginBottom: 8 },
  rankCard: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  rankRow: { flexDirection: 'row', alignItems: 'center', padding: 14, gap: 10 },
  rankBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderLight },
  rankNum: { width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  rankNumText: { fontSize: 11, fontWeight: '800' },
  rankName: { flex: 1, fontSize: 13, fontWeight: '600', color: Colors.text },
  rankRight: { alignItems: 'flex-end' },
  rankRevenue: { fontSize: 13, color: Colors.primary, fontWeight: '700' },
  emptyCard: { backgroundColor: Colors.white, borderRadius: 12, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  emptyText: { color: Colors.textSecondary, fontSize: 13 },
});
