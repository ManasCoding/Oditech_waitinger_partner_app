import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps } from '../../types';

const FaqItem = ({ q, a }: { q: string; a: string }) => {
  const [open, setOpen] = React.useState(false);
  return (
    <TouchableOpacity style={styles.faqItem} onPress={() => setOpen(!open)} activeOpacity={0.8}>
      <View style={styles.faqQ}>
        <Text style={styles.faqQText}>{q}</Text>
        <Text style={styles.faqToggle}>{open ? '▲' : '▼'}</Text>
      </View>
      {open && <Text style={styles.faqA}>{a}</Text>}
    </TouchableOpacity>
  );
};

export const HelpSupportScreen: React.FC<ScreenProps> = ({ goBack }) => {
  const faqs = [
    { q: 'How do I accept an order?', a: 'Go to Orders tab > Incoming Orders and tap the ACCEPT button on a new ticket.' },
    { q: 'How do I add a new table?', a: 'Go to Tables tab and tap the + ADD TABLE button at the bottom right.' },
    { q: 'How does QR ordering work?', a: 'Each table has a unique QR code. Guests scan it to view your menu and place orders directly from their phone.' },
    { q: 'How do loyalty coins work?', a: 'Guests earn coins when they play engagement games. They can redeem coins for rewards you configure in the Rewards section.' },
    { q: 'How do I view completed bills?', a: 'Go to More > Completed History to see all settled transactions.' },
  ];

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="HELP & SUPPORT" showBack onBack={goBack} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

        <View style={styles.heroCard}>
          <Text style={styles.heroIcon}>💬</Text>
          <Text style={styles.heroTitle}>How can we help?</Text>
          <Text style={styles.heroSub}>Browse FAQs or reach us directly</Text>
        </View>

        <View style={styles.contactCard}>
          <TouchableOpacity style={styles.contactBtn} onPress={() => Alert.alert('Email Support', 'Opening support email...')}>
            <Text style={styles.contactIcon}>📧</Text>
            <View>
              <Text style={styles.contactLabel}>Email Support</Text>
              <Text style={styles.contactValue}>support@waitinger.com</Text>
            </View>
          </TouchableOpacity>
          <View style={styles.contactDivider} />
          <TouchableOpacity style={styles.contactBtn} onPress={() => Alert.alert('Call Support', 'Calling +91-800-WAITINGER...')}>
            <Text style={styles.contactIcon}>📞</Text>
            <View>
              <Text style={styles.contactLabel}>Phone Support</Text>
              <Text style={styles.contactValue}>+91 800-WAITINGER</Text>
            </View>
          </TouchableOpacity>
          <View style={styles.contactDivider} />
          <TouchableOpacity style={styles.contactBtn} onPress={() => Alert.alert('Live Chat', 'Opening live chat...')}>
            <Text style={styles.contactIcon}>💬</Text>
            <View>
              <Text style={styles.contactLabel}>Live Chat</Text>
              <Text style={styles.contactValue}>Available 9AM – 9PM</Text>
            </View>
          </TouchableOpacity>
        </View>

        <Text style={styles.sectionTitle}>FREQUENTLY ASKED QUESTIONS</Text>
        <View style={styles.faqCard}>
          {faqs.map((faq, idx) => (
            <View key={idx}>
              <FaqItem q={faq.q} a={faq.a} />
              {idx < faqs.length - 1 && <View style={styles.faqDivider} />}
            </View>
          ))}
        </View>

      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16, paddingBottom: 40 },
  heroCard: { backgroundColor: Colors.warmCard, borderRadius: 16, padding: 20, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: Colors.border },
  heroIcon: { fontSize: 40, marginBottom: 4 },
  heroTitle: { fontSize: 18, fontWeight: '800', color: Colors.text },
  heroSub: { fontSize: 13, color: Colors.textSecondary },
  contactCard: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  contactBtn: { flexDirection: 'row', alignItems: 'center', padding: 16, gap: 14 },
  contactIcon: { fontSize: 22 },
  contactLabel: { fontSize: 14, fontWeight: '700', color: Colors.text },
  contactValue: { fontSize: 12, color: Colors.primary, fontWeight: '600', marginTop: 2 },
  contactDivider: { height: 1, backgroundColor: Colors.borderLight, marginLeft: 56 },
  sectionTitle: { fontSize: 11, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1 },
  faqCard: { backgroundColor: Colors.white, borderRadius: 14, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden' },
  faqItem: { padding: 16 },
  faqQ: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  faqQText: { fontSize: 14, fontWeight: '600', color: Colors.text, flex: 1 },
  faqToggle: { fontSize: 12, color: Colors.textSecondary, marginLeft: 8 },
  faqA: { fontSize: 13, color: Colors.textSecondary, marginTop: 10, lineHeight: 20 },
  faqDivider: { height: 1, backgroundColor: Colors.borderLight },
});
