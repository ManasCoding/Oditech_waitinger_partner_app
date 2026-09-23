import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, ScreenName } from '../../types';

interface MoreItem { icon: string; label: string; screen?: ScreenName; color?: string; badge?: number; destructive?: boolean }

interface Props extends ScreenProps {
  onLogout: () => void;
}

export const MoreScreen: React.FC<Props> = ({ activeTab, setActiveTab, navigate, onLogout, restaurantUser }) => {
  const restName = restaurantUser?.name || 'Waitinger Partner';
  const restBranch = restaurantUser?.location || 'Main Operations';

  const sections: { title: string; items: MoreItem[] }[] = [
    {
      title: 'KITCHEN & ORDER MANAGEMENT',
      items: [
        { icon: '📥', label: 'Incoming Orders', screen: 'Orders', color: Colors.success },
        { icon: '🍳', label: 'Kitchen / Cooking Tickets', screen: 'Kitchen', color: Colors.warning },
        { icon: '📋', label: 'Order History', screen: 'History', color: Colors.info },
        { icon: '📷', label: 'Scan Customer QR', screen: 'ScanQR', color: Colors.primary },
      ],
    },
    {
      title: 'RESTAURANT & TABLE SETUP',
      items: [
        { icon: '🪑', label: 'Table Layout & Occupancy', screen: 'Tables', color: Colors.primary },
        { icon: '📱', label: 'Restaurant & Table QR Codes', screen: 'QR', color: Colors.info },
        { icon: '🍽️', label: 'Menu Manager', screen: 'Menu', color: Colors.warning },
        { icon: '🛵', label: 'Delivery Partners & Fleet', screen: 'DeliveryPartners', color: Colors.primary },
        { icon: '🏠', label: 'Restaurant Profile', screen: 'RestaurantProfile', color: Colors.primary },
      ],
    },
    {
      title: 'ONLINE PRESENCE & SOCIAL MEDIA',
      items: [
        { icon: '🌐', label: 'Manage Social Media', screen: 'SocialMedia', color: Colors.primary },
      ],
    },
    {
      title: 'ACCOUNT',
      items: [
        { icon: '🚪', label: 'Sign Out / Logout', color: Colors.error, destructive: true },
      ],
    },
  ];

  const handleItemPress = (item: MoreItem) => {
    if (item.destructive) {
      Alert.alert('Logout', 'Are you sure you want to sign out of the partner console?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: onLogout },
      ]);
    } else if (item.screen) {
      navigate(item.screen);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader restaurantName={restName} branch={restBranch} isOpen notificationCount={0} onNotificationPress={() => navigate('Notifications')} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Profile Banner */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{restName.charAt(0).toUpperCase()}</Text></View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{restName}</Text>
            <Text style={styles.profileBranch}>{restBranch}</Text>
            <Text style={styles.profileId}>RESTAURANT KITCHEN CONSOLE</Text>
          </View>
        </View>

        {sections.map(section => (
          <View key={section.title} style={styles.section}>
            <Text style={styles.sectionTitle}>{section.title}</Text>
            <View style={styles.sectionCard}>
              {section.items.map((item, idx) => (
                <TouchableOpacity key={item.label}
                  style={[styles.row, idx < section.items.length - 1 && styles.rowBorder]}
                  onPress={() => handleItemPress(item)}
                  activeOpacity={0.7}>
                  <View style={styles.rowLeft}>
                    <View style={[styles.iconBox, { backgroundColor: (item.color || Colors.primary) + '18' }]}>
                      <Text style={{ fontSize: 17 }}>{item.icon}</Text>
                    </View>
                    <Text style={[styles.rowLabel, item.destructive && { color: Colors.error }]}>{item.label}</Text>
                  </View>
                  <View style={styles.rowRight}>
                    {!item.destructive && (
                      <Svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <Path d="M9 18l6-6-6-6" stroke={Colors.textLight} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </Svg>
                    )}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        <Text style={styles.version}>Waitinger Partner Console • SDK 57</Text>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32, gap: 16 },
  profileCard: { backgroundColor: Colors.warmCard, borderRadius: 16, padding: 16, flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1, borderColor: Colors.border },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: Colors.primary, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: Colors.white, fontSize: 22, fontWeight: '900' },
  profileInfo: { flex: 1 },
  profileName: { fontSize: 15, fontWeight: '900', color: Colors.text, marginBottom: 1 },
  profileBranch: { fontSize: 13, color: Colors.textSecondary, marginBottom: 2 },
  profileId: { fontSize: 10, color: Colors.primary, fontWeight: '800', letterSpacing: 0.5 },
  section: { gap: 7 },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1, paddingLeft: 4 },
  sectionCard: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 13 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  rowLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 36, height: 36, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  rowLabel: { fontSize: 15, fontWeight: '600', color: Colors.text },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  version: { textAlign: 'center', fontSize: 11, color: Colors.textMuted, marginTop: 4 },
});
