import React, { useRef, useState } from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, View, NativeSyntheticEvent, NativeScrollEvent } from 'react-native';
import { Colors } from '../theme/colors';

interface Props {
  options: string[];
  selected: string;
  onSelect: (option: string) => void;
}

export const FilterChips: React.FC<Props> = ({ options, selected, onSelect }) => {
  const [scrollIndicatorPos, setScrollIndicatorPos] = useState(0);
  const [indicatorWidth, setIndicatorWidth] = useState(0);
  const scrollViewWidth = useRef(0);
  const contentWidth = useRef(0);

  const handleScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
    contentWidth.current = contentSize.width;
    scrollViewWidth.current = layoutMeasurement.width;
    
    const scrollRatio = layoutMeasurement.width / contentSize.width;
    const newIndicatorWidth = layoutMeasurement.width * scrollRatio;
    const maxScroll = contentSize.width - layoutMeasurement.width;
    const scrollPos = maxScroll > 0 ? (contentOffset.x / maxScroll) * (layoutMeasurement.width - newIndicatorWidth) : 0;
    
    setScrollIndicatorPos(scrollPos);
    setIndicatorWidth(newIndicatorWidth);
  };

  const handleLayout = (e: any) => {
    const width = e.nativeEvent.layout.width;
    scrollViewWidth.current = width;
    setIndicatorWidth(width * 0.5);
  };

  const isScrollable = options.length > 4;

  return (
    <View style={styles.wrapper} onLayout={handleLayout}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      >
        {options.map(opt => (
          <TouchableOpacity
            key={opt}
            onPress={() => onSelect(opt)}
            style={[styles.chip, opt === selected && styles.chipActive]}
          >
            <Text style={[styles.text, opt === selected && styles.textActive]}>{opt}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {isScrollable && (
        <View style={styles.trackBar}>
          <View style={[styles.slider, { width: indicatorWidth || 80, transform: [{ translateX: scrollIndicatorPos }] }]} />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper:      { paddingBottom: 4 },
  row:          { paddingBottom: 8, gap: 8, paddingHorizontal: 2 },
  chip:         { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 100, backgroundColor: Colors.white, borderWidth: 1.5, borderColor: Colors.border },
  chipActive:   { backgroundColor: Colors.primary, borderColor: Colors.primary },
  text:         { fontSize: 13, fontWeight: '600', color: Colors.textSecondary },
  textActive:   { color: Colors.white },
  trackBar:     { height: 3, backgroundColor: Colors.borderLight, borderRadius: 2, marginHorizontal: 2, overflow: 'hidden' },
  slider:       { height: 3, backgroundColor: Colors.primary, borderRadius: 2, opacity: 0.6 },
});
