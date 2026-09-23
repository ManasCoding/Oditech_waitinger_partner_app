import React from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { Colors } from '../theme/colors';

interface Props {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onFilterPress?: () => void;
}

export const SearchBar: React.FC<Props> = ({ value, onChangeText, placeholder = 'Search...', onFilterPress }) => (
  <View style={styles.container}>
    <Svg width="18" height="18" viewBox="0 0 24 24" fill="none" style={styles.icon}>
      <Circle cx="11" cy="11" r="8" stroke={Colors.textLight} strokeWidth="2" />
      <Path d="M21 21l-4.35-4.35" stroke={Colors.textLight} strokeWidth="2" strokeLinecap="round" />
    </Svg>
    <TextInput
      style={styles.input}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Colors.textLight}
    />
    {onFilterPress && (
      <TouchableOpacity onPress={onFilterPress} style={styles.filterBtn}>
        <Svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <Path d="M4 6h16M7 12h10M10 18h4" stroke={Colors.textSecondary} strokeWidth="2" strokeLinecap="round" />
        </Svg>
      </TouchableOpacity>
    )}
  </View>
);

const styles = StyleSheet.create({
  container: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.backgroundAlt, borderRadius: 12, paddingHorizontal: 12, height: 46, marginBottom: 12 },
  icon:      { marginRight: 8 },
  input:     { flex: 1, fontSize: 14, color: Colors.text },
  filterBtn: { marginLeft: 8, padding: 2 },
});
