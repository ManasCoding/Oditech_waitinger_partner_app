import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Modal,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps } from '../../types';
import { DeliveryPartnerService } from '../../services/api';

export const DeliveryPartnersScreen: React.FC<ScreenProps> = ({
  activeTab,
  setActiveTab,
  navigate,
  goBack,
  restaurantUser,
}) => {
  const restId = restaurantUser?.id || '';
  const restName = restaurantUser?.name || 'Waitinger Partner';
  const restBranch = restaurantUser?.location || 'Main Operations';

  const [riders, setRiders] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [editingRiderId, setEditingRiderId] = useState<string>('');

  // Form states
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [vehicleType, setVehicleType] = useState('bike');
  const [vehicleNumber, setVehicleNumber] = useState('');

  const fetchRiders = async () => {
    if (!restId) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    try {
      const list = await DeliveryPartnerService.getDeliveryPartners(restId);
      setRiders(list);
    } catch (e) {
      console.error('Error loading riders:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRiders();
  }, [restId]);

  const resetForm = () => {
    setFullName('');
    setUsername('');
    setPassword('');
    setPhone('');
    setEmail('');
    setVehicleType('bike');
    setVehicleNumber('');
    setIsEditMode(false);
    setEditingRiderId('');
  };

  const handleOpenCreateModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (rider: any) => {
    setIsEditMode(true);
    setEditingRiderId(rider._id || rider.id);
    setFullName(rider.fullName || '');
    setUsername(rider.username || '');
    setPassword('');
    setPhone(rider.phone || '');
    setEmail(rider.email || '');
    setVehicleType(rider.vehicleType || 'bike');
    setVehicleNumber(rider.vehicleNumber || '');
    setIsModalOpen(true);
  };

  const handleCreateRider = async () => {
    if (!fullName.trim() || !username.trim() || !password.trim() || !phone.trim() || !email.trim() || !vehicleNumber.trim()) {
      Alert.alert('Required Fields', 'Please fill in all required fields: Full Name, Username, Password, Phone, Email, and Vehicle Registration Number.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await DeliveryPartnerService.createDeliveryPartner(restId, {
        fullName: fullName.trim(),
        username: username.trim(),
        password: password.trim(),
        phone: phone.trim(),
        email: email.trim(),
        vehicleType,
        vehicleNumber: vehicleNumber.trim(),
      });

      if (res.success) {
        Alert.alert('Rider Account Created', `Delivery partner account created successfully!\n\nUsername: ${username}\nPassword: ${password}`);
        setIsModalOpen(false);
        resetForm();
        fetchRiders();
      } else {
        Alert.alert('Creation Failed', res.error || 'Failed to create delivery partner account.');
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Network error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateRider = async () => {
    if (!fullName.trim() || !phone.trim() || !email.trim() || !vehicleNumber.trim()) {
      Alert.alert('Required Fields', 'Please fill in Full Name, Phone, Email, and Vehicle Registration Number.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await DeliveryPartnerService.updateDeliveryPartner(restId, editingRiderId, {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        vehicleType,
        vehicleNumber: vehicleNumber.trim(),
      });

      if (res.success) {
        Alert.alert('Updated', 'Delivery partner details updated successfully!');
        setIsModalOpen(false);
        resetForm();
        fetchRiders();
      } else {
        Alert.alert('Update Failed', res.error || 'Failed to update delivery partner.');
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'Network error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteRider = (rider: any) => {
    const riderId = rider._id || rider.id;
    if (rider.availability === 'on_delivery') {
      Alert.alert('Cannot Delete', 'This rider is currently on a delivery. Please wait until the delivery is completed.');
      return;
    }

    Alert.alert(
      'Delete Delivery Partner',
      `Are you sure you want to delete ${rider.fullName}? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              const res = await DeliveryPartnerService.deleteDeliveryPartner(restId, riderId);
              if (res.success) {
                Alert.alert('Deleted', `${rider.fullName} has been removed from your delivery fleet.`);
                fetchRiders();
              } else {
                Alert.alert('Delete Failed', res.error || 'Failed to delete delivery partner.');
              }
            } catch (e: any) {
              Alert.alert('Error', e?.message || 'Network error');
            }
          },
        },
      ]
    );
  };

  const getAvailabilityStyle = (availability: string) => {
    if (availability === 'on_delivery') return { bg: styles.statusBusy, text: '#92400e' };
    if (availability === 'online') return { bg: styles.statusOnline, text: '#15803d' };
    return { bg: styles.statusOffline, text: '#6b7280' };
  };

  const getAvailabilityLabel = (availability: string) => {
    if (availability === 'on_delivery') return 'ON DELIVERY';
    if (availability === 'online') return 'ONLINE';
    return 'OFFLINE';
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader
        restaurantName={restName}
        branch={restBranch}
        isOpen
        notificationCount={0}
        onNotificationPress={() => navigate('Notifications')}
      />

      <View style={styles.headerBar}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <Text style={styles.backBtnText}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>DELIVERY PARTNERS</Text>
        <TouchableOpacity style={styles.addBtn} onPress={handleOpenCreateModal}>
          <Text style={styles.addBtnText}>+ Add Rider</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={Colors.primary} />
          <Text style={styles.loadingText}>Loading delivery partners...</Text>
        </View>
      ) : (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <View style={styles.infoBanner}>
            <Text style={styles.infoBannerTitle}>🛵 Restaurant Delivery Fleet</Text>
            <Text style={styles.infoBannerSub}>
              Create delivery partner credentials here. Your riders can log into the Delivery Partner App using these credentials to receive assigned delivery orders.
            </Text>
          </View>

          {riders.length === 0 ? (
            <View style={styles.emptyBox}>
              <Text style={styles.emptyIcon}>🛵</Text>
              <Text style={styles.emptyTitle}>No Delivery Partners Created</Text>
              <Text style={styles.emptySub}>Tap "+ Add Rider" above to create credentials for your delivery partners.</Text>
            </View>
          ) : (
            riders.map((rider, idx) => {
              const avail = getAvailabilityStyle(rider.availability);
              const availLabel = getAvailabilityLabel(rider.availability);
              return (
                <View key={rider._id || rider.id || `${idx}`} style={styles.riderCard}>
                  <View style={styles.riderHeader}>
                    <View style={styles.avatarBox}>
                      <Text style={styles.avatarText}>{(rider.fullName || 'Rider').charAt(0).toUpperCase()}</Text>
                    </View>
                    <View style={styles.riderInfo}>
                      <Text style={styles.riderName}>{rider.fullName}</Text>
                      <Text style={styles.riderMeta}>Username: {rider.username} • 📞 {rider.phone}</Text>
                      <Text style={styles.riderVehicle}>
                        {rider.vehicleType || 'Bike'} • {rider.vehicleNumber || 'No reg number'}
                      </Text>
                    </View>
                    <View style={[styles.statusBadge, avail.bg]}>
                      <Text style={[styles.statusBadgeText, { color: avail.text }]}>
                        {availLabel}
                      </Text>
                    </View>
                  </View>

                  {/* Edit & Delete Buttons */}
                  <View style={styles.riderActions}>
                    <TouchableOpacity style={styles.editBtn} onPress={() => handleOpenEditModal(rider)}>
                      <Text style={styles.editBtnText}>✏️ Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDeleteRider(rider)}>
                      <Text style={styles.deleteBtnText}>🗑️ Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Create / Edit Delivery Partner Modal */}
      <Modal visible={isModalOpen} transparent animationType="slide" onRequestClose={() => { setIsModalOpen(false); resetForm(); }}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalOverlay}
        >
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{isEditMode ? 'EDIT RIDER DETAILS' : 'CREATE RIDER CREDENTIALS'}</Text>
              <TouchableOpacity onPress={() => { setIsModalOpen(false); resetForm(); }}>
                <Text style={styles.closeText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={{ maxHeight: 380 }}
              contentContainerStyle={{ paddingBottom: 16 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.inputGroup}>
                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. Rahul Sharma"
                  value={fullName}
                  onChangeText={setFullName}
                />
              </View>

              {!isEditMode && (
                <>
                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Login Username *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g. rahul_rider"
                      autoCapitalize="none"
                      value={username}
                      onChangeText={setUsername}
                    />
                  </View>

                  <View style={styles.inputGroup}>
                    <Text style={styles.label}>Login Password *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter login password"
                      secureTextEntry
                      value={password}
                      onChangeText={setPassword}
                    />
                  </View>
                </>
              )}

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Phone Number *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="+91 9876543210"
                  keyboardType="phone-pad"
                  value={phone}
                  onChangeText={setPhone}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Email Address *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. rahul@delivery.waitinger.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Vehicle Type *</Text>
                <View style={styles.vehicleRow}>
                  {[
                    { label: 'Bike', value: 'bike' },
                    { label: 'Scooter', value: 'scooter' },
                    { label: 'Electric Cycle', value: 'bicycle' },
                  ].map((v) => (
                    <TouchableOpacity
                      key={v.value}
                      style={[styles.vehiclePill, vehicleType === v.value && styles.vehiclePillActive]}
                      onPress={() => setVehicleType(v.value)}
                    >
                      <Text style={[styles.vehiclePillText, vehicleType === v.value && styles.vehiclePillTextActive]}>{v.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Vehicle Registration Number *</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. MH 02 AB 1234"
                  autoCapitalize="characters"
                  value={vehicleNumber}
                  onChangeText={setVehicleNumber}
                />
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelModalBtn} onPress={() => { setIsModalOpen(false); resetForm(); }}>
                <Text style={styles.cancelModalText}>CANCEL</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitModalBtn}
                onPress={isEditMode ? handleUpdateRider : handleCreateRider}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.submitModalText}>{isEditMode ? 'SAVE CHANGES' : 'CREATE RIDER'}</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  backBtn: { paddingVertical: 4, paddingHorizontal: 8 },
  backBtnText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  headerTitle: { fontSize: 15, fontWeight: '900', color: Colors.text },
  addBtn: { backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  addBtnText: { color: '#ffffff', fontSize: 12, fontWeight: '800' },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loadingText: { marginTop: 10, fontSize: 13, color: Colors.textSecondary },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12, paddingBottom: 32 },
  infoBanner: { backgroundColor: '#fff7ed', borderRadius: 14, padding: 14, borderWidth: 1, borderColor: '#ffedd5' },
  infoBannerTitle: { fontSize: 14, fontWeight: '800', color: Colors.primary, marginBottom: 4 },
  infoBannerSub: { fontSize: 12, color: Colors.textSecondary, lineHeight: 18 },
  emptyBox: { backgroundColor: Colors.white, borderRadius: 14, padding: 30, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  emptyIcon: { fontSize: 36, marginBottom: 8 },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: Colors.text },
  emptySub: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', marginTop: 4 },
  riderCard: { backgroundColor: Colors.white, borderRadius: 14, padding: 14, borderWidth: 1, borderColor: Colors.border },
  riderHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatarBox: { width: 44, height: 44, borderRadius: 22, backgroundColor: Colors.primary + '20', alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '900', color: Colors.primary },
  riderInfo: { flex: 1 },
  riderName: { fontSize: 15, fontWeight: '800', color: Colors.text },
  riderMeta: { fontSize: 12, color: Colors.textSecondary, marginTop: 2 },
  riderVehicle: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusOnline: { backgroundColor: '#dcfce7' },
  statusBusy: { backgroundColor: '#fef3c7' },
  statusOffline: { backgroundColor: '#f3f4f6' },
  statusBadgeText: { fontSize: 9, fontWeight: '900' },
  riderActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  editBtn: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#eff6ff',
    borderWidth: 1,
    borderColor: '#3b82f6' + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtnText: { fontSize: 12, fontWeight: '800', color: '#1d4ed8' },
  deleteBtn: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#ef4444' + '30',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtnText: { fontSize: 12, fontWeight: '800', color: '#dc2626' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', paddingHorizontal: 20 },
  modalCard: { backgroundColor: Colors.white, borderRadius: 20, padding: 20, gap: 14 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontSize: 15, fontWeight: '900', color: Colors.text },
  closeText: { fontSize: 18, fontWeight: '800', color: Colors.textMuted },
  inputGroup: { marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.text, marginBottom: 4 },
  input: { height: 44, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, fontSize: 14, color: Colors.text },
  vehicleRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  vehiclePill: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, borderWidth: 1, borderColor: Colors.border },
  vehiclePillActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  vehiclePillText: { fontSize: 12, fontWeight: '700', color: Colors.text },
  vehiclePillTextActive: { color: '#ffffff' },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 10 },
  cancelModalBtn: { flex: 1, height: 44, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center', justifyContent: 'center' },
  cancelModalText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  submitModalBtn: { flex: 1.5, height: 44, borderRadius: 10, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  submitModalText: { fontSize: 13, fontWeight: '900', color: '#ffffff' },
});
