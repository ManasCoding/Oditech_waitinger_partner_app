import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Colors } from '../theme/colors';

interface Props {
  visible: boolean;
  orderNumber: string;
  orderType: string;
  onCancel: () => void;
  onConfirm: (prepMins: number, deliveryMins: number) => void;
}

export const PrepTimeModal: React.FC<Props> = ({
  visible,
  orderNumber,
  orderType,
  onCancel,
  onConfirm,
}) => {
  const [prepMins, setPrepMins] = useState('25');
  const [deliveryMins, setDeliveryMins] = useState('15');

  const presetTimes = [15, 20, 25, 30, 45];
  const isDelivery = orderType === 'takeaway';

  const handleConfirm = () => {
    const p = parseInt(prepMins, 10) || 25;
    const d = isDelivery ? (parseInt(deliveryMins, 10) || 15) : 0;
    onConfirm(p, d);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.dialog}>
          <Text style={styles.title}>Accept Order {orderNumber}</Text>
          <Text style={styles.subtitle}>Set estimated preparation time for the kitchen</Text>

          {/* Prep Duration Options */}
          <Text style={styles.label}>Kitchen Prep Time (Minutes)</Text>
          <View style={styles.presetRow}>
            {presetTimes.map((time) => (
              <TouchableOpacity
                key={time}
                style={[styles.presetBtn, prepMins === String(time) && styles.presetBtnActive]}
                onPress={() => setPrepMins(String(time))}
              >
                <Text style={[styles.presetText, prepMins === String(time) && styles.presetTextActive]}>
                  {time}m
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TextInput
            style={styles.input}
            keyboardType="numeric"
            value={prepMins}
            onChangeText={setPrepMins}
            placeholder="Custom prep time in mins"
          />

          {isDelivery && (
            <>
              <Text style={[styles.label, { marginTop: 12 }]}>Delivery / Transit Time (Minutes)</Text>
              <TextInput
                style={styles.input}
                keyboardType="numeric"
                value={deliveryMins}
                onChangeText={setDeliveryMins}
                placeholder="Transit time in mins"
              />
            </>
          )}

          <View style={styles.actions}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onCancel}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm}>
              <Text style={styles.confirmText}>Accept & Start Cooking</Text>
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 20 },
  dialog: { width: '100%', maxWidth: 360, backgroundColor: Colors.white, borderRadius: 20, padding: 20, borderWidth: 1, borderColor: Colors.border },
  title: { fontSize: 18, fontWeight: '900', color: Colors.text, marginBottom: 4 },
  subtitle: { fontSize: 13, color: Colors.textSecondary, marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginBottom: 8, textTransform: 'uppercase' },
  presetRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  presetBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  presetBtnActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  presetText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  presetTextActive: { color: Colors.white },
  input: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 10, paddingHorizontal: 14, height: 44, fontSize: 14, color: Colors.text },
  actions: { flexDirection: 'row', gap: 10, marginTop: 20 },
  cancelBtn: { flex: 1, paddingVertical: 12, borderRadius: 10, borderWidth: 1, borderColor: Colors.border, alignItems: 'center' },
  cancelText: { fontSize: 13, fontWeight: '700', color: Colors.textSecondary },
  confirmBtn: { flex: 1.5, paddingVertical: 12, borderRadius: 10, backgroundColor: Colors.primary, alignItems: 'center' },
  confirmText: { fontSize: 13, fontWeight: '800', color: Colors.white },
});
