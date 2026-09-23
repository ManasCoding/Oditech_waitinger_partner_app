import React, { useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, StatusBar as RNStatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { Colors } from '../theme/colors';

interface Props {
  restaurantName?: string;
  branch?: string;
  isOpen?: boolean;
  notificationCount?: number;
  onNotificationPress?: () => void;
  onBranchPress?: () => void;
  title?: string;
  showBack?: boolean;
  onBack?: () => void;
}

export const AppHeader: React.FC<Props> = ({
  restaurantName = 'WAITINGER PARTNER',
  branch = 'Bhubaneswar',
  isOpen = true,
  notificationCount = 0,
  onNotificationPress,
  onBranchPress,
  title,
  showBack,
  onBack,
}) => {
  const insets = useSafeAreaInsets();
  const androidStatusHeight = RNStatusBar.currentHeight || 28;
  const topPadding = Platform.OS === 'android' ? Math.max(insets.top, androidStatusHeight) : Math.max(insets.top, 20);

  useEffect(() => {
    if (Platform.OS === 'android') {
      RNStatusBar.setBarStyle('dark-content');
      RNStatusBar.setBackgroundColor('#FFFFFF');
    }
  }, []);

  if (title) {
    return (
      <View style={[styles.header, { paddingTop: topPadding + 6 }]}>
        {showBack && (
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <Path d="M15 19l-7-7 7-7" stroke={Colors.text} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
          </TouchableOpacity>
        )}
        <Text style={styles.titleText}>{title}</Text>
        {notificationCount > 0 ? (
          <TouchableOpacity onPress={onNotificationPress} style={styles.bellBtn}>
            <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke={Colors.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <View style={styles.badge}><Text style={styles.badgeText}>{notificationCount > 9 ? '9+' : notificationCount}</Text></View>
          </TouchableOpacity>
        ) : <View style={{ width: 38 }} />}
      </View>
    );
  }

  return (
    <View style={[styles.header, { paddingTop: topPadding + 6 }]}>
      <View style={styles.left}>
        <View style={styles.logoBox}>
          <Svg width="26" height="26" viewBox="0 0 100 100" fill="none">
            <Rect x="5" y="5" width="90" height="90" rx="22" fill="#FFF0E6" stroke="#FF6500" strokeWidth="4" />
            <Circle cx="50" cy="28" r="7" fill="#FF6500" />
            <Path d="M26 44 L39 76 L50 54 L61 76 L74 44" stroke="#FF6500" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          </Svg>
        </View>
        <View>
          <View style={styles.brandRow}>
            <Text style={styles.appName}>WAITINGER</Text>
            <View style={styles.partnerBadge}>
              <Text style={styles.partnerBadgeText}>PARTNER</Text>
            </View>
          </View>
          <TouchableOpacity style={styles.branchRow} onPress={onBranchPress}>
            <Svg width="11" height="11" viewBox="0 0 24 24" fill="none">
              <Path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill={Colors.primary} />
            </Svg>
            <Text style={styles.branchName}>{typeof restaurantName === 'string' ? restaurantName : 'WAITINGER PARTNER'}</Text>
            <Text style={styles.branchText}>• {typeof branch === 'string' ? branch : (typeof branch === 'object' && branch ? ((branch as any).city || (branch as any).address || 'Bhubaneswar') : 'Bhubaneswar')}</Text>
          </TouchableOpacity>
        </View>
      </View>
      <TouchableOpacity onPress={onNotificationPress} style={styles.bellBtn}>
        <Svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <Path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0" stroke={Colors.text} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
        {notificationCount > 0 && (
          <View style={styles.badge}><Text style={styles.badgeText}>{notificationCount > 9 ? '9+' : notificationCount}</Text></View>
        )}
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingBottom: 12,
    backgroundColor: '#FAF3E8', borderBottomWidth: 1, borderBottomColor: '#EEDFC9',
  },
  left:       { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox:    { width: 38, height: 38, borderRadius: 10, borderWidth: 1.5, borderColor: Colors.primary, backgroundColor: '#FFF8EF', alignItems: 'center', justifyContent: 'center' },
  brandRow:   { flexDirection: 'row', alignItems: 'center', gap: 6 },
  appName:    { fontSize: 16, fontWeight: '900', color: '#C84B20', letterSpacing: 0.5 },
  partnerBadge: { backgroundColor: '#C84B20', borderRadius: 4, paddingHorizontal: 5, paddingVertical: 1.5 },
  partnerBadgeText: { color: '#FFFFFF', fontSize: 8, fontWeight: '900', letterSpacing: 0.5 },
  branchName: { fontSize: 11, fontWeight: '800', color: Colors.text, letterSpacing: 0.3, textTransform: 'uppercase' },
  branchRow:  { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
  branchText: { fontSize: 11, color: Colors.textSecondary, fontWeight: '500' },
  bellBtn:    { position: 'relative', padding: 6, width: 38, alignItems: 'center' },
  badge:      { position: 'absolute', top: 2, right: 2, backgroundColor: Colors.error, borderRadius: 10, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText:  { color: Colors.white, fontSize: 9, fontWeight: '800' },
  backBtn:    { padding: 4, marginRight: 4 },
  titleText:  { fontSize: 18, fontWeight: '900', color: '#C84B20', flex: 1, letterSpacing: 0.3 },
});
