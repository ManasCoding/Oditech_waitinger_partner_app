import React, { useEffect, useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  BackHandler,
  Platform,
  Dimensions,
} from 'react-native';
import Constants from 'expo-constants';
import Svg, { Path } from 'react-native-svg';
import { getApiBaseUrl, getLocalHostIp } from '../services/auth';

interface UpdateInfo {
  updateAvailable: boolean;
  isHardUpdate: boolean;
  currentVersion: string;
  latestVersion: string;
  title: string;
  message: string;
  releaseNotes?: string[];
  storeUrl: string;
}

export const AppUpdateModal: React.FC = () => {
  const [updateInfo, setUpdateInfo] = useState<UpdateInfo | null>(null);
  const [visible, setVisible] = useState(false);

  const currentVersion = Constants.expoConfig?.version || '1.0.0';

  const checkForUpdate = useCallback(async () => {
    try {
      const localIp = getLocalHostIp();
      const urlsToTry = [
        getApiBaseUrl(),
        'https://api.waitinger.com/api',
        `http://${localIp}:5000/api`,
        'http://10.0.2.2:5000/api',
        'http://localhost:5000/api',
      ];
      const uniqueUrls = Array.from(new Set(urlsToTry));
      const platform = Platform.OS === 'ios' ? 'ios' : 'android';

      for (const baseUrl of uniqueUrls) {
        try {
          const res = await fetch(
            `${baseUrl}/config/check-update?app=partner&version=${encodeURIComponent(
              currentVersion
            )}&platform=${platform}`,
            { method: 'GET', headers: { 'Content-Type': 'application/json' } }
          );

          if (res.ok) {
            const data = await res.json();
            if (data.success && data.updateAvailable) {
              setUpdateInfo(data);
              setVisible(true);
              return;
            }
          }
        } catch (e) {
          // Try next candidate
        }
      }
    } catch (err) {
      console.warn('[Partner AppUpdateModal] Check update error:', err);
    }
  }, [currentVersion]);

  useEffect(() => {
    checkForUpdate();
  }, [checkForUpdate]);

  // Trap back button if hard update
  useEffect(() => {
    if (!visible || !updateInfo?.isHardUpdate) return;

    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, [visible, updateInfo?.isHardUpdate]);

  if (!visible || !updateInfo) return null;

  const handleUpdate = () => {
    if (updateInfo.storeUrl) {
      Linking.openURL(updateInfo.storeUrl).catch((err) => {
        console.error('[Partner AppUpdateModal] Failed to open URL:', err);
      });
    }
  };

  const handleClose = () => {
    if (!updateInfo.isHardUpdate) {
      setVisible(false);
    }
  };

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      onRequestClose={handleClose}
    >
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Close button for soft update */}
          {!updateInfo.isHardUpdate && (
            <TouchableOpacity
              style={styles.closeBtn}
              onPress={handleClose}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Svg width={18} height={18} viewBox="0 0 24 24" fill="none">
                <Path d="M18 6L6 18M6 6l12 12" stroke="#64748B" strokeWidth="2.5" strokeLinecap="round" />
              </Svg>
            </TouchableOpacity>
          )}

          {/* Icon Circle */}
          <View style={[styles.iconCircle, updateInfo.isHardUpdate ? styles.iconHard : styles.iconSoft]}>
            <Svg width={36} height={36} viewBox="0 0 24 24" fill="none">
              {updateInfo.isHardUpdate ? (
                <>
                  <Path d="M12 9v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <Path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" stroke="#E10800" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </>
              )}
            </Svg>
          </View>

          {/* Tag & Version */}
          <View style={styles.badgeRow}>
            <View style={[styles.typeBadge, updateInfo.isHardUpdate ? styles.badgeHard : styles.badgeSoft]}>
              <Text style={[styles.typeBadgeText, updateInfo.isHardUpdate ? styles.badgeHardText : styles.badgeSoftText]}>
                {updateInfo.isHardUpdate ? 'Mandatory Update' : 'Recommended Update'}
              </Text>
            </View>
            <Text style={styles.versionTag}>v{updateInfo.latestVersion}</Text>
          </View>

          {/* Title & Message */}
          <Text style={styles.title}>{updateInfo.title || 'Partner App Update'}</Text>
          <Text style={styles.message}>{updateInfo.message}</Text>

          {/* Release Notes */}
          {Array.isArray(updateInfo.releaseNotes) && updateInfo.releaseNotes.length > 0 && (
            <View style={styles.notesBox}>
              <Text style={styles.notesHeader}>What's Included:</Text>
              {updateInfo.releaseNotes.map((note, i) => (
                <View key={i} style={styles.noteRow}>
                  <Text style={styles.bullet}>•</Text>
                  <Text style={styles.noteText}>{note}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Buttons */}
          <TouchableOpacity style={styles.updateBtn} onPress={handleUpdate} activeOpacity={0.85}>
            <Text style={styles.updateBtnText}>Update Partner App</Text>
          </TouchableOpacity>

          {!updateInfo.isHardUpdate && (
            <TouchableOpacity style={styles.laterBtn} onPress={handleClose} activeOpacity={0.7}>
              <Text style={styles.laterBtnText}>Maybe Later</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </Modal>
  );
};

const { width } = Dimensions.get('window');

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.78)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 99999,
  },
  card: {
    width: Math.min(width - 40, 380),
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 16,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  iconSoft: {
    backgroundColor: '#FEE2E2',
  },
  iconHard: {
    backgroundColor: '#FEE2E2',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeSoft: {
    backgroundColor: '#FEF2F2',
  },
  badgeHard: {
    backgroundColor: '#FEF2F2',
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  badgeSoftText: {
    color: '#E10800',
  },
  badgeHardText: {
    color: '#DC2626',
  },
  versionTag: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    textAlign: 'center',
    marginBottom: 8,
  },
  message: {
    fontSize: 14,
    color: '#475569',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 14,
  },
  notesBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  notesHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  bullet: {
    color: '#E10800',
    fontSize: 14,
    fontWeight: 'bold',
    marginRight: 6,
    marginTop: -1,
  },
  noteText: {
    fontSize: 13,
    color: '#475569',
    flex: 1,
    lineHeight: 18,
  },
  updateBtn: {
    width: '100%',
    backgroundColor: '#E10800',
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#E10800',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  updateBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  laterBtn: {
    width: '100%',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  laterBtnText: {
    color: '#64748B',
    fontSize: 14,
    fontWeight: '600',
  },
});
