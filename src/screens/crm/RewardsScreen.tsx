import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, Reward } from '../../types';

const RewardCard = ({ reward, onToggle }: { reward: Reward; onToggle: () => void }) => (
  <View style={styles.card}>
    <View style={styles.cardTop}>
      <View style={[styles.iconBox, { backgroundColor: reward.iconColor + '20' }]}>
        <Text style={styles.rewardIcon}>🎁</Text>
      </View>
      <View style={styles.cardInfo}>
        <Text style={styles.rewardName}>{reward.name}</Text>
        <Text style={styles.rewardDesc}>{reward.description}</Text>
        <View style={styles.coinsRow}>
          <Text style={styles.coinsText}>🪙 {reward.coinsRequired} coins required</Text>
        </View>
      </View>
      <Switch value={reward.isActive} onValueChange={onToggle}
        trackColor={{ false: Colors.borderLight, true: Colors.successLight }}
        thumbColor={reward.isActive ? Colors.success : Colors.textLight} />
    </View>
    <View style={styles.cardStats}>
      <View style={styles.statPill}><Text style={styles.statPillText}>Used: {reward.usedCount}/{reward.usageLimit}</Text></View>
      <View style={styles.statPill}><Text style={styles.statPillText}>Expires: {reward.expiryDays} days</Text></View>
      {reward.discountType === 'percentage' && (
        <View style={[styles.statPill, { backgroundColor: Colors.primaryLight }]}>
          <Text style={[styles.statPillText, { color: Colors.primary }]}>{reward.discountValue}% off</Text>
        </View>
      )}
    </View>
  </View>
);

export const RewardsScreen: React.FC<ScreenProps> = ({ goBack }) => {
  const [rewards, setRewards] = useState<Reward[]>([]);

  const toggleReward = (id: string) => {
    setRewards(prev => prev.map(r => r.id === id ? { ...r, isActive: !r.isActive } : r));
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="REWARDS & LOYALTY" showBack onBack={goBack} />

      <View style={styles.statsBanner}>
        <View style={styles.statItem}><Text style={styles.statVal}>🪙 0</Text><Text style={styles.statLbl}>Coins Issued</Text></View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}><Text style={styles.statVal}>🎁 0</Text><Text style={styles.statLbl}>Coins Redeemed</Text></View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}><Text style={styles.statVal}>📈 0%</Text><Text style={styles.statLbl}>Engagement</Text></View>
      </View>

      <FlatList
        data={rewards}
        keyExtractor={i => i.id}
        contentContainerStyle={[styles.list, rewards.length === 0 && { flex: 1 }]}
        ListHeaderComponent={<Text style={styles.sectionTitle}>ACTIVE REWARDS</Text>}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🎁</Text>
            <Text style={styles.emptyTitle}>No active loyalty campaigns</Text>
            <Text style={styles.emptySub}>Loyalty coin rewards configured in backend will appear here.</Text>
          </View>
        }
        renderItem={({ item }) => <RewardCard reward={item} onToggle={() => toggleReward(item.id)} />}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  statsBanner: { flexDirection: 'row', backgroundColor: Colors.warmCard, padding: 16, borderBottomWidth: 1, borderBottomColor: Colors.border, justifyContent: 'space-around' },
  statItem: { alignItems: 'center', gap: 4 },
  statVal: { fontSize: 15, fontWeight: '800', color: Colors.text },
  statLbl: { fontSize: 11, color: Colors.textSecondary },
  statDivider: { width: 1, backgroundColor: Colors.border },
  list: { padding: 16, gap: 12 },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1, marginBottom: 8 },
  card: { backgroundColor: Colors.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: Colors.border, gap: 12 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rewardIcon: { fontSize: 22 },
  cardInfo: { flex: 1 },
  rewardName: { fontSize: 15, fontWeight: '800', color: Colors.text },
  rewardDesc: { fontSize: 12, color: Colors.textSecondary, marginBottom: 4 },
  coinsRow: { flexDirection: 'row' },
  coinsText: { fontSize: 12, fontWeight: '600', color: Colors.warning },
  cardStats: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  statPill: { backgroundColor: Colors.background, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8, borderWidth: 1, borderColor: Colors.borderLight },
  statPillText: { fontSize: 11, fontWeight: '600', color: Colors.textSecondary },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 40 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
});
