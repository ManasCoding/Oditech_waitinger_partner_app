import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle } from 'react-native';
import { Colors } from '../theme/colors';

interface Props {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export const PrimaryButton: React.FC<Props> = ({
  title, onPress, variant = 'primary', size = 'md', disabled, fullWidth, style,
}) => {
  const vs = variant;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.82}
      style={[
        styles.base,
        styles[size],
        vs === 'primary' && styles.primary,
        vs === 'secondary' && styles.secondary,
        vs === 'danger' && styles.danger,
        vs === 'ghost' && styles.ghost,
        fullWidth && styles.full,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text style={[
        styles.text,
        styles[`${size}Text` as 'smText' | 'mdText' | 'lgText'],
        vs === 'secondary' && styles.secondaryText,
        vs === 'danger' && styles.dangerText,
        vs === 'ghost' && styles.ghostText,
      ]}>
        {title}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base:          { borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 },
  sm:            { paddingHorizontal: 12, paddingVertical: 7 },
  md:            { paddingHorizontal: 20, paddingVertical: 13 },
  lg:            { paddingHorizontal: 28, paddingVertical: 16 },
  primary:       { backgroundColor: Colors.primary, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 4 },
  secondary:     { backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.primary },
  danger:        { backgroundColor: Colors.error },
  ghost:         { backgroundColor: 'transparent' },
  full:          { alignSelf: 'stretch' },
  disabled:      { opacity: 0.5 },
  text:          { color: Colors.white, fontWeight: '700' },
  smText:        { fontSize: 13 },
  mdText:        { fontSize: 15 },
  lgText:        { fontSize: 16 },
  secondaryText: { color: Colors.primary },
  dangerText:    { color: Colors.white },
  ghostText:     { color: Colors.primary },
});
