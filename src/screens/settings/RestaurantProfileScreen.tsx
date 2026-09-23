import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity,
  Switch, Image, Alert, ActionSheetIOS, Platform, ActivityIndicator,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps } from '../../types';
import { RestaurantService } from '../../services/api';

export const RestaurantProfileScreen: React.FC<ScreenProps> = ({ goBack, navigate, restaurantUser }) => {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState(restaurantUser?.name || '');
  const [branch, setBranch] = useState(restaurantUser?.location || 'Main Branch');
  const [phone, setPhone] = useState('+91 98765 43210');
  const [email, setEmail] = useState(`${restaurantUser?.ownerUsername || 'partner'}@waitinger.com`);
  const [cuisine, setCuisine] = useState('Indian & Odia');
  const [address, setAddress] = useState('Bhubaneswar, Odisha');
  const [openTime, setOpenTime] = useState('11:00 AM');
  const [closeTime, setCloseTime] = useState('10:30 PM');
  const [isOpen, setIsOpen] = useState(true);
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const pickFromGallery = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow photo library access to change your logo.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const pickFromCamera = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Please allow camera access to take a photo.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (!result.canceled && result.assets.length > 0) {
      setPhotoUri(result.assets[0].uri);
    }
  };

  const handleChangePhoto = () => {
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: ['Cancel', 'Take Photo', 'Choose from Library', 'Remove Photo'], destructiveButtonIndex: 3, cancelButtonIndex: 0 },
        (idx) => {
          if (idx === 1) pickFromCamera();
          else if (idx === 2) pickFromGallery();
          else if (idx === 3) setPhotoUri(null);
        },
      );
    } else {
      Alert.alert('Change Photo', 'Select an option', [
        { text: 'Take Photo', onPress: pickFromCamera },
        { text: 'Choose from Library', onPress: pickFromGallery },
        { text: 'Remove Photo', style: 'destructive', onPress: () => setPhotoUri(null) },
        { text: 'Cancel', style: 'cancel' },
      ]);
    }
  };

  const handleSave = async () => {
    if (!name.trim()) { Alert.alert('Validation', 'Restaurant name cannot be empty.'); return; }

    const restId = restaurantUser?.id;
    if (!restId) {
      Alert.alert('Error', 'Restaurant session ID not found.');
      return;
    }

    setIsLoading(true);
    try {
      const success = await RestaurantService.updateRestaurantProfile(restId, {
        name: name.trim(),
        location: branch.trim(),
        ownerUsername: restaurantUser.ownerUsername,
      });

      if (success) {
        Alert.alert('✅ Saved', 'Restaurant profile updated successfully in backend!');
      } else {
        Alert.alert('Error', 'Failed to update restaurant profile in backend.');
      }
    } catch (e) {
      Alert.alert('Error', 'An unexpected error occurred while saving profile.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="RESTAURANT PROFILE" showBack onBack={goBack} />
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

        {/* Photo / Avatar */}
        <View style={styles.avatarSection}>
          <TouchableOpacity onPress={handleChangePhoto} activeOpacity={0.85} style={styles.avatarWrap}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.avatarPhoto} />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{(name || 'R').charAt(0).toUpperCase()}</Text>
              </View>
            )}
            <View style={styles.cameraOverlay}>
              <Text style={styles.cameraIcon}>📷</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleChangePhoto} style={styles.changePhotoBtn}>
            <Text style={styles.changePhotoText}>Change Photo</Text>
          </TouchableOpacity>
          <Text style={styles.photoHint}>Tap the photo or button to update your restaurant logo</Text>
        </View>

        {/* Basic Info */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>BASIC INFO</Text>
          <View style={styles.field}>
            <Text style={styles.label}>Restaurant Name</Text>
            <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Enter restaurant name" placeholderTextColor={Colors.textMuted} editable={!isLoading} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Branch / Location</Text>
            <TextInput style={styles.input} value={branch} onChangeText={setBranch} placeholder="e.g. Bhubaneswar" placeholderTextColor={Colors.textMuted} editable={!isLoading} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Cuisine Type</Text>
            <TextInput style={styles.input} value={cuisine} onChangeText={setCuisine} placeholder="e.g. Odia & Indian" placeholderTextColor={Colors.textMuted} editable={!isLoading} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Address</Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              value={address}
              onChangeText={setAddress}
              placeholder="Full restaurant address"
              placeholderTextColor={Colors.textMuted}
              multiline
              numberOfLines={2}
              textAlignVertical="top"
              editable={!isLoading}
            />
          </View>
        </View>

        {/* Contact */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>CONTACT</Text>
          <View style={styles.field}>
            <Text style={styles.label}>Phone Number</Text>
            <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91 00000 00000" placeholderTextColor={Colors.textMuted} editable={!isLoading} />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>Email Address</Text>
            <TextInput style={styles.input} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="manager@restaurant.in" placeholderTextColor={Colors.textMuted} editable={!isLoading} />
          </View>
        </View>

        {/* Operating Hours */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>OPERATING HOURS</Text>
          <View style={styles.row2}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.label}>Opening Time</Text>
              <TextInput style={styles.input} value={openTime} onChangeText={setOpenTime} placeholder="11:00 AM" placeholderTextColor={Colors.textMuted} editable={!isLoading} />
            </View>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={styles.label}>Closing Time</Text>
              <TextInput style={styles.input} value={closeTime} onChangeText={setCloseTime} placeholder="10:30 PM" placeholderTextColor={Colors.textMuted} editable={!isLoading} />
            </View>
          </View>
          <View style={styles.switchRow}>
            <View>
              <Text style={styles.switchLabel}>Open Today</Text>
              <Text style={styles.switchSub}>{isOpen ? 'Restaurant is accepting orders' : 'Restaurant is closed'}</Text>
            </View>
            <Switch value={isOpen} onValueChange={setIsOpen}
              trackColor={{ false: Colors.errorLight, true: Colors.successLight }}
              thumbColor={isOpen ? Colors.success : Colors.error} disabled={isLoading} />
          </View>
        </View>

        <TouchableOpacity
          style={styles.socialMediaBtn}
          onPress={() => navigate('SocialMedia')}
          activeOpacity={0.8}
        >
          <View style={styles.socialMediaBtnContent}>
            <View>
              <Text style={styles.socialMediaBtnTitle}>Manage Social Media Handles</Text>
              <Text style={styles.socialMediaBtnSub}>Configure Instagram, Facebook, X, WhatsApp & more</Text>
            </View>
            <Text style={styles.socialMediaBtnArrow}>→</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.saveBtn, isLoading && styles.saveBtnDisabled]} onPress={handleSave} activeOpacity={0.85} disabled={isLoading}>
          {isLoading ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.saveText}>SAVE CHANGES</Text>
          )}
        </TouchableOpacity>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  avatarSection: { alignItems: 'center', gap: 10, paddingVertical: 8 },
  avatarWrap: { position: 'relative' },
  avatarPhoto: { width: 96, height: 96, borderRadius: 48, borderWidth: 3, borderColor: Colors.primary },
  avatar: { width: 96, height: 96, borderRadius: 48, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: Colors.primaryLight },
  avatarText: { color: Colors.white, fontSize: 40, fontWeight: '900' },
  cameraOverlay: { position: 'absolute', bottom: 0, right: 0, backgroundColor: Colors.white, borderRadius: 14, width: 28, height: 28, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: Colors.border },
  cameraIcon: { fontSize: 14 },
  changePhotoBtn: { borderWidth: 1.5, borderColor: Colors.primary, borderRadius: 8, paddingHorizontal: 18, paddingVertical: 8 },
  changePhotoText: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  photoHint: { fontSize: 11, color: Colors.textMuted, textAlign: 'center' },
  card: { backgroundColor: Colors.white, borderRadius: 14, padding: 16, borderWidth: 1, borderColor: Colors.border, gap: 14 },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1 },
  field: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary },
  input: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 8, paddingHorizontal: 12, height: 44, fontSize: 14, color: Colors.text },
  multilineInput: { height: 72, paddingTop: 12 },
  row2: { flexDirection: 'row', gap: 12 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabel: { fontSize: 14, fontWeight: '700', color: Colors.text },
  switchSub: { fontSize: 11, color: Colors.textSecondary, marginTop: 2 },
  socialMediaBtn: {
    backgroundColor: Colors.white,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderLeftWidth: 4,
    borderLeftColor: Colors.primary,
  },
  socialMediaBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  socialMediaBtnTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 2,
  },
  socialMediaBtnSub: {
    fontSize: 11,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  socialMediaBtnArrow: {
    fontSize: 18,
    color: Colors.primary,
    fontWeight: '900',
    marginLeft: 8,
  },
  saveBtn: { backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  saveBtnDisabled: { opacity: 0.7 },
  saveText: { color: Colors.white, fontSize: 15, fontWeight: '900', letterSpacing: 0.5 },
});
