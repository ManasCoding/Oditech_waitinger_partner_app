import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps } from '../../types';
import { TableService } from '../../services/api';

export const AddTableScreen: React.FC<ScreenProps> = ({ goBack, params, restaurantUser }) => {
  const insets = useSafeAreaInsets();
  const editingTableId = params?.tableId as string | undefined;
  const isEditing = !!editingTableId;

  const [tableNo, setTableNo] = useState(editingTableId || '');
  const [seats, setSeats] = useState('4');
  const [section, setSection] = useState('Main Dining');
  const [isLoading, setIsLoading] = useState(false);
  const [mongoId, setMongoId] = useState<string>('');

  const restId = restaurantUser?.id;

  useEffect(() => {
    if (isEditing && editingTableId && restId) {
      const loadTableInfo = async () => {
        setIsLoading(true);
        try {
          const table = await TableService.getTable(editingTableId, restId);
          if (table) {
            setTableNo(table.number || table.id);
            setSeats(table.seats ? table.seats.toString() : '4');
            setMongoId(table.id);
          }
        } catch (e) {
          console.error('Error fetching table details:', e);
        } finally {
          setIsLoading(false);
        }
      };
      loadTableInfo();
    }
  }, [isEditing, editingTableId, restId]);

  const handleSave = async () => {
    if (!tableNo.trim()) {
      Alert.alert('Validation Error', 'Please enter a table number/name.');
      return;
    }

    if (!restId) {
      Alert.alert('Authentication Error', 'Restaurant session not found. Please log in again.');
      return;
    }

    setIsLoading(true);
    try {
      const seatsNum = parseInt(seats, 10) || 4;
      const success = await TableService.addTable(restId, {
        id: tableNo.trim().toUpperCase(),
        seats: seatsNum,
        label: `Table ${tableNo.trim().toUpperCase()} (${seatsNum} Seats)`,
        isEdit: isEditing,
        editingId: mongoId || editingTableId,
      });

      if (success) {
        goBack();
      } else {
        Alert.alert('Error', 'Failed to save table to backend server.');
      }
    } catch (e) {
      Alert.alert('Error', 'An unexpected error occurred while saving the table.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = () => {
    if (!restId || !tableNo) return;
    Alert.alert('Delete Table', `Are you sure you want to delete Table ${tableNo}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setIsLoading(true);
          const success = await TableService.deleteTable(restId, tableNo);
          setIsLoading(false);
          if (success) {
            goBack();
          } else {
            Alert.alert('Error', 'Failed to delete table from backend server.');
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title={isEditing ? 'EDIT TABLE' : 'ADD NEW TABLE'} showBack onBack={goBack} />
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
            <Text style={styles.label}>Table Number / Name</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., T12"
              value={tableNo}
              onChangeText={setTableNo}
              autoCapitalize="characters"
              editable={!isLoading}
            />

            <Text style={styles.label}>Number of Seats</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., 4"
              keyboardType="numeric"
              value={seats}
              onChangeText={setSeats}
              editable={!isLoading}
            />

            <Text style={styles.label}>Section / Area</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Main Dining"
              value={section}
              onChangeText={setSection}
              editable={!isLoading}
            />
          </View>

          <TouchableOpacity style={[styles.saveBtn, isLoading && styles.saveBtnDisabled]} onPress={handleSave} disabled={isLoading}>
            {isLoading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <Text style={styles.saveText}>{isEditing ? 'UPDATE TABLE' : 'SAVE TABLE'}</Text>
            )}
          </TouchableOpacity>

          {isEditing && (
            <TouchableOpacity style={styles.deleteBtn} onPress={handleDelete} disabled={isLoading}>
              <Text style={styles.deleteText}>REMOVE TABLE</Text>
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
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 10, paddingVertical: 14, alignItems: 'center' },
  saveBtnDisabled: { opacity: 0.7 },
  saveText: { color: Colors.white, fontSize: 15, fontWeight: '800' },
  deleteBtn: { backgroundColor: Colors.errorLight, borderRadius: 10, paddingVertical: 14, alignItems: 'center', borderWidth: 1, borderColor: Colors.error + '40' },
  deleteText: { color: Colors.error, fontSize: 14, fontWeight: '800' },
});
