import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors } from '../theme/colors';

interface HeaderProps {
  restaurantName?: string;
  onMenuPress?: () => void;
  onNotificationPress?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  restaurantName = 'The Italian Bistro',
  onMenuPress,
  onNotificationPress,
}) => {
  return (
    <View style={styles.container}>
      {/* Hamburger */}
      <TouchableOpacity onPress={onMenuPress} style={styles.iconBtn}>
        <View style={styles.hamburgerLine} />
        <View style={styles.hamburgerLine} />
        <View style={styles.hamburgerLine} />
      </TouchableOpacity>

      {/* Restaurant Name */}
      <TouchableOpacity style={styles.nameRow}>
        <Text style={styles.restaurantName}>{restaurantName}</Text>
        <Text style={styles.chevron}>  ▾</Text>
      </TouchableOpacity>

      {/* Bell Icon */}
      <TouchableOpacity onPress={onNotificationPress} style={styles.iconBtn}>
        <View style={styles.bellWrapper}>
          <Text style={styles.bellIcon}>🔔</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Colors.white,
  },
  iconBtn: {
    padding: 6,
    width: 40,
    alignItems: 'center',
  },
  hamburgerLine: {
    width: 22,
    height: 2,
    backgroundColor: Colors.text,
    borderRadius: 2,
    marginVertical: 2.5,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  restaurantName: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.text,
  },
  chevron: {
    fontSize: 13,
    color: Colors.text,
  },
  bellWrapper: {
    position: 'relative',
  },
  bellIcon: {
    fontSize: 22,
  },
});
