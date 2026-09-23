import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface Props { status: string; size?: 'sm' | 'md'; }

const STATUS_CONFIG: Record<string, { bg: string; text: string; label: string }> = {
  new:        { bg: '#FFF0E6', text: '#FF6500', label: 'New' },
  accepted:   { bg: '#DBEAFE', text: '#3B82F6', label: 'Accepted' },
  preparing:  { bg: '#FEF6E6', text: '#F5A623', label: 'Preparing' },
  ready:      { bg: '#E6F7F1', text: '#00A86B', label: 'Ready' },
  served:     { bg: '#DBEAFE', text: '#3B82F6', label: 'Served' },
  completed:  { bg: '#F3F4F6', text: '#77736D', label: 'Completed' },
  cancelled:  { bg: '#FEE2E2', text: '#EF4444', label: 'Cancelled' },
  available:  { bg: '#E6F7F1', text: '#00A86B', label: 'Available' },
  occupied:   { bg: '#FFF0E6', text: '#FF6500', label: 'Occupied' },
  reserved:   { bg: '#DBEAFE', text: '#3B82F6', label: 'Reserved' },
  cleaning:   { bg: '#FEF6E6', text: '#F5A623', label: 'Cleaning' },
  needs_attention: { bg: '#FEE2E2', text: '#EF4444', label: 'Attention!' },
  confirmed:  { bg: '#E6F7F1', text: '#00A86B', label: 'Confirmed' },
  pending:    { bg: '#FEF6E6', text: '#F5A623', label: 'Pending' },
  no_show:    { bg: '#FEE2E2', text: '#EF4444', label: 'No Show' },
  seated:     { bg: '#DBEAFE', text: '#3B82F6', label: 'Seated' },
  waiting:    { bg: '#FFF0E6', text: '#FF6500', label: 'Waiting' },
  notified:   { bg: '#EDE9FE', text: '#8B5CF6', label: 'Notified' },
  active:     { bg: '#E6F7F1', text: '#00A86B', label: 'Active' },
  inactive:   { bg: '#F3F4F6', text: '#77736D', label: 'Inactive' },
  on_leave:   { bg: '#FEF6E6', text: '#F5A623', label: 'On Leave' },
  open:       { bg: '#E6F7F1', text: '#00A86B', label: '? Open' },
  closed:     { bg: '#FEE2E2', text: '#EF4444', label: '? Closed' },
};

export const StatusBadge: React.FC<Props> = ({ status, size = 'md' }) => {
  const config = STATUS_CONFIG[status] ?? { bg: '#F3F4F6', text: '#77736D', label: status };
  return (
    <View style={[styles.badge, { backgroundColor: config.bg }, size === 'sm' && styles.sm]}>
      <Text style={[styles.text, { color: config.text }, size === 'sm' && styles.smText]}>
        {config.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 100, alignSelf: 'flex-start' },
  sm:   { paddingHorizontal: 7, paddingVertical: 2 },
  text: { fontSize: 12, fontWeight: '600' },
  smText: { fontSize: 10 },
});
