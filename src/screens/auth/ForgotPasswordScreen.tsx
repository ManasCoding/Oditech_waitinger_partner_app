import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';

export const ForgotPasswordScreen = ({ onBack }: { onBack: () => void }) => (
  <SafeAreaView style={styles.container}>
    <Text style={styles.title}>Forgot Password</Text>
    <TouchableOpacity onPress={onBack} style={styles.btn}><Text style={styles.btnText}>Back to Login</Text></TouchableOpacity>
  </SafeAreaView>
);
const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: Colors.background },
  title: { fontSize: 24, fontWeight: '800', marginBottom: 20 },
  btn: { padding: 10, backgroundColor: Colors.primary, borderRadius: 8 },
  btnText: { color: Colors.white, fontWeight: '700' }
});
