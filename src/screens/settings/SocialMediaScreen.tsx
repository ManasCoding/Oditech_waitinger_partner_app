import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Rect, Circle } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import { AppHeader } from '../../components/AppHeader';
import { ScreenProps, SocialMediaLinks } from '../../types';
import { SocialMediaService } from '../../services/api';

// ── Platform SVG Icons (Clean, Professional, No Emojis) ────────────────────────
const InstagramIcon = ({ size = 20, color = '#E1306C' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Rect x="2" y="2" width="20" height="20" rx="5" ry="5" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="12" cy="12" r="4" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="17.5" cy="6.5" r="1" fill={color} />
  </Svg>
);

const FacebookIcon = ({ size = 20, color = '#1877F2' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3V2z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const XTwitterIcon = ({ size = 20, color = '#111111' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M4 4l7.3 9.4L4 20h2.5l5.9-6.4L17 20h3l-7.6-9.8L19.5 4H17l-5.6 6.1L7 4H4z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const YouTubeIcon = ({ size = 20, color = '#FF0000' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M22.54 6.42a2.78 2.78 0 00-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 00-1.94 2A29 29 0 001 11.75a29 29 0 00.46 5.33A2.78 2.78 0 003.4 19.1c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 001.94-2 29 29 0 00.46-5.25 29 29 0 00-.46-5.43z" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M9.75 15.02l5.75-3.27-5.75-3.27v6.54z" fill={color} />
  </Svg>
);

const WhatsAppIcon = ({ size = 20, color = '#25D366' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M21 11.5a8.38 8.38 0 01-.9 3.8 8.5 8.5 0 01-7.6 4.7 8.38 8.38 0 01-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 01-.9-3.8 8.5 8.5 0 014.7-7.6 8.38 8.38 0 013.8-.9h.5a8.48 8.48 0 018 8v.5z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const WebsiteIcon = ({ size = 20, color = Colors.primary }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Circle cx="12" cy="12" r="10" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

const LinkedInIcon = ({ size = 20, color = '#0A66C2' }: { size?: number; color?: string }) => (
  <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
    <Path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6z" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Rect x="2" y="9" width="4" height="12" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <Circle cx="4" cy="4" r="2" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const SocialMediaScreen: React.FC<ScreenProps> = ({ goBack, restaurantUser }) => {
  const insets = useSafeAreaInsets();
  const restId = restaurantUser?.id || '6a520d43a0ab29ce97ea28b7';
  const restName = restaurantUser?.name || 'Your Restaurant';

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Form State
  const [instagram, setInstagram] = useState<string>('');
  const [facebook, setFacebook] = useState<string>('');
  const [twitter, setTwitter] = useState<string>('');
  const [youtube, setYouTube] = useState<string>('');
  const [whatsapp, setWhatsapp] = useState<string>('');
  const [website, setWebsite] = useState<string>('');
  const [linkedin, setLinkedin] = useState<string>('');

  // Load existing handles on mount
  useEffect(() => {
    let isMounted = true;
    const fetchHandles = async () => {
      setIsLoading(true);
      try {
        const data = await SocialMediaService.getSocialMedia(restId);
        if (isMounted && data) {
          setInstagram(data.instagram || '');
          setFacebook(data.facebook || '');
          setTwitter(data.twitter || '');
          setYouTube(data.youtube || '');
          setWhatsapp(data.whatsapp || '');
          setWebsite(data.website || '');
          setLinkedin(data.linkedin || '');
        }
      } catch (err) {
        console.error('Error fetching handles:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchHandles();
    return () => {
      isMounted = false;
    };
  }, [restId]);

  const handleSave = async () => {
    setIsSaving(true);
    const payload: SocialMediaLinks = {
      instagram: instagram.trim(),
      facebook: facebook.trim(),
      twitter: twitter.trim(),
      youtube: youtube.trim(),
      whatsapp: whatsapp.trim(),
      website: website.trim(),
      linkedin: linkedin.trim(),
    };

    try {
      const result = await SocialMediaService.updateSocialMedia(restId, payload);
      if (result.success) {
        Alert.alert(
          'Saved Successfully',
          'Your social media handles have been stored in the database.'
        );
      } else {
        Alert.alert('Save Failed', result.error || 'Unable to update social media handles.');
      }
    } catch (e: any) {
      Alert.alert('Error', e?.message || 'An unexpected error occurred.');
    } finally {
      setIsSaving(false);
    }
  };

  // Connected accounts counter
  const connectedCount = [instagram, facebook, twitter, youtube, whatsapp, website, linkedin].filter(
    (val) => val.trim().length > 0
  ).length;

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <AppHeader title="MANAGE SOCIAL MEDIA" showBack onBack={goBack} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.content,
            { paddingBottom: Math.max(insets.bottom + 80, 100) },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header Overview Card */}
          <View style={styles.headerCard}>
            <View style={styles.brandPill}>
              <Text style={styles.brandPillText}>ONLINE PRESENCE</Text>
            </View>
            <Text style={styles.headerTitle}>{restName}</Text>
            <Text style={styles.headerSub}>
              Connect your official social media pages and website so diners can discover, follow, and engage with your restaurant.
            </Text>

            <View style={styles.badgeRow}>
              <View style={styles.statusBadge}>
                <View style={[styles.statusDot, connectedCount > 0 && styles.statusDotActive]} />
                <Text style={styles.statusText}>
                  {connectedCount} of 7 Accounts Connected
                </Text>
              </View>
            </View>
          </View>

          {isLoading ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="large" color={Colors.primary} />
              <Text style={styles.loadingText}>Fetching social media handles...</Text>
            </View>
          ) : (
            <View style={styles.formCard}>
              <Text style={styles.formSectionTitle}>SOCIAL PROFILES & LINKS</Text>

              {/* 1. Instagram */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <View style={[styles.iconWrap, { backgroundColor: '#FDF2F8' }]}>
                    <InstagramIcon size={18} color="#E1306C" />
                  </View>
                  <Text style={styles.inputLabel}>Instagram</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="https://instagram.com/your_restaurant or @handle"
                  placeholderTextColor={Colors.textLight}
                  value={instagram}
                  onChangeText={setInstagram}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>

              <View style={styles.divider} />

              {/* 2. Facebook */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <View style={[styles.iconWrap, { backgroundColor: '#EFF6FF' }]}>
                    <FacebookIcon size={18} color="#1877F2" />
                  </View>
                  <Text style={styles.inputLabel}>Facebook Page</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="https://facebook.com/your_restaurant_page"
                  placeholderTextColor={Colors.textLight}
                  value={facebook}
                  onChangeText={setFacebook}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>

              <View style={styles.divider} />

              {/* 3. X / Twitter */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <View style={[styles.iconWrap, { backgroundColor: '#F3F4F6' }]}>
                    <XTwitterIcon size={16} color="#111111" />
                  </View>
                  <Text style={styles.inputLabel}>X (Twitter)</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="https://x.com/your_handle or @handle"
                  placeholderTextColor={Colors.textLight}
                  value={twitter}
                  onChangeText={setTwitter}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>

              <View style={styles.divider} />

              {/* 4. YouTube */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <View style={[styles.iconWrap, { backgroundColor: '#FEF2F2' }]}>
                    <YouTubeIcon size={18} color="#FF0000" />
                  </View>
                  <Text style={styles.inputLabel}>YouTube Channel</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="https://youtube.com/@your_channel"
                  placeholderTextColor={Colors.textLight}
                  value={youtube}
                  onChangeText={setYouTube}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>

              <View style={styles.divider} />

              {/* 5. WhatsApp Business */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <View style={[styles.iconWrap, { backgroundColor: '#F0FDF4' }]}>
                    <WhatsAppIcon size={18} color="#25D366" />
                  </View>
                  <Text style={styles.inputLabel}>WhatsApp Business</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="+91 98765 43210 or https://wa.me/919876543210"
                  placeholderTextColor={Colors.textLight}
                  value={whatsapp}
                  onChangeText={setWhatsapp}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="default"
                />
              </View>

              <View style={styles.divider} />

              {/* 6. Official Website */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <View style={[styles.iconWrap, { backgroundColor: Colors.primaryLight }]}>
                    <WebsiteIcon size={18} color={Colors.primary} />
                  </View>
                  <Text style={styles.inputLabel}>Official Website</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="https://yourrestaurant.com"
                  placeholderTextColor={Colors.textLight}
                  value={website}
                  onChangeText={setWebsite}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>

              <View style={styles.divider} />

              {/* 7. LinkedIn */}
              <View style={styles.inputGroup}>
                <View style={styles.labelRow}>
                  <View style={[styles.iconWrap, { backgroundColor: '#F0F9FF' }]}>
                    <LinkedInIcon size={18} color="#0A66C2" />
                  </View>
                  <Text style={styles.inputLabel}>LinkedIn</Text>
                </View>
                <TextInput
                  style={styles.textInput}
                  placeholder="https://linkedin.com/company/your_restaurant"
                  placeholderTextColor={Colors.textLight}
                  value={linkedin}
                  onChangeText={setLinkedin}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="url"
                />
              </View>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Persistent Bottom Action Bar */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: Math.max(insets.bottom, Platform.OS === 'android' ? 20 : 14) },
        ]}
      >
        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
          onPress={handleSave}
          activeOpacity={0.85}
          disabled={isSaving || isLoading}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <Text style={styles.saveBtnText}>SAVE SOCIAL HANDLES</Text>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.background },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 16 },

  // Header Card
  headerCard: {
    backgroundColor: Colors.white,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'flex-start',
  },
  brandPill: {
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginBottom: 8,
  },
  brandPillText: {
    color: Colors.primary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.text,
    marginBottom: 6,
  },
  headerSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
    marginBottom: 14,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.textLight,
  },
  statusDotActive: {
    backgroundColor: Colors.success,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.text,
  },

  loaderBox: {
    padding: 40,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },

  // Form Card
  formCard: {
    backgroundColor: Colors.white,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  formSectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
    letterSpacing: 1,
    marginBottom: 16,
  },

  inputGroup: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.text,
  },
  textInput: {
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 13,
    color: Colors.text,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 14,
  },

  // Bottom Action Bar
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.white,
    paddingHorizontal: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 8,
  },
  saveBtn: {
    backgroundColor: Colors.primary,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  saveBtnDisabled: {
    opacity: 0.65,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.8,
  },
});
