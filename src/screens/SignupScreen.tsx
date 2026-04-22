import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import { isValidEmail, getEmailErrorMessage } from '../utils/validators';
import { generateOTP, sendOTPEmail } from '../services/authService';

const logo = require('../../assets/logo.png');

export const SignupScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { signup } = useAuth();
  
  // Registration State
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // OTP Flow State
  const [otpMode, setOtpMode] = useState(false);
  const [otpValue, setOtpValue] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [timer, setTimer] = useState(0);
  
  // UI State
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [emailError, setEmailError] = useState<string | null>(null);

  // Timer Effect
  React.useEffect(() => {
    let interval: any;
    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timer]);

  const initiateOtp = async () => {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }
    
    if (!isValidEmail(email)) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }
    
    if (password.length < 6) {
      Alert.alert('Error', 'Password must be at least 6 characters');
      return;
    }

    setLoading(true);
    try {
      const otp = generateOTP();
      setGeneratedOtp(otp);
      await sendOTPEmail(email.trim(), otp, name.trim());
      setOtpMode(true);
      setTimer(60);
      Alert.alert('Verification Sent', `A 6-digit code has been sent to ${email}`);
    } catch (error: any) {
      Alert.alert('Delivery Failed', 'We couldn\'t send the verification email. Please check the address and try again.');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyAndSignup = async () => {
    if (otpValue.length !== 6) {
      Alert.alert('Invalid Code', 'Please enter the full 6-digit code.');
      return;
    }

    if (otpValue !== generatedOtp) {
      Alert.alert('Wrong Code', 'The code you entered doesn\'t match. Please try again.');
      return;
    }

    setLoading(true);
    try {
      await signup(email.trim(), password, name.trim());
    } catch (error: any) {
      let msg = 'Signup failed. Please try again.';
      if (error.code === 'auth/email-already-in-use') msg = 'An account with this email already exists.';
      else if (error.code === 'auth/invalid-email') msg = 'Invalid email address.';
      else if (error.code === 'auth/weak-password') msg = 'Password is too weak.';
      Alert.alert('Signup Failed', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = () => {
    if (timer === 0) initiateOtp();
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#2E7D32" />
      <LinearGradient
        colors={['#2E7D32', '#4CAF50', '#A5D6A7']}
        start={{ x: 0, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.gradient}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboard}
        >
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={styles.logoSection}>
              <View style={styles.logoCircle}>
                <Image source={logo} style={styles.logoImage} resizeMode="contain" />
              </View>
              <Text style={styles.logoText}>AgriPrice</Text>
            </View>

            <View style={styles.form}>
              <Text style={styles.formTitle}>{otpMode ? 'Verify Email' : 'Create Account'}</Text>
              <Text style={styles.formSubtitle}>
                {otpMode 
                  ? `Enter the 6-digit code sent to ${email}` 
                  : 'Join thousands of smart farmers'}
              </Text>

              {otpMode ? (
                <View style={styles.inputGroup}>
                  <View style={styles.inputContainer}>
                    <Ionicons name="keypad-outline" size={20} color={Colors.textMuted} style={styles.inputIcon} />
                    <TextInput
                      style={styles.input}
                      placeholder="6-digit code"
                      placeholderTextColor={Colors.textMuted}
                      value={otpValue}
                      onChangeText={(v) => setOtpValue(v.replace(/[^0-9]/g, ''))}
                      keyboardType="number-pad"
                      maxLength={6}
                      selectionColor={Colors.primary}
                    />
                  </View>
                  
                  <TouchableOpacity 
                    onPress={handleResend} 
                    disabled={timer > 0 || loading} 
                    style={{ alignSelf: 'flex-end', marginTop: -Spacing.sm }}
                  >
                    <Text style={[styles.linkHighlight, timer > 0 && { color: Colors.textMuted }]}>
                      {timer > 0 ? `Resend in ${timer}s` : 'Resend Code'}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.button, loading && styles.buttonDisabled]}
                    onPress={handleVerifyAndSignup}
                    disabled={loading}
                    activeOpacity={0.8}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <>
                        <Ionicons name="shield-checkmark-outline" size={20} color="#fff" />
                        <Text style={styles.buttonText}>Verify & Create Account</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={[styles.linkBtn, { marginTop: Spacing.md }]} 
                    onPress={() => setOtpMode(false)}
                    disabled={loading}
                  >
                    <Text style={styles.linkText}>
                      Entered wrong email? <Text style={styles.linkHighlight}>Go Back</Text>
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <>
                  <View style={styles.inputGroup}>
                    <View style={styles.inputContainer}>
                      <Ionicons name="person-outline" size={20} color={Colors.textMuted} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="Full name"
                        placeholderTextColor={Colors.textMuted}
                        value={name}
                        onChangeText={setName}
                        selectionColor={Colors.primary}
                      />
                    </View>

                    <View style={[styles.inputContainer, emailError && styles.inputError]}>
                      <Ionicons name="mail-outline" size={20} color={Colors.textMuted} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="Email address"
                        placeholderTextColor={Colors.textMuted}
                        value={email}
                        onChangeText={(text) => {
                          setEmail(text);
                          setEmailError(getEmailErrorMessage(text));
                        }}
                        keyboardType="email-address"
                        autoCapitalize="none"
                        selectionColor={Colors.primary}
                      />
                    </View>
                    {emailError && (
                      <Text style={styles.errorText}>{emailError}</Text>
                    )}

                    <View style={styles.inputContainer}>
                      <Ionicons name="lock-closed-outline" size={20} color={Colors.textMuted} style={styles.inputIcon} />
                      <TextInput
                        style={styles.input}
                        placeholder="Password (min 6 chars)"
                        placeholderTextColor={Colors.textMuted}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry={!showPassword}
                        selectionColor={Colors.primary}
                      />
                      <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                        <Ionicons
                          name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                          size={20}
                          color={Colors.textMuted}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[styles.button, (loading || emailError) && styles.buttonDisabled]}
                    onPress={initiateOtp}
                    disabled={loading || !!emailError}
                    activeOpacity={0.8}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <>
                        <Ionicons name="mail-outline" size={20} color="#fff" />
                        <Text style={styles.buttonText}>Get Verification Code</Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.linkBtn} onPress={() => navigation.goBack()}>
                    <Text style={styles.linkText}>
                      Already have an account?{' '}
                      <Text style={styles.linkHighlight}>Sign In</Text>
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  gradient: { flex: 1 },
  keyboard: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  logoSection: { alignItems: 'center', marginBottom: 30 },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  logoImage: { width: 48, height: 48 },
  logoText: {
    color: '#fff',
    fontSize: 32,
    fontWeight: Typography.bold,
    letterSpacing: 1,
  },
  form: {
    backgroundColor: '#FFFFFF',
    borderRadius: BorderRadius.xl,
    padding: Spacing.xxl,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 6,
  },
  formTitle: {
    color: Colors.textPrimary,
    fontSize: Typography.h1,
    fontWeight: Typography.bold,
    marginBottom: Spacing.xs,
  },
  formSubtitle: {
    color: Colors.textSecondary,
    fontSize: Typography.body,
    marginBottom: Spacing.xxl,
  },
  inputGroup: { gap: Spacing.md, marginBottom: Spacing.xxl },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.inputBg,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    minHeight: 56,
  },
  inputError: {
    borderColor: '#D32F2F',
    backgroundColor: 'rgba(211, 47, 47, 0.05)',
  },
  inputIcon: { marginRight: Spacing.md },
  input: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: Typography.body,
    padding: 0,
  },
  errorText: {
    color: '#D32F2F',
    fontSize: 12,
    marginTop: 4,
    marginLeft: Spacing.lg,
  },
  button: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.lg,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.sm,
    minHeight: 56,
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  buttonDisabled: { opacity: 0.7 },
  buttonText: {
    color: '#fff',
    fontSize: Typography.h3,
    fontWeight: Typography.bold,
  },
  linkBtn: { marginTop: Spacing.xl, alignItems: 'center' },
  linkText: { color: Colors.textSecondary, fontSize: Typography.body },
  linkHighlight: { color: Colors.primary, fontWeight: Typography.semiBold },
});
