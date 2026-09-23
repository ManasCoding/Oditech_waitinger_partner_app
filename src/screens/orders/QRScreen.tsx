import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, ActivityIndicator, Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import QRCode from 'react-native-qrcode-svg';
import { captureRef } from 'react-native-view-shot';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, Table } from '../../types';
import { TableService } from '../../services/api';

type TabViewMode = 'restaurant' | 'tables' | 'all';
type PendingAction = 'save' | 'share' | 'print' | null;

interface ActiveCard {
  qrPayload: string;
  tableLabel?: string;
}

// ── SVG Icons ───────────────────────────────────────────────────────────────
const SaveIcon = ({ size = 16, color = '#fff' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M17 21v-8H7v8M7 3v5h8"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const ShareIcon = ({ size = 16, color = Colors.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);
const PrinterIcon = ({ size = 16, color = Colors.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
      stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

// ── Off-screen branded card component ────────────────────────────────────────
interface QrCardViewProps {
  cardRef: any;
  restName: string;
  restLocation: string;
  qrPayload: string;
  tableLabel?: string;
}
const QrCardView: React.FC<QrCardViewProps> = ({
  cardRef, restName, restLocation, qrPayload, tableLabel,
}) => (
  // Positioned off-screen so it renders but stays invisible to the user.
  // collapsable={false} is required for captureRef to work on Android.
  <View
    ref={cardRef}
    collapsable={false}
    style={card.root}
  >
    {/* WAITINGER HEADER */}
    <View style={card.header}>
      <Text style={card.brandName}>WAITINGER</Text>
      <Text style={card.brandTag}>SMART DINING PLATFORM</Text>
    </View>

    {/* BODY */}
    <View style={card.body}>
      {/* QR Code box */}
      <View style={card.qrWrapper}>
        <QRCode
          value={qrPayload}
          size={220}
          color="#1C130E"
          backgroundColor="#FFFFFF"
        />
      </View>

      {/* Restaurant name */}
      <Text style={card.restoName}>{restName}</Text>
      <Text style={card.location}>{restLocation}</Text>

      {/* Table label pill */}
      {tableLabel ? (
        <View style={card.tablePill}>
          <Text style={card.tablePillText}>{tableLabel}</Text>
        </View>
      ) : null}

      <View style={card.divider} />

      <Text style={card.instruction}>
        Open the <Text style={card.instrBold}>Waitinger app</Text>, go to the Scan tab and{'\n'}
        point your camera at this code to view the menu,{'\n'}
        place orders and track live food preparation.
      </Text>
    </View>

    {/* FOOTER */}
    <View style={card.footer}>
      <Text style={card.footerText}>POWERED BY WAITINGER  •  SMART DINING</Text>
    </View>
  </View>
);

// ── Main Screen ──────────────────────────────────────────────────────────────
export const QRScreen: React.FC<ScreenProps> = ({ goBack, restaurantUser }) => {
  const insets = useSafeAreaInsets();
  const [tables, setTables] = useState<Table[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [viewMode, setViewMode] = useState<TabViewMode>('restaurant');

  // Off-screen card state
  const cardRef = useRef<View>(null);
  const [activeCard, setActiveCard] = useState<ActiveCard | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  const restId = restaurantUser?.id || '6a520d43a0ab29ce97ea28b7';
  const restName = restaurantUser?.name || 'Dalma Restaurant';
  const restLocation = restaurantUser?.location || 'Bhubaneswar';

  const restaurantQrPayload = JSON.stringify({
    app: 'waitinger',
    type: 'restaurant',
    restaurantId: restId,
    restaurantName: restName,
    location: restLocation,
  });

  useEffect(() => {
    let isMounted = true;
    (async () => {
      if (!restId) { setIsLoading(false); return; }
      setIsLoading(true);
      try {
        const fetched = await TableService.getTables(restId);
        if (isMounted) setTables(fetched);
      } catch (e) {
        console.error('QR: Error fetching tables:', e);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    })();
    return () => { isMounted = false; };
  }, [restId]);

  // ── After activeCard state updates and card re-renders, capture it ────────
  useEffect(() => {
    if (!activeCard || !pendingAction) return;

    // Give the off-screen QRCode time to finish rendering
    const timer = setTimeout(async () => {
      try {
        const uri = await captureRef(cardRef, {
          format: 'png',
          quality: 1.0,
          result: 'tmpfile',
        });

        if (pendingAction === 'save') {
          await doSavePng(uri, activeCard.tableLabel);
        } else if (pendingAction === 'share') {
          await doSharePng(uri, activeCard.tableLabel);
        }
      } catch (err) {
        console.error('captureRef error:', err);
        Alert.alert('Export Failed', 'Could not generate the QR card image. Please try again.');
      } finally {
        setIsProcessing(false);
        setActiveCard(null);
        setPendingAction(null);
      }
    }, 400); // 400ms ensures QR SVG has rendered

    return () => clearTimeout(timer);
  }, [activeCard, pendingAction]);

  const doSavePng = async (uri: string, tableLabel?: string) => {
    const { status } = await MediaLibrary.requestPermissionsAsync(true);
    if (status === 'granted') {
      try {
        if (MediaLibrary.Asset?.create) {
          await MediaLibrary.Asset.create(uri);
        } else {
          await (MediaLibrary as any).createAssetAsync(uri);
        }
        Alert.alert('Saved', `${tableLabel ? tableLabel + ' QR card' : 'Restaurant QR card'} saved to your gallery.`);
        return;
      } catch (e) {
        console.warn('Asset.create failed, fallback to share:', e);
      }
    }
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: 'Save QR Card PNG' });
    } else {
      Alert.alert('Permission Needed', 'Enable media library permissions in settings to save images.');
    }
  };

  const doSharePng = async (uri: string, tableLabel?: string) => {
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        mimeType: 'image/png',
        dialogTitle: `Share ${tableLabel ? tableLabel + ' QR Card' : restName + ' QR Card'}`,
      });
    } else {
      Alert.alert('Share Error', 'Sharing is not available on this device.');
    }
  };

  // Trigger card capture
  const triggerCapture = useCallback((qrPayload: string, action: 'save' | 'share', tableLabel?: string) => {
    setIsProcessing(true);
    setActiveCard({ qrPayload, tableLabel });
    setPendingAction(action);
  }, []);

  // Print uses HTML directly (PDF → print dialogue)
  const handlePrint = async (qrData: string, tableLabel?: string) => {
    try {
      const qrImgUrl = `https://api.qrserver.com/v1/create-qr-code/?size=480x480&data=${encodeURIComponent(qrData)}&color=1C130E&bgcolor=FFFFFF&margin=14`;
      const tableHtml = tableLabel
        ? `<div class="table-pill">${tableLabel}</div>`
        : '';
      const html = `
<!DOCTYPE html><html><head><meta charset="utf-8"/>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { font-family:'Helvetica Neue',Helvetica,Arial,sans-serif; background:#FAF3E8; display:flex; justify-content:center; padding:40px 20px; }
  .card { background:#fff; border-radius:24px; max-width:380px; width:100%; overflow:hidden; box-shadow:0 8px 32px rgba(0,0,0,.1); }
  .header { background:#D44A1E; padding:28px 24px 22px; text-align:center; }
  .brand { color:#fff; font-size:32px; font-weight:900; letter-spacing:8px; }
  .tag { color:rgba(255,255,255,.8); font-size:12px; font-weight:600; margin-top:4px; letter-spacing:1px; }
  .body { padding:28px 24px; text-align:center; }
  .qr-box { background:#FAF3E8; border:2px solid #EFE3D4; border-radius:16px; padding:18px; display:inline-block; margin-bottom:20px; }
  .qr-box img { display:block; border-radius:6px; }
  .resto { font-size:20px; font-weight:900; color:#1C130E; margin-bottom:4px; }
  .loc { font-size:12px; color:#A89689; font-weight:600; margin-bottom:10px; }
  .table-pill { display:inline-block; background:#FEF0EB; color:#D44A1E; font-size:14px; font-weight:800; padding:5px 18px; border-radius:100px; margin-bottom:12px; border:1.5px solid #F8C4B4; }
  .divider { height:1px; background:#EFE3D4; margin:16px 0; }
  .instr { font-size:13px; color:#7C685B; line-height:1.7; }
  .instr strong { color:#1C130E; font-weight:800; }
  .footer { background:#F5EBE0; padding:12px; text-align:center; font-size:10px; font-weight:800; color:#A89689; letter-spacing:2px; }
</style>
</head><body>
  <div class="card">
    <div class="header">
      <div class="brand">WAITINGER</div>
      <div class="tag">SMART DINING PLATFORM</div>
    </div>
    <div class="body">
      <div class="qr-box"><img src="${qrImgUrl}" width="240" height="240"/></div>
      <div class="resto">${restName}</div>
      <div class="loc">${restLocation}</div>
      ${tableHtml}
      <div class="divider"></div>
      <p class="instr">Open the <strong>Waitinger app</strong>, go to Scan tab and point your camera at this code to view the menu, place orders and track live food preparation.</p>
    </div>
    <div class="footer">POWERED BY WAITINGER &bull; SMART DINING</div>
  </div>
</body></html>`;
      await Print.printAsync({ html });
    } catch {
      Alert.alert('Print', 'Print cancelled or no printer available.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="QR CODES & ORDERING" showBack onBack={goBack} />

      {/* Processing overlay */}
      {isProcessing && (
        <View style={styles.processingOverlay}>
          <View style={styles.processingCard}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.processingText}>Generating QR card PNG...</Text>
          </View>
        </View>
      )}

      {/*
        OFF-SCREEN BRANDED CARD
        Positioned at x=-2000 so it renders off-screen.
        captureRef reads from this view to produce the PNG.
      */}
      {activeCard && (
        <QrCardView
          cardRef={cardRef}
          restName={restName}
          restLocation={restLocation}
          qrPayload={activeCard.qrPayload}
          tableLabel={activeCard.tableLabel}
        />
      )}

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* HERO STATUS CARD */}
        <View style={styles.heroCard}>
          <View style={styles.heroBrand}>
            <Text style={styles.heroBrandText}>WAITINGER</Text>
          </View>
          <Text style={styles.heroTitle}>Smart QR Ordering & Tracking</Text>
          <Text style={styles.heroSub}>
            Guests scan your Restaurant or Table QR codes to instantly open digital menus, book tables, and track live food preparation.
          </Text>
          <View style={styles.statusRow}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>QR Scanner System Active</Text>
          </View>
        </View>

        {/* TAB SELECTOR */}
        <View style={styles.tabBar}>
          {(['restaurant', 'tables', 'all'] as TabViewMode[]).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.tabItem, viewMode === tab && styles.tabItemActive]}
              onPress={() => setViewMode(tab)}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabItemText, viewMode === tab && styles.tabItemTextActive]}>
                {tab === 'restaurant' ? 'Restaurant QR' : tab === 'tables' ? `Table QRs (${tables.length})` : 'View All'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── 1. RESTAURANT MASTER QR ──────────────────────────────────── */}
        {(viewMode === 'restaurant' || viewMode === 'all') && (
          <View style={styles.sectionWrapper}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>RESTAURANT STOREFRONT QR</Text>
              <View style={styles.primaryBadge}>
                <Text style={styles.primaryBadgeText}>MAIN STANDEE</Text>
              </View>
            </View>

            <View style={styles.masterQrCard}>
              <View style={styles.masterBadgeRow}>
                <View style={styles.restoBadge}>
                  <Text style={styles.restoBadgeName}>{restName}</Text>
                </View>
                <Text style={styles.restoLocation}>{restLocation}</Text>
              </View>

              <View style={styles.masterQrBox}>
                <QRCode
                  value={restaurantQrPayload}
                  size={190}
                  color="#1C130E"
                  backgroundColor="#FFFFFF"
                />
                <View style={styles.scanTargetBadge}>
                  <Text style={styles.scanTargetText}>SCAN WITH WAITINGER APP</Text>
                </View>
              </View>

              <Text style={styles.masterQrHelper}>
                Customers scan this to open your restaurant's digital menu and track ongoing orders in real-time.
              </Text>

              <View style={styles.masterActionsRow}>
                <TouchableOpacity
                  style={styles.masterActionBtnPrimary}
                  onPress={() => triggerCapture(restaurantQrPayload, 'save')}
                  activeOpacity={0.85}
                  disabled={isProcessing}
                >
                  <SaveIcon size={16} color={Colors.white} />
                  <Text style={styles.masterActionBtnPrimaryText}>SAVE PNG</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.masterActionBtnSecondary}
                  onPress={() => triggerCapture(restaurantQrPayload, 'share')}
                  activeOpacity={0.85}
                  disabled={isProcessing}
                >
                  <ShareIcon size={15} color={Colors.primary} />
                  <Text style={styles.masterActionBtnSecondaryText}>SHARE</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.masterActionBtnSecondary}
                  onPress={() => handlePrint(restaurantQrPayload)}
                  activeOpacity={0.85}
                >
                  <PrinterIcon size={15} color={Colors.primary} />
                  <Text style={styles.masterActionBtnSecondaryText}>PRINT</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        )}

        {/* ── 2. TABLE QR CODES ─────────────────────────────────────────── */}
        {(viewMode === 'tables' || viewMode === 'all') && (
          <View style={styles.sectionWrapper}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionTitle}>INDIVIDUAL TABLE QR CODES</Text>
              <Text style={styles.tableCountText}>{tables.length} Tables</Text>
            </View>

            {isLoading ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="large" color={Colors.primary} />
                <Text style={styles.loadingText}>Fetching table QR codes...</Text>
              </View>
            ) : tables.length === 0 ? (
              <View style={styles.emptyBox}>
                <Text style={styles.emptyTitle}>No tables configured yet</Text>
                <Text style={styles.emptyText}>Add tables in Table Layout to generate per-table QR stickers.</Text>
              </View>
            ) : (
              <View style={styles.grid}>
                {tables.map(table => {
                  const tablePayload = JSON.stringify({
                    app: 'waitinger',
                    type: 'table',
                    restaurantId: restId,
                    restaurantName: restName,
                    tableId: table.id,
                    tableNumber: table.number,
                  });
                  const tableLabel = `Table ${table.number}`;
                  return (
                    <View key={table.id} style={styles.qrCard}>
                      <View style={styles.tableCardHeader}>
                        <View style={styles.tablePill}>
                          <Text style={styles.tablePillText}>{table.number}</Text>
                        </View>
                        <Text style={styles.tableSeats}>{table.seats} seats</Text>
                      </View>

                      <View style={styles.tableQrBox}>
                        <QRCode
                          value={tablePayload}
                          size={84}
                          color="#1C130E"
                          backgroundColor="#FFFFFF"
                        />
                      </View>

                      <View style={styles.tableActions}>
                        <TouchableOpacity
                          style={styles.tableActionBtn}
                          onPress={() => triggerCapture(tablePayload, 'save', tableLabel)}
                          activeOpacity={0.8}
                          disabled={isProcessing}
                        >
                          <SaveIcon size={13} color={Colors.primary} />
                          <Text style={styles.tableActionBtnText}>Save</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.tableActionBtn}
                          onPress={() => triggerCapture(tablePayload, 'share', tableLabel)}
                          activeOpacity={0.8}
                          disabled={isProcessing}
                        >
                          <ShareIcon size={13} color={Colors.primary} />
                          <Text style={styles.tableActionBtnText}>Share</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={styles.tableActionBtn}
                          onPress={() => handlePrint(tablePayload, tableLabel)}
                          activeOpacity={0.8}
                        >
                          <PrinterIcon size={13} color={Colors.primary} />
                          <Text style={styles.tableActionBtnText}>Print</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* BOTTOM SAVE BUTTON */}
      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 24 : 16) }]}>
        <TouchableOpacity
          style={[styles.primaryBtn, isProcessing && styles.primaryBtnDisabled]}
          onPress={() => triggerCapture(restaurantQrPayload, 'save')}
          activeOpacity={0.85}
          disabled={isProcessing}
        >
          <SaveIcon size={17} color={Colors.white} />
          <Text style={styles.primaryBtnText}>
            {isProcessing ? 'GENERATING PNG...' : 'SAVE QR CARD AS PNG'}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

// ── Off-screen card styles ────────────────────────────────────────────────────
const CARD_WIDTH = 360;
const card = StyleSheet.create({
  root: {
    position: 'absolute',
    left: -2000,
    top: 0,
    width: CARD_WIDTH,
    backgroundColor: '#FAF3E8',
    borderRadius: 0,
    overflow: 'hidden',
  },
  header: {
    backgroundColor: '#D44A1E',
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  brandName: {
    color: '#FFFFFF',
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 8,
  },
  brandTag: {
    color: 'rgba(255,255,255,0.82)',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
    letterSpacing: 1,
  },
  body: {
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  qrWrapper: {
    backgroundColor: '#FAF3E8',
    padding: 20,
    borderRadius: 18,
    borderWidth: 2,
    borderColor: '#EFE3D4',
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  restoName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#1C130E',
    marginBottom: 4,
    textAlign: 'center',
  },
  location: {
    fontSize: 13,
    color: '#A89689',
    fontWeight: '600',
    marginBottom: 10,
  },
  tablePill: {
    backgroundColor: '#FEF0EB',
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 100,
    borderWidth: 1.5,
    borderColor: '#F8C4B4',
    marginBottom: 12,
  },
  tablePillText: {
    color: '#D44A1E',
    fontSize: 14,
    fontWeight: '800',
  },
  divider: {
    height: 1,
    backgroundColor: '#EFE3D4',
    alignSelf: 'stretch',
    marginVertical: 16,
  },
  instruction: {
    fontSize: 13,
    color: '#7C685B',
    lineHeight: 21,
    textAlign: 'center',
  },
  instrBold: {
    fontWeight: '800',
    color: '#1C130E',
  },
  footer: {
    backgroundColor: '#F5EBE0',
    paddingVertical: 14,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#A89689',
    letterSpacing: 2,
  },
});

// ── Screen styles ─────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 18, paddingBottom: 32 },

  processingOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center', justifyContent: 'center',
    zIndex: 999,
  },
  processingCard: {
    backgroundColor: '#FFFFFF', borderRadius: 18, padding: 28,
    alignItems: 'center', gap: 14, minWidth: 220,
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15, shadowRadius: 20, elevation: 10,
  },
  processingText: { fontSize: 14, fontWeight: '700', color: Colors.text },

  loaderBox: { padding: 40, alignItems: 'center', justifyContent: 'center', gap: 12 },
  loadingText: { color: Colors.textSecondary, fontSize: 14, fontWeight: '600' },
  emptyBox: { padding: 28, alignItems: 'center', backgroundColor: Colors.white, borderRadius: 16, borderWidth: 1, borderColor: Colors.border },
  emptyTitle: { fontSize: 16, fontWeight: '800', color: Colors.text, marginBottom: 4 },
  emptyText: { color: Colors.textSecondary, fontSize: 13, textAlign: 'center' },

  heroCard: { backgroundColor: Colors.white, borderRadius: 18, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  heroBrand: { backgroundColor: Colors.primary, paddingHorizontal: 20, paddingVertical: 10, borderRadius: 12, marginBottom: 14 },
  heroBrandText: { color: '#FFFFFF', fontSize: 18, fontWeight: '900', letterSpacing: 5 },
  heroTitle: { fontSize: 17, fontWeight: '800', color: Colors.text, marginBottom: 6, textAlign: 'center' },
  heroSub: { fontSize: 13, color: Colors.textSecondary, textAlign: 'center', lineHeight: 19, marginBottom: 14 },
  statusRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.successLight, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 100, gap: 8 },
  statusDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: Colors.success },
  statusText: { fontSize: 12, fontWeight: '700', color: Colors.success },

  tabBar: { flexDirection: 'row', backgroundColor: Colors.white, borderRadius: 12, padding: 4, borderWidth: 1, borderColor: Colors.border, gap: 4 },
  tabItem: { flex: 1, paddingVertical: 10, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  tabItemActive: { backgroundColor: Colors.primaryLight },
  tabItemText: { fontSize: 11, fontWeight: '700', color: Colors.textSecondary, textAlign: 'center' },
  tabItemTextActive: { color: Colors.primary, fontWeight: '800' },

  sectionWrapper: { gap: 12 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  sectionTitle: { fontSize: 12, fontWeight: '800', color: Colors.textSecondary, letterSpacing: 1 },
  tableCountText: { fontSize: 12, fontWeight: '700', color: Colors.primary },
  primaryBadge: { backgroundColor: Colors.primary, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  primaryBadgeText: { color: Colors.white, fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },

  masterQrCard: {
    backgroundColor: Colors.white, borderRadius: 20, padding: 20,
    alignItems: 'center', borderWidth: 1.5, borderColor: Colors.border,
    shadowColor: Colors.text, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06, shadowRadius: 12, elevation: 4,
  },
  masterBadgeRow: { width: '100%', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  restoBadge: { backgroundColor: Colors.background, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10 },
  restoBadgeName: { fontSize: 14, fontWeight: '800', color: Colors.text },
  restoLocation: { fontSize: 12, color: Colors.textSecondary, fontWeight: '600' },
  masterQrBox: {
    backgroundColor: Colors.white, padding: 18, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: '#EFE3D4',
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 12, elevation: 4, marginBottom: 4,
  },
  scanTargetBadge: { marginTop: 12, backgroundColor: Colors.primaryLight, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 20 },
  scanTargetText: { fontSize: 10, fontWeight: '800', color: Colors.primary, letterSpacing: 0.5 },
  masterQrHelper: { fontSize: 12, color: Colors.textSecondary, textAlign: 'center', lineHeight: 18, marginTop: 14, marginBottom: 16, maxWidth: '90%' },
  masterActionsRow: { flexDirection: 'row', width: '100%', gap: 10 },
  masterActionBtnPrimary: {
    flex: 2, backgroundColor: Colors.primary,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 8, paddingVertical: 13, borderRadius: 12,
  },
  masterActionBtnPrimaryText: { color: Colors.white, fontSize: 13, fontWeight: '800', letterSpacing: 0.5 },
  masterActionBtnSecondary: {
    flex: 1, backgroundColor: Colors.primaryLight,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, paddingVertical: 13, borderRadius: 12,
  },
  masterActionBtnSecondaryText: { color: Colors.primary, fontSize: 12, fontWeight: '800' },

  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  qrCard: { backgroundColor: Colors.white, width: '48%', borderRadius: 14, padding: 12, alignItems: 'center', borderWidth: 1, borderColor: Colors.border },
  tableCardHeader: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  tablePill: { backgroundColor: Colors.primaryLight, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  tablePillText: { fontSize: 11, fontWeight: '800', color: Colors.primary },
  tableSeats: { fontSize: 11, color: Colors.textSecondary, fontWeight: '600' },
  tableQrBox: { backgroundColor: Colors.white, padding: 10, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 12, borderWidth: 1, borderColor: '#EFE3D4' },
  tableActions: { flexDirection: 'row', gap: 6, width: '100%' },
  tableActionBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, backgroundColor: Colors.primaryLight, paddingVertical: 7, borderRadius: 8,
  },
  tableActionBtnText: { fontSize: 11, fontWeight: '800', color: Colors.primary },

  bottomBar: { backgroundColor: Colors.white, paddingHorizontal: 16, paddingTop: 12, borderTopWidth: 1, borderTopColor: Colors.border },
  primaryBtn: {
    backgroundColor: Colors.primary, borderRadius: 12, paddingVertical: 14, marginBottom: 4,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10,
    shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  primaryBtnDisabled: { opacity: 0.65 },
  primaryBtnText: { color: Colors.white, fontSize: 14, fontWeight: '800', letterSpacing: 0.5 },
});
