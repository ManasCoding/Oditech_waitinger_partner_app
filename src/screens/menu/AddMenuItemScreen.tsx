import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Switch, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, MenuItem } from '../../types';
import { MenuService } from '../../services/api';

const CATEGORIES = ['Starter', 'Main Course', 'Dessert', 'Beverage', 'Breads', 'Specials', 'Other'];

export const AddMenuItemScreen: React.FC<ScreenProps> = ({ goBack, params, restaurantUser }) => {
  const insets = useSafeAreaInsets();
  const menuItemId = params?.menuItemId as string | undefined;
  const isEditing = !!menuItemId;

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState('Main Course');
  const [image, setImage] = useState('');
  const [isVeg, setIsVeg] = useState(true);
  const [isLoading, setIsLoading] = useState(false);

  const restId = restaurantUser?.id;

  useEffect(() => {
    if (isEditing && menuItemId && restId) {
      const loadItemDetails = async () => {
        setIsLoading(true);
        try {
          const items = await MenuService.getMenuItems(restId);
          const item = items.find(i => i.id === menuItemId);
          if (item) {
            setName(item.name || '');
            setPrice(item.price ? item.price.toString() : '');
            setDesc(item.description || '');
            setCategory(item.category || 'Main Course');
            setImage(item.imageUrl || '');
            setIsVeg(item.foodType === 'veg');
          }
        } catch (e) {
          console.error('Error fetching menu item details:', e);
        } finally {
          setIsLoading(false);
        }
      };
      loadItemDetails();
    }
  }, [isEditing, menuItemId, restId]);

  const handleSave = async () => {
    if (!name.trim() || !price.trim()) {
      Alert.alert('Validation Error', 'Please enter both item name and price.');
      return;
    }

    const priceNum = parseFloat(price);
    if (isNaN(priceNum) || priceNum <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid positive price.');
      return;
    }

    if (!restId) {
      Alert.alert('Authentication Error', 'Restaurant session not found. Please log in again.');
      return;
    }

    setIsLoading(true);
    try {
      const itemData = {
        name: name.trim(),
        price: priceNum,
        desc: desc.trim(),
        category,
        diet: isVeg ? 'veg' : 'non-veg',
        image: image.trim(),
      };

      let success = false;
      if (isEditing && menuItemId) {
        success = await MenuService.updateMenuItem(restId, { ...itemData, id: menuItemId });
      } else {
        success = await MenuService.addMenuItem(restId, itemData);
      }

      if (success) {
        goBack();
      } else {
        Alert.alert('Error', 'Failed to save menu item to backend server.');
      }
    } catch (e) {
      Alert.alert('Error', 'An unexpected error occurred while saving the menu item.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = () => {
    if (!restId || !menuItemId) return;
    Alert.alert('Delete Food Item', `Are you sure you want to remove ${name} from backend?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setIsLoading(true);
          const success = await MenuService.deleteMenuItem(restId, menuItemId);
          setIsLoading(false);
          if (success) {
            goBack();
          } else {
            Alert.alert('Error', 'Failed to delete menu item from backend server.');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title={isEditing ? 'EDIT FOOD ITEM' : 'ADD FOOD ITEM'} showBack onBack={goBack} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 24 : 16) + 60 },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.card}>
          <Text style={styles.label}>Dish Name *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Signature Butter Chicken"
            value={name}
            onChangeText={setName}
            editable={!isLoading}
          />

          <Text style={styles.label}>Price (₹) *</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. 280"
            keyboardType="numeric"
            value={price}
            onChangeText={setPrice}
            editable={!isLoading}
          />

          <Text style={styles.label}>Category</Text>
          <View style={styles.categoryPillRow}>
            {CATEGORIES.map(cat => {
              const isSel = category.toLowerCase() === cat.toLowerCase();
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.categoryPill, isSel && styles.categoryPillSelected]}
                  onPress={() => setCategory(cat)}
                  disabled={isLoading}
                >
                  <Text style={[styles.categoryPillText, isSel && styles.categoryPillTextSelected]}>{cat}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TextInput
            style={styles.input}
            placeholder="Or type custom category..."
            value={category}
            onChangeText={setCategory}
            editable={!isLoading}
          />

          <Text style={styles.label}>Dish Image URL (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="https://images.unsplash.com/..."
            value={image}
            onChangeText={setImage}
            autoCapitalize="none"
            editable={!isLoading}
          />

          <Text style={styles.label}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Brief description of culinary ingredients and preparation..."
            multiline
            numberOfLines={3}
            value={desc}
            onChangeText={setDesc}
            editable={!isLoading}
          />

          <View style={styles.switchRow}>
            <Text style={styles.switchLabel}>Dietary Tag</Text>
            <View style={styles.dietRow}>
              <Text style={[styles.dietText, isVeg ? styles.dietVeg : styles.dietNonVeg]}>
                {isVeg ? '🟢 Veg' : '🔴 Non-Veg'}
              </Text>
              <Switch
                value={isVeg}
                onValueChange={setIsVeg}
                trackColor={{ false: Colors.errorLight, true: Colors.successLight }}
                thumbColor={isVeg ? Colors.success : Colors.error}
                disabled={isLoading}
              />
            </View>
          </View>
        </View>

        <TouchableOpacity style={[styles.saveBtn, isLoading && styles.saveBtnDisabled]} onPress={handleSave} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.saveText}>{isEditing ? 'UPDATE ITEM' : 'SAVE ITEM'}</Text>
          )}
        </TouchableOpacity>

        {isEditing && (
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} disabled={isLoading}>
            <Text style={styles.deleteText}>REMOVE DISH</Text>
          </TouchableOpacity>
        )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16 },
  card: { backgroundColor: Colors.white, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: Colors.border, gap: 12 },
  label: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  input: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, height: 44, fontSize: 15, color: Colors.text },
  textArea: { height: 80, paddingTop: 10, textAlignVertical: 'top' },
  categoryPillRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 4 },
  categoryPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border },
  categoryPillSelected: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  categoryPillText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary },
  categoryPillTextSelected: { color: Colors.white },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  switchLabel: { fontSize: 14, fontWeight: '600', color: Colors.text },
  dietRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dietText: { fontSize: 13, fontWeight: '800' },
  dietVeg: { color: Colors.success },
  dietNonVeg: { color: Colors.error },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  saveBtnDisabled: { opacity: 0.7 },
  saveText: { color: Colors.white, fontSize: 15, fontWeight: '800' },
  deleteBtn: { backgroundColor: Colors.errorLight, borderRadius: 10, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.error + '40' },
  deleteText: { color: Colors.error, fontSize: 14, fontWeight: '800' },
});
