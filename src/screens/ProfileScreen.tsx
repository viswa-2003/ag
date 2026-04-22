import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Switch,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import { useMarket } from '../context/MarketContext';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTranslation } from 'react-i18next';
import { useAlerts } from '../context/AlertsContext';

const FARMER_AVATARS = ['👨‍🌾', '👩‍🌾', '🧑‍🌾', '🚜', '🌾', '🌱', '🐄', '🥛', '🌽', '🍅', '🥦', '🍎', '🧺', '🌻'];
const AVATAR_KEY = '@user_avatar';

export const ProfileScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { triggerAlert } = useAlerts();
  const { user, logout } = useAuth();
  const { selectedState, selectedDistrict, setSelectedState, allStates } = useMarket();
  const navigation = useNavigation();
  const [priceAlerts, setPriceAlerts] = useState(true);
  const [predictionAlerts, setPredictionAlerts] = useState(true);
  const [bestSellAlerts, setBestSellAlerts] = useState(true);
  
  // Avatar states
  const [selectedAvatar, setSelectedAvatar] = useState('👨‍🌾');
  const [avatarModalVisible, setAvatarModalVisible] = useState(false);
  const [langModalVisible, setLangModalVisible] = useState(false);

  // Load avatar on mount
  useEffect(() => {
    const loadAvatar = async () => {
      try {
        const savedAvatar = await AsyncStorage.getItem(AVATAR_KEY);
        if (savedAvatar) setSelectedAvatar(savedAvatar);
      } catch (e) {
        console.error("Failed to load avatar:", e);
      }
    };
    loadAvatar();
  }, []);

  const handleSelectAvatar = async (avatar: string) => {
    try {
      setSelectedAvatar(avatar);
      setAvatarModalVisible(false);
      await AsyncStorage.setItem(AVATAR_KEY, avatar);
    } catch (e) {
      console.error("Failed to save avatar:", e);
    }
  };

  // Modal states for State Selection
  const [stateModalVisible, setStateModalVisible] = useState(false);
  const [modalSearch, setModalSearch] = useState('');

  const filteredStates = useMemo(() => {
    if (!modalSearch.trim()) return allStates;
    const q = modalSearch.toLowerCase();
    return allStates.filter(s => s.toLowerCase().includes(q));
  }, [allStates, modalSearch]);

  const handleSelectState = (state: string) => {
    setStateModalVisible(false);
    setModalSearch('');
    setSelectedState(state);
  };

  const handleLogout = () => {
    Alert.alert(t('settings.logout_confirm_title'), t('settings.logout_confirm_desc'), [
      { text: t('settings.cancel'), style: 'cancel' },
      { text: t('settings.logout'), style: 'destructive', onPress: () => logout() },
    ]);
  };

  const handleHelpPress = () => {
    Alert.alert(
      "AgriPrice Support",
      "Our knowledge base is currently being updated. For immediate assistance, please email support@agriprice.com or call our toll-free farmer helpline.",
      [{ text: "OK", style: "default" }]
    );
  };

  const handlePrivacyPress = () => {
    Alert.alert(
      "Privacy & Data",
      "Your data is securely stored in Google Firebase. We only track market preferences to provide localized AI predictions. We never share your contact details with 3rd parties.",
      [{ text: "View Policy", style: "default" }, { text: "Dismiss", style: "cancel" }]
    );
  };

  const handleTestNotification = () => {
    triggerAlert(
      "Test Notification Working! 🎉",
      "You have successfully configured native Android push notifications for AgriPrice.",
      "price_up"
    );
  };

  const handleResetOnboarding = async () => {
    Alert.alert(
      t('profile.reset_onboarding'),
      "Are you sure? This will log you out and reset the initial app experience.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Reset", 
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem('hasSeenOnboarding');
              logout();
            } catch (e) {
              Alert.alert("Error", "Failed to reset onboarding");
            }
          }
        }
      ]
    );
  };

  const regionText = [selectedDistrict, selectedState].filter(Boolean).join(', ') || 'All India';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Fixed Back Button */}
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtnFixed}>
        <Ionicons name="arrow-back" size={24} color="#fff" />
      </TouchableOpacity>

      <ScrollView showsVerticalScrollIndicator={false} bounces={false}>
        
        {/* Dynamic Header Gradient (Inside ScrollView) */}
        <LinearGradient
          colors={[Colors.primary, '#2E7D32', '#1B5E20']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerBackground}
        >
          <Text style={styles.headerTitle}>{t('profile.header_title')}</Text>
        </LinearGradient>

        <View style={styles.scrollContent}>
          {/* Floating Profile Card Wrapper */}
          <View style={styles.profileSection}>
            <TouchableOpacity 
              style={styles.avatarContainer} 
              onPress={() => setAvatarModalVisible(true)}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#E8F5E9', '#BBF7D0']}
                style={styles.avatar}
              >
                <Text style={styles.avatarText}>
                  {selectedAvatar}
                </Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={styles.profileCard}>
              <Text style={styles.userName}>{user?.displayName || 'Agri User'}</Text>
              <Text style={styles.userEmail}>{user?.email || 'farmer@agriprice.com'}</Text>
              
              <TouchableOpacity 
                style={styles.locationBadge} 
                onPress={() => setStateModalVisible(true)}
                activeOpacity={0.7}
              >
                <Ionicons name="location" size={14} color={Colors.primary} />
                <Text style={styles.locationText}>{regionText}</Text>
                <Ionicons name="chevron-down" size={14} color={Colors.primary} style={{ marginLeft: 6 }} />
              </TouchableOpacity>

            {/* Stats integrated inside the profile floating card */}
            <View style={styles.statsRow}>
              <View style={styles.statItem}>
                <Text style={styles.statValue}>12</Text>
                <Text style={styles.statLabel}>{t('profile.stats_crops')}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>45</Text>
                <Text style={styles.statLabel}>{t('profile.stats_alerts')}</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.statItem}>
                <Text style={styles.statValue}>98%</Text>
                <Text style={styles.statLabel}>{t('profile.stats_engagement')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Settings Group */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('profile.notifications_section')}</Text>
          <View style={styles.settingsGroup}>
            {[
              { label: t('profile.price_alerts'), icon: 'trending-down', color: Colors.danger, value: priceAlerts, onChange: setPriceAlerts },
              { label: t('profile.trend_predictions'), icon: 'analytics', color: Colors.primary, value: predictionAlerts, onChange: setPredictionAlerts },
              { label: t('profile.market_insights'), icon: 'newspaper', color: Colors.info, value: bestSellAlerts, onChange: setBestSellAlerts },
            ].map((item, index) => (
              <View key={item.label} style={[styles.settingRow, index === 2 && { borderBottomWidth: 0 }]}>
                <View style={styles.settingInfo}>
                  <View style={[styles.iconBox, { backgroundColor: item.color + '15' }]}>
                    <Ionicons name={item.icon as any} size={20} color={item.color} />
                  </View>
                  <Text style={styles.settingLabel}>{item.label}</Text>
                </View>
                <Switch
                  value={item.value}
                  onValueChange={item.onChange}
                  trackColor={{ false: Colors.inputBg, true: Colors.primaryLight }}
                  thumbColor={item.value ? Colors.primary : '#f4f3f4'}
                />
              </View>
            ))}
          </View>
        </View>

        {/* Language & Region */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('profile.language_section')}</Text>
          <View style={styles.settingsGroup}>
            <TouchableOpacity style={[styles.settingRow, { borderBottomWidth: 0 }]} onPress={() => setLangModalVisible(true)}>
              <View style={styles.settingInfo}>
                <View style={[styles.iconBox, { backgroundColor: Colors.accent + '15' }]}>
                  <Ionicons name="globe" size={20} color={Colors.accent} />
                </View>
                <View>
                  <Text style={styles.settingLabel}>{t('profile.app_language')}</Text>
                  <Text style={{ color: Colors.textMuted, fontSize: 12 }}>
                    {i18n.language === 'en' ? 'English' : i18n.language === 'hi' ? 'हिंदी (Hindi)' : 'తెలుగు (Telugu)'}
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.border} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Support Group */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{t('profile.support_section')}</Text>
          <View style={styles.settingsGroup}>
            <TouchableOpacity style={styles.settingRow} onPress={handleHelpPress}>
              <View style={styles.settingInfo}>
                <View style={[styles.iconBox, { backgroundColor: Colors.warning + '15' }]}>
                  <Ionicons name="help-buoy" size={20} color={Colors.warning} />
                </View>
                <Text style={styles.settingLabel}>{t('profile.help')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.border} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.settingRow} onPress={handlePrivacyPress}>
              <View style={styles.settingInfo}>
                <View style={[styles.iconBox, { backgroundColor: Colors.textMuted + '15' }]}>
                  <Ionicons name="shield-checkmark" size={20} color={Colors.textSecondary} />
                </View>
                <Text style={styles.settingLabel}>{t('profile.privacy')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.border} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.settingRow} onPress={handleTestNotification}>
              <View style={styles.settingInfo}>
                <View style={[styles.iconBox, { backgroundColor: Colors.success + '15' }]}>
                  <Ionicons name="notifications" size={20} color={Colors.success} />
                </View>
                <Text style={styles.settingLabel}>{t('profile.test_notification')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.border} />
            </TouchableOpacity>
            <TouchableOpacity style={styles.settingRow} onPress={handleResetOnboarding}>
              <View style={styles.settingInfo}>
                <View style={[styles.iconBox, { backgroundColor: Colors.info + '15' }]}>
                  <Ionicons name="refresh-circle" size={20} color={Colors.info} />
                </View>
                <Text style={styles.settingLabel}>{t('profile.reset_onboarding')}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={Colors.border} />
            </TouchableOpacity>
            <TouchableOpacity style={[styles.settingRow, { borderBottomWidth: 0 }]} onPress={handleLogout}>
              <View style={styles.settingInfo}>
                <View style={[styles.iconBox, { backgroundColor: Colors.dangerBg }]}>
                  <Ionicons name="log-out" size={20} color={Colors.danger} />
                </View>
                <Text style={[styles.settingLabel, { color: Colors.danger, fontWeight: '700' }]}>{t('profile.logout')}</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.versionText}>AgriPrice Intelligence v2.0.0</Text>
        <View style={{ height: 60 }} />
        </View>
      </ScrollView>

      {/* Language Selection Modal */}
      <Modal visible={langModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('profile.modal_language_title')}</Text>
              <TouchableOpacity onPress={() => setLangModalVisible(false)}>
                <Ionicons name="close-circle" size={28} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
            {[
              { id: 'en', label: 'English', native: 'English' },
              { id: 'hi', label: 'Hindi', native: 'हिंदी' },
              { id: 'te', label: 'Telugu', native: 'తెలుగు' },
            ].map((lang) => {
              const isSelected = i18n.language === lang.id;
              return (
                <TouchableOpacity
                  key={lang.id}
                  style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                  onPress={() => { i18n.changeLanguage(lang.id); setLangModalVisible(false); }}
                >
                  <View>
                    <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                      {lang.label}
                    </Text>
                    <Text style={{ fontSize: 12, color: Colors.textMuted }}>{lang.native}</Text>
                  </View>
                  {isSelected && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </Modal>

      {/* State Picker Modal */}
      <Modal visible={stateModalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{t('profile.modal_state_title')}</Text>
              <TouchableOpacity onPress={() => { setStateModalVisible(false); setModalSearch(''); }}>
                <Ionicons name="close-circle" size={28} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
            <View style={styles.modalSearchBox}>
              <Ionicons name="search" size={18} color={Colors.textMuted} style={{ marginRight: 8 }} />
              <TextInput
                style={styles.modalSearchInput}
                placeholder={t('profile.search_state')}
                placeholderTextColor={Colors.textMuted}
                value={modalSearch}
                onChangeText={setModalSearch}
                selectionColor={Colors.primary}
              />
            </View>
            <FlatList
              data={filteredStates}
              keyExtractor={(item) => item}
              renderItem={({ item }) => {
                const isSelected = item === selectedState;
                return (
                  <TouchableOpacity
                    style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                    onPress={() => handleSelectState(item)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                      {item === '' ? 'All India (National)' : item}
                    </Text>
                    {isSelected && <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />}
                  </TouchableOpacity>
                );
              }}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <View style={{ padding: 40, alignItems: 'center' }}>
                  <Text style={{ color: Colors.textMuted }}>No results found</Text>
                </View>
              }
            />
          </View>
        </View>
      </Modal>

      {/* Avatar Selection Modal */}
      <Modal visible={avatarModalVisible} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.avatarModalContainer}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>{t('profile.modal_avatar_title')}</Text>
                <Text style={{ color: Colors.textSecondary, fontSize: 13, marginTop: 2 }}>{t('profile.modal_avatar_subtitle')}</Text>
              </View>
              <TouchableOpacity onPress={() => setAvatarModalVisible(false)}>
                <Ionicons name="close-circle" size={32} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
            <View style={styles.avatarGrid}>
              {FARMER_AVATARS.map((avatar) => (
                <TouchableOpacity
                  key={avatar}
                  style={[styles.avatarChoice, selectedAvatar === avatar && styles.avatarChoiceSelected]}
                  onPress={() => handleSelectAvatar(avatar)}
                >
                  <Text style={styles.avatarChoiceText}>{avatar}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </Modal>


    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  backBtnFixed: {
    position: 'absolute',
    top: 50,
    left: Spacing.xl,
    zIndex: 100,
    width: 40, height: 40, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 20,
  },
  headerBackground: {
    paddingTop: 60,
    paddingBottom: 80, // Extra padding to let the card float over it
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerTitle: {
    color: '#fff', fontSize: Typography.h2, fontWeight: Typography.bold, marginTop: -6,
  },
  scrollContent: { paddingHorizontal: Spacing.xl },
  profileSection: {
    marginTop: -50,
    alignItems: 'center',
    marginBottom: Spacing.xl,
    zIndex: 10,
  },
  avatarContainer: {
    zIndex: 20,
    elevation: 10,
  },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: BorderRadius.xl,
    paddingTop: 55,
    paddingBottom: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    marginTop: -45, // Pulls the card under the avatar
    width: '100%',
    alignItems: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.08, shadowRadius: 16, elevation: 6,
  },
  avatar: {
    width: 90, height: 90, borderRadius: 45,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 4, borderColor: '#fff',
    shadowColor: '#4CAF50', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.2, shadowRadius: 10, elevation: 8,
  },
  avatarText: { color: Colors.primary, fontSize: 36, fontWeight: Typography.bold },
  userName: { color: Colors.textPrimary, fontSize: Typography.h1, fontWeight: Typography.bold },
  userEmail: { color: Colors.textMuted, fontSize: Typography.bodySmall, marginTop: 2 },
  locationBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#F0FDF4', paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: BorderRadius.full, marginTop: Spacing.md,
    borderWidth: 1, borderColor: '#BBF7D0',
  },
  locationText: {
    color: Colors.primaryDark, fontSize: Typography.caption, fontWeight: Typography.semiBold, marginLeft: 4,
  },
  statsRow: {
    flexDirection: 'row', width: '100%',
    marginTop: Spacing.xl, paddingTop: Spacing.lg,
    borderTopWidth: 1, borderTopColor: '#F1F5F9',
    alignItems: 'center', justifyContent: 'space-between',
  },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { color: Colors.textPrimary, fontSize: Typography.h2, fontWeight: Typography.bold },
  statLabel: { color: Colors.textSecondary, fontSize: 10, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.5 },
  divider: { width: 1, height: 40, backgroundColor: '#E2E8F0' },
  
  section: { marginBottom: Spacing.xxl },
  sectionTitle: { color: Colors.textPrimary, fontSize: Typography.h3, fontWeight: Typography.bold, marginBottom: Spacing.md, paddingLeft: 4 },
  settingsGroup: {
    backgroundColor: '#fff', borderRadius: BorderRadius.lg,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 8, elevation: 2,
  },
  settingRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingVertical: 14, paddingHorizontal: Spacing.lg,
    borderBottomWidth: 1, borderBottomColor: '#F1F5F9',
  },
  settingInfo: { flexDirection: 'row', alignItems: 'center' },
  iconBox: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center', marginRight: Spacing.md },
  settingLabel: { color: Colors.textPrimary, fontSize: Typography.body, fontWeight: Typography.medium },
  
  
  versionText: { textAlign: 'center', color: Colors.textMuted, fontSize: Typography.caption, fontStyle: 'italic' },
  
  // Modal Styles
  modalOverlay: { 
    flex: 1, 
    backgroundColor: 'rgba(0,0,0,0.6)', 
    justifyContent: 'center', 
    alignItems: 'center',
    padding: Spacing.xl,
  },
  modalContainer: { 
    backgroundColor: '#F8FAFC', 
    borderTopLeftRadius: 24, 
    borderTopRightRadius: 24, 
    maxHeight: '80%', 
    paddingBottom: 30,
    width: '100%',
    position: 'absolute',
    bottom: 0,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: Spacing.xl, paddingTop: Spacing.xl, paddingBottom: Spacing.md },
  modalTitle: { fontSize: Typography.h2, fontWeight: Typography.bold, color: Colors.textPrimary },
  modalSearchBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: BorderRadius.md, marginHorizontal: Spacing.xl, paddingHorizontal: Spacing.md, paddingVertical: 10, marginBottom: Spacing.md, borderWidth: 1, borderColor: Colors.border },
  modalSearchInput: { flex: 1, fontSize: Typography.body, color: Colors.textPrimary, padding: 0 },
  modalItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, paddingHorizontal: Spacing.xl, borderBottomWidth: 1, borderBottomColor: Colors.border },
  modalItemSelected: { backgroundColor: '#F0FDF4' },
  modalItemText: { fontSize: Typography.body, color: Colors.textPrimary },
  modalItemTextSelected: { color: Colors.primary, fontWeight: Typography.semiBold },

  // Avatar Modal Specifics
  avatarModalContainer: { 
    backgroundColor: '#fff', 
    borderRadius: 28, 
    width: '100%', 
    paddingBottom: Spacing.xl,
    shadowColor: '#000', 
    shadowOffset: { width: 0, height: 12 }, 
    shadowOpacity: 0.2, 
    shadowRadius: 24, 
    elevation: 15,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  avatarGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    justifyContent: 'center', 
    padding: Spacing.md,
    gap: 12,
  },
  avatarChoice: { 
    width: 60, height: 60, 
    borderRadius: 30, 
    backgroundColor: '#F8FAFC', 
    justifyContent: 'center', 
    alignItems: 'center',
    borderWidth: 1, borderColor: '#E2E8F0',
  },
  avatarChoiceSelected: { backgroundColor: '#BBF7D0', borderColor: Colors.primary },
  avatarChoiceText: { fontSize: 30 },
});
