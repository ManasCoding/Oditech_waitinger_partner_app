import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, Guest } from '../../types';

export const GuestsScreen: React.FC<ScreenProps> = ({ goBack }) => {
  const [search, setSearch] = useState('');
  const [guests] = useState<Guest[]>([]);

  const filtered = guests.filter(g => g.name.toLowerCase().includes(search.toLowerCase()) || g.phone.includes(search));

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="GUESTS DIRECTORY" showBack onBack={goBack} />
      <View style={styles.topBar}>
        <View style={styles.searchRow}>
          <Svg width="15" height="15" viewBox="0 0 24 24" fill="none" style={{ marginRight: 8 }}>
            <Path d="M21 21l-4.35-4.35M17 11A6 6 0 115 11a6 6 0 0112 0z" stroke={Colors.textLight} strokeWidth="2" strokeLinecap="round" />
          </Svg>
          <TextInput style={styles.searchInput} placeholder="Search guests..." placeholderTextColor={Colors.textLight} value={search} onChangeText={setSearch} />
        </View>
      </View>

      <FlatList
        data={filtered}
        keyExtractor={i => i.id}
        contentContainerStyle={[styles.list, filtered.length === 0 && { flex: 1 }]}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>👤</Text>
            <Text style={styles.emptyTitle}>No registered guests</Text>
            <Text style={styles.emptySub}>Guest CRM profiles will appear as customers place online orders.</Text>
          </View>
        }
        renderItem={() => null}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  topBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border },
  searchRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.background, borderRadius: 10, paddingHorizontal: 12, height: 40, borderWidth: 1, borderColor: Colors.border },
  searchInput: { flex: 1, fontSize: 13, color: Colors.text },
  list: { padding: 16, gap: 12 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 40 },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: Colors.text },
  emptySub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center' },
});
