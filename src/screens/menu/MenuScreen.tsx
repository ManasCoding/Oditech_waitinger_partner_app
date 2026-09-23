import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { FilterChips } from '../../components/FilterChips';
import { ScreenProps, MenuItem } from '../../types';
import { MenuService } from '../../services/api';

const DietTag = ({ type }: { type: string }) => {
  const isVeg = type === 'veg' || type === 'vegan';
  return (
    <View style={[styles.dietTag, { borderColor: isVeg ? Colors.success : Colors.error }]}>
      <View style={[styles.dietDot, { backgroundColor: isVeg ? Colors.success : Colors.error }]} />
    </View>
  );
};

const MenuItemCard = ({ item, onEdit, onDelete }: { item: MenuItem; onEdit: () => void; onDelete: () => void }) => (
  <View style={[styles.itemCard, !item.isAvailable && styles.itemUnavailable]}>
    <View style={[styles.itemImageContainer, { backgroundColor: item.imageColor || Colors.primaryLight }]}>
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.foodImage} resizeMode="cover" />
      ) : (
        <Text style={{ fontSize: 22 }}>🍽️</Text>
      )}
    </View>
    <View style={styles.itemBody}>
      <View style={styles.itemTagRow}>
        <DietTag type={item.foodType} />
        <View style={styles.categoryTag}>
          <Text style={styles.categoryText}>{item.foodType === 'veg' ? 'VEG' : 'NON-VEG'}</Text>
        </View>
        <View style={[styles.categoryTag, { backgroundColor: Colors.infoLight }]}>
          <Text style={[styles.categoryText, { color: Colors.info }]}>{(item.category || 'MAIN COURSE').toUpperCase()}</Text>
        </View>
      </View>
      <Text style={styles.itemName}>{item.name}</Text>
      <Text style={styles.itemDesc} numberOfLines={2}>{item.description}</Text>
      <View style={styles.itemFooter}>
        <Text style={styles.itemPrice}>₹{(item.price || 0).toFixed(2)}</Text>
        <View style={[styles.availBadge, { backgroundColor: item.isAvailable ? Colors.successLight : Colors.errorLight }]}>
          <Text style={[styles.availText, { color: item.isAvailable ? Colors.success : Colors.error }]}>
            {item.isAvailable ? 'Available' : 'Unavailable'}
          </Text>
        </View>
      </View>
    </View>
    <View style={styles.itemActions}>
      <TouchableOpacity style={styles.editBtn} onPress={onEdit}>
        <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <Path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" stroke={Colors.primary} strokeWidth="2" strokeLinecap="round" />
        </Svg>
      </TouchableOpacity>
      <TouchableOpacity style={styles.deleteBtn} onPress={onDelete}>
        <Svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <Path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" stroke={Colors.error} strokeWidth="2" strokeLinecap="round" />
        </Svg>
      </TouchableOpacity>
    </View>
  </View>
);

export const MenuScreen: React.FC<ScreenProps> = ({ activeTab, setActiveTab, navigate, restaurantUser }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<string>('All');
  const categories = ['All', 'Starter', 'Main Course', 'Dessert', 'Beverage', 'Breads', 'Specials'];
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const restId = restaurantUser?.id;

  const loadMenu = async () => {
    if (!restId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const fetched = await MenuService.getMenuItems(restId);
      setMenuItems(fetched);
    } catch (e) {
      console.error('Error fetching menu items:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadMenu();
  }, [restId]);

  const handleDelete = (id: string, name: string) => {
    if (!restId) return;
    Alert.alert('Delete Food Item', `Are you sure you want to remove ${name} from backend?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const success = await MenuService.deleteMenuItem(restId, id);
          if (success) {
            loadMenu();
          } else {
            Alert.alert('Error', 'Failed to delete menu item from backend server.');
          }
        },
      },
    ]);
  };

  const filtered = menuItems.filter(m => {
    const matchCat = filter === 'All' || (m.category || '').toLowerCase().includes(filter.toLowerCase());
    const matchSearch = (m.name || '').toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="MENU MANAGER" notificationCount={0} />
      <View style={styles.addBar}>
        <TouchableOpacity style={styles.addBtn} onPress={() => navigate('AddMenuItem')}>
          <Text style={styles.addBtnText}>+ ADD FOOD ITEM</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.topBar}>
        <View style={styles.searchRow}>
          <Svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
            <Path d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" stroke={Colors.textLight} strokeWidth="2" strokeLinecap="round" />
          </Svg>
          <TextInput
            style={styles.searchInput}
            placeholder="Search food menu..."
            placeholderTextColor={Colors.textLight}
            value={search}
            onChangeText={setSearch}
          />
        </View>
        <FilterChips options={categories} selected={filter} onSelect={setFilter} />
      </View>

      {isLoading ? (
        <View style={styles.loaderBox}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Fetching menu items from backend...</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={i => i.id}
          contentContainerStyle={[styles.list, filtered.length === 0 && { flex: 1 }]}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>🍽️</Text>
              <Text style={styles.emptyTitle}>No menu items found in backend</Text>
            </View>
          }
          renderItem={({ item }) => (
            <MenuItemCard
              item={item}
              onEdit={() => navigate('AddMenuItem', { menuItemId: item.id })}
              onDelete={() => handleDelete(item.id, item.name)}
            />
          )}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  addBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  addBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center' },
  addBtnText: { color: Colors.white, fontWeight: '800', fontSize: 14 },
  topBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: Colors.border },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.background, borderRadius: 10, paddingHorizontal: 12, height: 40, marginBottom: 10, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: 13, color: Colors.text },
  loaderBox: { flex: 1, padding: 40, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  list: { padding: 12, paddingBottom: 32, gap: 10 },
  itemCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 12, flexDirection: 'row', borderWidth: 1, borderColor: Colors.border },
  itemUnavailable: { opacity: 0.6 },
  itemImageContainer: { width: 72, height: 72, borderRadius: 10, marginRight: 12, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  foodImage: { width: '100%', height: '100%' },
  itemBody: { flex: 1 },
  itemTagRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 5 },
  dietTag: { width: 16, height: 16, borderRadius: 3, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  dietDot: { width: 8, height: 8, borderRadius: 4 },
  categoryTag: { backgroundColor: Colors.warmCard, borderRadius: 5, paddingHorizontal: 6, paddingVertical: 2 },
  categoryText: { fontSize: 9, fontWeight: '800', color: Colors.primary },
  itemName: { fontSize: 14, fontWeight: '800', color: Colors.text, marginBottom: 3 },
  itemDesc: { fontSize: 12, color: Colors.textSecondary, lineHeight: 16, marginBottom: 8 },
  itemFooter: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  itemPrice: { fontSize: 16, fontWeight: '900', color: Colors.primary },
  availBadge: { borderRadius: 6, paddingHorizontal: 7, paddingVertical: 3 },
  availText: { fontSize: 10, fontWeight: '700' },
  itemActions: { gap: 8, paddingLeft: 10 },
  editBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  deleteBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: Colors.errorLight, alignItems: 'center', justifyContent: 'center' },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 10 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 16, fontWeight: '600', color: Colors.textSecondary },
});
