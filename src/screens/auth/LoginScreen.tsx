import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { Colors } from '../../theme/colors';
import { AuthService } from '../../services/auth';
import { RestaurantUser } from '../../types';

interface Props {
  onLogin: (restaurantUser?: RestaurantUser) => void;
  onNavigateRegister: () => void;
  onNavigateForgot: () => void;
}

export const WaitingerLogo = ({ size = 64 }: { size?: number }) => (
  <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
    <Rect x="5" y="5" width="90" height="90" rx="22" fill="#FFF0E6" stroke="#C84B20" strokeWidth="4" />
    <Circle cx="50" cy="28" r="7" fill="#C84B20" />
    <Path d="M26 44 L39 76 L50 54 L61 76 L74 44" stroke="#C84B20" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
);

export const LoginScreen: React.FC<Props> = ({ onLogin, onNavigateForgot }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignIn = async () => {
    setErrorMessage(null);
    const trimmedUser = username.trim();
    const trimmedPass = password.trim();

    if (!trimmedUser || !trimmedPass) {
      setErrorMessage('Please enter both username and password.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await AuthService.loginRestaurant({ username: trimmedUser, password: trimmedPass });
      if (res.success && res.restaurant) {
        onLogin(res.restaurant);
      } else {
        setErrorMessage(res.error || 'Invalid credentials. Please try again.');
      }
    } catch (err) {
      setErrorMessage('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerBox}>
            <View style={styles.logoBox}>
              <WaitingerLogo size={80} />
            </View>
            <Text style={styles.title}>WAITINGER</Text>
            <Text style={styles.subtitle}>PARTNER KITCHEN OPERATIONS</Text>
          </View>

          <View style={styles.formCard}>
            <Text style={styles.welcomeText}>Welcome back</Text>
            <Text style={styles.descText}>Sign in to manage your restaurant operations</Text>

            {errorMessage ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Username</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter restaurant owner username"
                placeholderTextColor={Colors.textLight}
                autoCapitalize="none"
                value={username}
                onChangeText={(text) => {
                  setUsername(text);
                  if (errorMessage) setErrorMessage(null);
                }}
                editable={!isLoading}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passWrapper}>
                <TextInput
                  style={[styles.input, { paddingRight: 40 }]}
                  placeholder="••••••••"
                  placeholderTextColor={Colors.textLight}
                  secureTextEntry={!showPass}
                  value={password}
                  onChangeText={(text) => {
                    setPassword(text);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  editable={!isLoading}
                />
                <TouchableOpacity style={styles.eyeBtn} onPress={() => setShowPass(!showPass)}>
                  <Svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                    {showPass ? (
                      <Path d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.542 7a10.024 10.024 0 01-4.132 5.411m0 0L21 21" stroke={Colors.textLight} strokeWidth="2" strokeLinecap="round" />
                    ) : (
                      <Path d="M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.522 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" stroke={Colors.textLight} strokeWidth="2" strokeLinecap="round" />
                    )}
                  </Svg>
                </TouchableOpacity>
              </View>
            </View>

            <TouchableOpacity style={styles.forgotBtn} onPress={onNavigateForgot} disabled={isLoading}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.loginBtn, isLoading && styles.loginBtnDisabled]}
              onPress={handleSignIn}
              disabled={isLoading}
            >
              {isLoading ? (
                <ActivityIndicator color={Colors.white} />
              ) : (
                <Text style={styles.loginBtnText}>SIGN IN</Text>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Waitinger Restaurant Console v1.0</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: Colors.primary },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingBottom: 40 },
  headerBox: { alignItems: 'center', marginBottom: 40 },
  logoBox: { marginBottom: 16, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.1, shadowRadius: 8, elevation: 5 },
  title: { fontSize: 24, fontWeight: '900', color: Colors.white, letterSpacing: 2 },
  subtitle: { fontSize: 12, fontWeight: '700', color: 'rgba(255,255,255,0.8)', letterSpacing: 1.5, marginTop: 4 },
  formCard: { backgroundColor: Colors.white, borderRadius: 24, padding: 24, shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.1, shadowRadius: 12, elevation: 8 },
  welcomeText: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: 4 },
  descText: { fontSize: 13, color: Colors.textSecondary, marginBottom: 24 },
  errorBox: { backgroundColor: '#FEE2E2', borderWidth: 1, borderColor: '#FCA5A5', borderRadius: 12, padding: 12, marginBottom: 16 },
  errorText: { color: '#DC2626', fontSize: 13, fontWeight: '600', textAlign: 'center' },
  inputGroup: { marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '700', color: Colors.textSecondary, marginBottom: 8, textTransform: 'uppercase' },
  input: { backgroundColor: Colors.background, borderWidth: 1, borderColor: Colors.border, borderRadius: 12, paddingHorizontal: 16, height: 50, fontSize: 15, color: Colors.text },
  passWrapper: { position: 'relative', justifyContent: 'center' },
  eyeBtn: { position: 'absolute', right: 16, padding: 4 },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 24 },
  forgotText: { fontSize: 13, fontWeight: '600', color: Colors.primary },
  loginBtn: { backgroundColor: Colors.primary, borderRadius: 12, height: 54, alignItems: 'center', justifyContent: 'center' },
  loginBtnDisabled: { opacity: 0.7 },
  loginBtnText: { color: Colors.white, fontSize: 15, fontWeight: '800', letterSpacing: 1 },
  footer: { marginTop: 40, alignItems: 'center' },
  footerText: { fontSize: 11, color: 'rgba(255,255,255,0.6)', fontWeight: '500' },
});
