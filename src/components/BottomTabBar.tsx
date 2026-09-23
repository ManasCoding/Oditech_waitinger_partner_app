import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { Colors } from '../theme/colors';
import { TabName } from '../types';

export type { TabName };

interface Props {
  activeTab: TabName;
  onTabPress: (tab: TabName) => void;
  ordersBadge?: number;
}

export const BottomTabBar: React.FC<Props> = ({ activeTab, onTabPress, ordersBadge = 0 }) => {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, Platform.OS === 'android' ? 20 : 10) + 4;

  const tabs: { name: TabName; label: string; icon: (c: string, active: boolean) => React.ReactNode }[] = [
    {
      name: 'Dashboard', label: 'Overview',
      icon: (c) => <Path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" stroke={c} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    },
    {
      name: 'Orders', label: 'Orders',
      icon: (c) => <><Path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" stroke={c} strokeWidth="2" strokeLinecap="round" fill="none" /><Path d="M9 12h6M9 16h4" stroke={c} strokeWidth="2" strokeLinecap="round" /></>
    },
    {
      name: 'Tables', label: 'Tables',
      icon: (c) => <><Rect x="3" y="3" width="7" height="7" rx="1" stroke={c} strokeWidth="2" fill="none" /><Rect x="14" y="3" width="7" height="7" rx="1" stroke={c} strokeWidth="2" fill="none" /><Rect x="14" y="14" width="7" height="7" rx="1" stroke={c} strokeWidth="2" fill="none" /><Rect x="3" y="14" width="7" height="7" rx="1" stroke={c} strokeWidth="2" fill="none" /></>
    },
    {
      name: 'Menu', label: 'Menu',
      icon: (c) => <Path d="M4 6h16M4 12h16M4 18h16" stroke={c} strokeWidth="2" strokeLinecap="round" fill="none" />
    },
    {
      name: 'More', label: 'More',
      icon: (c) => <><Circle cx="5" cy="12" r="1.5" fill={c} /><Circle cx="12" cy="12" r="1.5" fill={c} /><Circle cx="19" cy="12" r="1.5" fill={c} /></>
    },
  ];

  return (
    <View style={[styles.bar, { paddingBottom: bottomInset, minHeight: 54 + bottomInset }]}>
      {tabs.map((tab) => {
        const isActive = activeTab === tab.name;
        const color = isActive ? '#C84B20' : '#8A7A70';
        return (
          <TouchableOpacity key={tab.name} style={styles.tab} onPress={() => onTabPress(tab.name)} activeOpacity={0.8}>
            {isActive && <View style={styles.activeBar} />}
            <Svg width="22" height="22" viewBox="0 0 24 24" style={styles.icon}>
              {tab.icon(color, isActive)}
            </Svg>
            <Text style={[styles.label, isActive && styles.labelActive]}>{tab.label}</Text>
            {tab.name === 'Orders' && ordersBadge > 0 && (
              <View style={styles.badge}><Text style={styles.badgeText}>{ordersBadge > 9 ? '9+' : ordersBadge}</Text></View>
            )}
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#FAF3E8',
    borderTopWidth: 1,
    borderTopColor: '#EEDFC9',
    paddingTop: 8,
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  tab:         { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 4, position: 'relative' },
  activeBar:   { position: 'absolute', top: -8, width: 32, height: 3, backgroundColor: '#C84B20', borderRadius: 2 },
  icon:        { marginBottom: 3 },
  label:       { fontSize: 10, fontWeight: '600', color: '#8A7A70' },
  labelActive: { color: '#C84B20', fontWeight: '900' },
  badge:       { position: 'absolute', top: 0, right: 8, backgroundColor: Colors.error, borderRadius: 10, minWidth: 16, height: 16, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },
  badgeText:   { color: Colors.white, fontSize: 9, fontWeight: '800' },
});
