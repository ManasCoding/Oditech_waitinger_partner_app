import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  ActivityIndicator,
  Animated,
  Platform,
} from 'react-native';
import { CameraView, useCameraPermissions, BarcodeScanningResult } from 'expo-camera';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../theme/colors';
import { ScreenProps } from '../../types';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const SCAN_BOX_SIZE = Math.min(SCREEN_WIDTH * 0.72, 280);

interface ParsedQrResult {
  app?: string;
  type?: string;
  restaurantId?: string;
  restaurantName?: string;
  tableId?: string;
  tableNumber?: string;
}

/**
 * Parse raw QR string — validates it is a Waitinger QR payload (JSON with app:'waitinger').
 * Returns structured data on success, or null for invalid/non-Waitinger QR codes.
 */
function parseWaitingerQr(raw: string): ParsedQrResult | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  try {
    const data = JSON.parse(trimmed);
    if (data.app === 'waitinger' && (data.restaurantId || data.restoId)) {
      return {
        app: data.app,
        type: data.type || 'restaurant',
        restaurantId: String(data.restaurantId || data.restoId),
        restaurantName: data.restaurantName || data.name || undefined,
        tableId: data.tableId ? String(data.tableId) : undefined,
        tableNumber: data.tableNumber ? String(data.tableNumber) : undefined,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export const QRScannerScreen: React.FC<ScreenProps> = ({ navigate, goBack, restaurantUser }) => {
  const insets = useSafeAreaInsets();
  const bottomInset =
    Platform.OS === 'android'
      ? Math.max(insets.bottom > 0 ? insets.bottom + 8 : 36, 36)
      : Math.max(insets.bottom, 12) + 4;

  const [permission, requestPermission] = useCameraPermissions();
  const [hasScanned, setHasScanned] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [torchOn, setTorchOn] = useState(false);

  // Inline success / error banners (no Alert dialogs)
  const [successBanner, setSuccessBanner] = useState<{ title: string; sub: string } | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  // Animated laser scan line
  const laserAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(laserAnim, {
          toValue: SCAN_BOX_SIZE - 4,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(laserAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [laserAnim]);

  const resetScanner = useCallback(() => {
    setHasScanned(false);
    setIsProcessing(false);
    setSuccessBanner(null);
    setErrorBanner(null);
  }, []);

  const handleBarcodeScanned = useCallback(
    (result: BarcodeScanningResult) => {
      if (hasScanned || isProcessing) return;
      setHasScanned(true);
      setIsProcessing(true);

      const parsed = parseWaitingerQr(result.data);

      if (!parsed || !parsed.restaurantId) {
        // -- INVALID QR — show inline red error banner, auto-reset after 3s --
        setErrorBanner(
          'Not a valid Waitinger QR code. Please scan a Waitinger restaurant or table QR standee.'
        );
        setIsProcessing(false);
        setTimeout(resetScanner, 3000);
        return;
      }

      // -- VALID Waitinger QR --
      const tableLabel = parsed.tableNumber
        ? (parsed.tableNumber.toLowerCase().startsWith('table')
            ? parsed.tableNumber
            : `Table ${parsed.tableNumber}`)
        : null;
      const restoName = parsed.restaurantName || restaurantUser?.name || 'Waitinger Restaurant';

      setIsProcessing(false);
      setSuccessBanner({
        title: tableLabel ? `${tableLabel} — ${restoName}` : restoName,
        sub: tableLabel
          ? `Navigating to orders for ${tableLabel}...`
          : 'Restaurant QR scanned. Opening orders...',
      });

      // Navigate to Orders screen filtered by scanned table (if applicable)
      setTimeout(() => {
        navigate('Orders', {
          scannedTableId: parsed.tableId,
          scannedTableNumber: parsed.tableNumber,
        });
        resetScanner();
      }, 1200);
    },
    [hasScanned, isProcessing, navigate, resetScanner, restaurantUser?.name]
  );

  // -- Permission loading ----------------------------------------------------
  if (!permission) {
    return (
      <SafeAreaView style={styles.center}>
        <ActivityIndicator size="large" color={Colors.primary} />
        <Text style={styles.loadingText}>Initializing camera...</Text>
      </SafeAreaView>
    );
  }

  // -- Permission denied -----------------------------------------------------
  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.permContainer}>
        <View style={styles.permInner}>
          <View style={styles.permIconCircle}>
            <Text style={{ fontSize: 40 }}>??</Text>
          </View>
          <Text style={styles.permTitle}>Camera Access Required</Text>
          <Text style={styles.permSub}>
            Allow camera access to scan Waitinger table and restaurant QR codes from customer
            devices or printed standees.
          </Text>
          <TouchableOpacity style={styles.permBtn} onPress={requestPermission} activeOpacity={0.85}>
            <Text style={styles.permBtnText}>Grant Camera Permission</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.backLink} onPress={goBack} activeOpacity={0.7}>
            <Text style={styles.backLinkText}>? Go Back</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  // -- Main Scanner UI -------------------------------------------------------
  return (
    <View style={styles.container}>
      {/* Full-screen camera */}
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={torchOn}
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        onBarcodeScanned={hasScanned ? undefined : handleBarcodeScanned}
      />

      {/* Dark overlay mask */}
      <View style={styles.maskContainer}>

        {/* TOP BAR */}
        <View style={styles.maskTop}>
          <View style={[styles.topBar, { paddingTop: insets.top + 8 }]}>
            <TouchableOpacity style={styles.backBtn} onPress={goBack} activeOpacity={0.8}>
              <Text style={styles.backBtnText}>? Back</Text>
            </TouchableOpacity>
            <View style={styles.brandBadge}>
              <Text style={styles.brandBadgeText}>? PARTNER QR SCAN</Text>
            </View>
            <TouchableOpacity
              style={[styles.torchBtn, torchOn && styles.torchBtnActive]}
              onPress={() => setTorchOn((v) => !v)}
              activeOpacity={0.8}
            >
              <Text style={{ fontSize: 18 }}>{torchOn ? '??' : '??'}</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.instruction}>Align Waitinger QR code within frame</Text>
          <Text style={styles.instructionSub}>
            Scan restaurant standees or table QR codes to view live orders instantly
          </Text>
        </View>

        {/* CENTER — Scan Frame */}
        <View style={styles.centerRow}>
          <View style={styles.maskSide} />
          <View style={styles.scanFrame}>
            {/* Corner brackets */}
            <View style={[styles.corner, styles.cornerTL]} />
            <View style={[styles.corner, styles.cornerTR]} />
            <View style={[styles.corner, styles.cornerBL]} />
            <View style={[styles.corner, styles.cornerBR]} />

            {/* Animated laser line */}
            <Animated.View style={[styles.laser, { transform: [{ translateY: laserAnim }] }]} />

            {/* Processing spinner */}
            {isProcessing && (
              <View style={styles.processingOverlay}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.processingText}>Verifying QR...</Text>
              </View>
            )}
          </View>
          <View style={styles.maskSide} />
        </View>

        {/* BOTTOM — Banners + Controls */}
        <View style={[styles.maskBottom, { paddingBottom: bottomInset + 60 }]}>

          {/* SUCCESS BANNER */}
          {successBanner && (
            <View style={styles.successBanner}>
              <View style={styles.bannerIconBox}>
                <Text style={{ fontSize: 20 }}>?</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.successTitle}>{successBanner.title}</Text>
                <Text style={styles.successSub}>{successBanner.sub}</Text>
              </View>
            </View>
          )}

          {/* INVALID QR ERROR BANNER */}
          {errorBanner && (
            <View style={styles.errorBanner}>
              <View style={styles.errorIconBox}>
                <Text style={{ fontSize: 20 }}>??</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.errorTitle}>Invalid QR Code</Text>
                <Text style={styles.errorSub}>{errorBanner}</Text>
              </View>
            </View>
          )}

          {/* Scan Again button (when paused after invalid scan) */}
          {hasScanned && !isProcessing && !successBanner && (
            <TouchableOpacity style={styles.rescanBtn} onPress={resetScanner} activeOpacity={0.85}>
              <Text style={styles.rescanBtnText}>? Scan Again</Text>
            </TouchableOpacity>
          )}

          <Text style={styles.hint}>Only Waitinger restaurant & table QR codes are accepted</Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },

  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
    gap: 12,
  },
  loadingText: { fontSize: 14, color: Colors.textSecondary, fontWeight: '600' },

  // Permission screen
  permContainer: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permInner: { paddingHorizontal: 32, alignItems: 'center', gap: 14 },
  permIconCircle: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center', justifyContent: 'center', marginBottom: 4,
  },
  permTitle: { fontSize: 22, fontWeight: '900', color: Colors.text, textAlign: 'center' },
  permSub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  permBtn: {
    backgroundColor: Colors.primary, paddingVertical: 14, paddingHorizontal: 28,
    borderRadius: 14, marginTop: 8,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  permBtnText: { color: '#FFF', fontSize: 15, fontWeight: '800' },
  backLink: { marginTop: 8 },
  backLinkText: { color: Colors.primary, fontSize: 14, fontWeight: '700' },

  // Mask overlay
  maskContainer: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    flexDirection: 'column',
  },
  maskTop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  topBar: {
    width: '100%', flexDirection: 'row', alignItems: 'center',
    justifyContent: 'space-between', marginBottom: 14,
  },
  backBtn: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
    backgroundColor: 'rgba(255,255,255,0.18)',
  },
  backBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  brandBadge: {
    backgroundColor: Colors.primary, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 100,
  },
  brandBadgeText: { color: '#FFF', fontSize: 10, fontWeight: '900', letterSpacing: 1 },
  torchBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  torchBtnActive: { backgroundColor: Colors.primary },
  instruction: { color: '#FFF', fontSize: 16, fontWeight: '800', textAlign: 'center', marginBottom: 4 },
  instructionSub: {
    color: 'rgba(255,255,255,0.75)', fontSize: 12, textAlign: 'center', lineHeight: 18, maxWidth: '85%',
  },

  // Scan frame
  centerRow: { flexDirection: 'row', height: SCAN_BOX_SIZE },
  maskSide: { flex: 1, backgroundColor: 'rgba(0,0,0,0.68)' },
  scanFrame: {
    width: SCAN_BOX_SIZE, height: SCAN_BOX_SIZE,
    position: 'relative', overflow: 'hidden', backgroundColor: 'transparent',
  },
  corner: { position: 'absolute', width: 24, height: 24, borderColor: Colors.primary },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 10 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 10 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 10 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 10 },
  laser: {
    position: 'absolute', left: 8, right: 8, height: 3,
    backgroundColor: Colors.primary, borderRadius: 2,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9, shadowRadius: 8, elevation: 6,
  },
  processingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(28,19,14,0.82)',
    alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 8,
  },
  processingText: { color: '#FFF', fontSize: 13, fontWeight: '800' },

  // Bottom
  maskBottom: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.68)',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    gap: 14,
  },

  // Success banner
  successBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#FFFFFF',
    paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16,
    borderWidth: 1.5, borderColor: '#38A169', width: '92%',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15, shadowRadius: 10, elevation: 5,
  },
  bannerIconBox: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: '#EDFDF5', alignItems: 'center', justifyContent: 'center',
  },
  successTitle: { fontSize: 14, fontWeight: '900', color: '#1C130E' },
  successSub: { fontSize: 11, color: '#38A169', fontWeight: '700' },

  // Error banner
  errorBanner: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: '#C0392B',
    paddingVertical: 12, paddingHorizontal: 16, borderRadius: 16,
    borderWidth: 1.5, borderColor: '#E74C3C', width: '92%',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25, shadowRadius: 10, elevation: 6,
  },
  errorIconBox: {
    width: 36, height: 36, borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  errorTitle: { fontSize: 14, fontWeight: '900', color: '#FFF' },
  errorSub: { fontSize: 11, color: 'rgba(255,255,255,0.88)', fontWeight: '600', lineHeight: 15 },

  rescanBtn: {
    backgroundColor: Colors.primary, paddingVertical: 12, paddingHorizontal: 24, borderRadius: 24,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },
  rescanBtnText: { color: '#FFF', fontSize: 13, fontWeight: '800' },

  hint: { color: 'rgba(255,255,255,0.55)', fontSize: 11, textAlign: 'center', fontWeight: '600' },
});
