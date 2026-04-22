import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Switch,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import { useTranslation } from 'react-i18next';
import AsyncStorage from '@react-native-async-storage/async-storage';

const AVATAR_KEY = '@user_avatar';
const STATES = [
  'All India', 'Maharashtra', 'Uttar Pradesh', 'Madhya Pradesh', 'Rajasthan',
  'Karnataka', 'Gujarat', 'Punjab', 'Haryana', 'Tamil Nadu', 'Andhra Pradesh',
];

export const SettingsScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();
  const [selectedState, setSelectedState] = useState('All India');
  const [showStateList, setShowStateList] = useState(false);
  const [showLangList, setShowLangList] = useState(false);
  const [priceAlerts, setPriceAlerts] = useState(true);
  const [predictionAlerts, setPredictionAlerts] = useState(true);
  const [dailyDigest, setDailyDigest] = useState(false);
  const [bestSellAlerts, setBestSellAlerts] = useState(true);
  const [selectedAvatar, setSelectedAvatar] = useState('👨‍🌾');

  useEffect(() => {
    const loadAvatar = async () => {
      const savedAvatar = await AsyncStorage.getItem(AVATAR_KEY);
      if (savedAvatar) setSelectedAvatar(savedAvatar);
    };
    loadAvatar();
  }, []);

  const handleLogout = () => {
    Alert.alert(t('settings.logout_confirm_title'), t('settings.logout_confirm_desc'), [
      { text: t('settings.cancel'), style: 'cancel' },
      { text: t('settings.logout'), style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.background} />
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('settings.title')}</Text>
          <Text style={styles.subtitle}>{t('settings.subtitle')}</Text>
        </View>

        {/* Profile */}
        <View style={styles.section}>
          <View style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {selectedAvatar}
              </Text>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.displayName || 'Farmer'}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.region')}</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => { setShowStateList(!showStateList); setShowLangList(false); }}
            activeOpacity={0.7}
          >
            <Ionicons name="location-outline" size={18} color={Colors.primary} />
            <Text style={styles.dropdownText}>{selectedState}</Text>
            <Ionicons
              name={showStateList ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={Colors.textMuted}
            />
          </TouchableOpacity>
          {showStateList && (
            <View style={styles.stateList}>
              {STATES.map((state) => (
                <TouchableOpacity
                  key={state}
                  style={[styles.stateItem, selectedState === state && styles.stateItemActive]}
                  onPress={() => { setSelectedState(state); setShowStateList(false); }}
                >
                  <Text style={[styles.stateText, selectedState === state && styles.stateTextActive]}>
                    {state}
                  </Text>
                  {selectedState === state && (
                    <Ionicons name="checkmark" size={16} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Language */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.language')}</Text>
          <TouchableOpacity
            style={styles.dropdown}
            onPress={() => { setShowLangList(!showLangList); setShowStateList(false); }}
            activeOpacity={0.7}
          >
            <Ionicons name="globe-outline" size={18} color={Colors.accent} />
            <Text style={styles.dropdownText}>
              {i18n.language === 'en' ? 'English' : i18n.language === 'hi' ? 'हिंदी (Hindi)' : 'తెలుగు (Telugu)'}
            </Text>
            <Ionicons
              name={showLangList ? 'chevron-up' : 'chevron-down'}
              size={18}
              color={Colors.textMuted}
            />
          </TouchableOpacity>
          {showLangList && (
            <View style={styles.stateList}>
              {[
                { id: 'en', label: 'English' },
                { id: 'hi', label: 'हिंदी (Hindi)' },
                { id: 'te', label: 'తెలుగు (Telugu)' },
              ].map((lang) => (
                <TouchableOpacity
                  key={lang.id}
                  style={[styles.stateItem, i18n.language === lang.id && styles.stateItemActive]}
                  onPress={() => { i18n.changeLanguage(lang.id); setShowLangList(false); }}
                >
                  <Text style={[styles.stateText, i18n.language === lang.id && styles.stateTextActive]}>
                    {lang.label}
                  </Text>
                  {i18n.language === lang.id && (
                    <Ionicons name="checkmark" size={16} color={Colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Notifications */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.notifications')}</Text>
          {[
            { label: t('settings.price_alerts'), desc: t('settings.price_alerts_desc'), icon: 'notifications-outline' as const, color: Colors.primary, value: priceAlerts, onChange: setPriceAlerts },
            { label: t('settings.prediction_alerts'), desc: t('settings.prediction_alerts_desc'), icon: 'analytics-outline' as const, color: Colors.accent, value: predictionAlerts, onChange: setPredictionAlerts },
            { label: t('settings.best_sell_alerts'), desc: t('settings.best_sell_alerts_desc'), icon: 'cash-outline' as const, color: Colors.success, value: bestSellAlerts, onChange: setBestSellAlerts },
            { label: t('settings.daily_digest'), desc: t('settings.daily_digest_desc'), icon: 'mail-outline' as const, color: Colors.info, value: dailyDigest, onChange: setDailyDigest },
          ].map((item) => (
            <View key={item.label} style={styles.settingRow}>
              <View style={styles.settingInfo}>
                <Ionicons name={item.icon} size={20} color={item.color} />
                <View style={styles.settingText}>
                  <Text style={styles.settingLabel}>{item.label}</Text>
                  <Text style={styles.settingDesc}>{item.desc}</Text>
                </View>
              </View>
              <Switch
                value={item.value}
                onValueChange={item.onChange}
                trackColor={{ false: Colors.inputBg, true: Colors.primaryDark }}
                thumbColor={item.value ? Colors.primary : Colors.textMuted}
              />
            </View>
          ))}
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('settings.about')}</Text>
          <View style={styles.aboutCard}>
            <Text style={styles.appName}>🌾 AgriPrice</Text>
            <Text style={styles.appVersion}>Version 1.0.0</Text>
            <Text style={styles.appDesc}>
              {t('settings.app_desc')}
            </Text>
          </View>
        </View>

        {/* Logout */}
        <View style={styles.section}>
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout} activeOpacity={0.7}>
            <Ionicons name="log-out-outline" size={20} color={Colors.danger} />
            <Text style={styles.logoutText}>{t('settings.logout')}</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    paddingTop: 50, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.md,
  },
  title: {
    color: Colors.textPrimary, fontSize: Typography.h1, fontWeight: Typography.bold,
  },
  subtitle: {
    color: Colors.textSecondary, fontSize: Typography.bodySmall, marginTop: Spacing.xs,
  },
  section: { paddingHorizontal: Spacing.xl, marginTop: Spacing.xxl },
  sectionTitle: {
    color: Colors.textPrimary, fontSize: Typography.h3, fontWeight: Typography.bold, marginBottom: Spacing.md,
  },
  profileCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: BorderRadius.lg,
    padding: Spacing.xl, borderWidth: 1, borderColor: Colors.border,
  },
  avatar: {
    width: 50, height: 50, borderRadius: 25,
    backgroundColor: Colors.primary, justifyContent: 'center', alignItems: 'center',
    marginRight: Spacing.lg,
  },
  avatarText: { color: '#fff', fontSize: Typography.h2, fontWeight: Typography.bold },
  profileInfo: { flex: 1 },
  profileName: {
    color: Colors.textPrimary, fontSize: Typography.h3, fontWeight: Typography.semiBold,
  },
  profileEmail: { color: Colors.textMuted, fontSize: Typography.bodySmall, marginTop: 2 },
  dropdown: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: BorderRadius.md,
    padding: Spacing.lg, borderWidth: 1, borderColor: Colors.border,
  },
  dropdownText: {
    flex: 1, color: Colors.textPrimary, fontSize: Typography.body, marginLeft: Spacing.md,
  },
  stateList: {
    backgroundColor: Colors.card, borderRadius: BorderRadius.md,
    marginTop: Spacing.sm, borderWidth: 1, borderColor: Colors.border, overflow: 'hidden',
  },
  stateItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  stateItemActive: { backgroundColor: 'rgba(76,175,80,0.1)' },
  stateText: { color: Colors.textSecondary, fontSize: Typography.body },
  stateTextActive: { color: Colors.primary, fontWeight: Typography.semiBold },
  settingRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.card, borderRadius: BorderRadius.md,
    padding: Spacing.lg, marginBottom: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  settingInfo: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  settingText: { marginLeft: Spacing.md, flex: 1 },
  settingLabel: {
    color: Colors.textPrimary, fontSize: Typography.body, fontWeight: Typography.medium,
  },
  settingDesc: { color: Colors.textMuted, fontSize: Typography.caption, marginTop: 2 },
  aboutCard: {
    backgroundColor: Colors.card, borderRadius: BorderRadius.lg,
    padding: Spacing.xl, alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border,
  },
  appName: {
    color: Colors.textPrimary, fontSize: Typography.h2, fontWeight: Typography.bold,
  },
  appVersion: { color: Colors.textMuted, fontSize: Typography.bodySmall, marginTop: Spacing.xs },
  appDesc: {
    color: Colors.textSecondary, fontSize: Typography.bodySmall,
    textAlign: 'center', marginTop: Spacing.md, lineHeight: 20,
  },
  logoutBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: Spacing.sm, backgroundColor: 'rgba(239,83,80,0.1)',
    paddingVertical: Spacing.lg, borderRadius: BorderRadius.md,
    borderWidth: 1, borderColor: 'rgba(239,83,80,0.2)',
  },
  logoutText: {
    color: Colors.danger, fontSize: Typography.body, fontWeight: Typography.semiBold,
  },
});
