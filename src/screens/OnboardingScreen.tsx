import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  Dimensions,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { AuthStackParamList } from '../types';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useTranslation } from 'react-i18next';

const { width, height } = Dimensions.get('window');

interface OnboardingSlide {
  id: string;
  title: string;
  description: string;
  image: any;
}

type NavigationProp = NativeStackNavigationProp<AuthStackParamList, 'Onboarding'>;

const logo = require('../../assets/logo.png');

export const OnboardingScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation<NavigationProp>();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [languageSelected, setLanguageSelected] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const slides: OnboardingSlide[] = [
    {
      id: '1',
      title: t('onboarding.slide1_title'),
      description: t('onboarding.slide1_desc'),
      image: require('../../assets/onboarding/market.png'),
    },
    {
      id: '2',
      title: t('onboarding.slide2_title'),
      description: t('onboarding.slide2_desc'),
      image: require('../../assets/onboarding/ai.png'),
    },
    {
      id: '3',
      title: t('onboarding.slide3_title'),
      description: t('onboarding.slide3_desc'),
      image: require('../../assets/onboarding/map.png'),
    },
  ];

  const handleNext = async () => {
    if (currentIndex < slides.length - 1) {
      flatListRef.current?.scrollToIndex({ index: currentIndex + 1 });
    } else {
      await AsyncStorage.setItem('hasSeenOnboarding', 'true');
      navigation.replace('Login');
    }
  };

  const handleSkip = async () => {
    await AsyncStorage.setItem('hasSeenOnboarding', 'true');
    navigation.replace('Login');
  };

  const renderSlide = ({ item }: { item: OnboardingSlide }) => (
    <View style={styles.slide}>
      <View style={styles.imageContainer}>
        <Image source={item.image} style={styles.image} resizeMode="contain" />
      </View>
      <View style={styles.textContainer}>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.description}>{item.description}</Text>
      </View>
    </View>
  );

  const handleLanguageSelect = (lang: string) => {
    i18n.changeLanguage(lang);
    setLanguageSelected(true);
  };

  if (!languageSelected) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="dark-content" backgroundColor="#fff" />
        <View style={styles.langWrapper}>
          <Image source={logo} style={styles.langLogo} resizeMode="contain" />
          <Text style={styles.langTitle}>{t('onboarding.language_title')}</Text>
          <Text style={styles.langDesc}>{t('onboarding.language_desc')}</Text>

          <View style={styles.langOptions}>
            {[
              { id: 'en', label: 'English', native: 'English' },
              { id: 'hi', label: 'Hindi', native: 'हिंदी' },
              { id: 'te', label: 'Telugu', native: 'తెలుగు' },
            ].map((lang) => (
              <TouchableOpacity
                key={lang.id}
                style={[styles.langBtn, i18n.language === lang.id && styles.langBtnActive]}
                onPress={() => handleLanguageSelect(lang.id)}
              >
                <Text style={[styles.langBtnText, i18n.language === lang.id && styles.langBtnTextActive]}>
                  {lang.native} ({lang.label})
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />
      <View style={styles.header}>
        <View style={styles.logoRow}>
          <Image source={logo} style={styles.logo} resizeMode="contain" />
          <Text style={styles.logoText}>AgriPrice</Text>
        </View>
        <TouchableOpacity onPress={handleSkip}>
          <Text style={styles.skipText}>{t('onboarding.skip')}</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={flatListRef}
        data={slides}
        renderItem={renderSlide}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          const index = Math.round(event.nativeEvent.contentOffset.x / width);
          setCurrentIndex(index);
        }}
        keyExtractor={(item) => item.id}
      />

      <View style={styles.footer}>
        <View style={styles.indicatorContainer}>
          {slides.map((_, index) => (
            <View
              key={index}
              style={[
                styles.indicator,
                currentIndex === index && styles.activeIndicator,
              ]}
            />
          ))}
        </View>

        <TouchableOpacity onPress={handleNext} activeOpacity={0.8}>
          <LinearGradient
            colors={[Colors.primary, Colors.primaryDark]}
            style={styles.nextBtn}
          >
            <Text style={styles.nextBtnText}>
              {currentIndex === slides.length - 1 ? t('onboarding.get_started') : t('onboarding.next')}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  header: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoRow: { flexDirection: 'row', alignItems: 'center' },
  logo: { width: 32, height: 32, marginRight: 8 },
  logoText: { color: Colors.primary, fontSize: 18, fontWeight: Typography.bold },
  skipText: {
    color: Colors.textMuted,
    fontSize: Typography.body,
    fontWeight: Typography.medium,
  },
  langWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
  },
  langLogo: {
    width: 80,
    height: 80,
    marginBottom: Spacing.xl,
  },
  langTitle: {
    fontSize: Typography.h1,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    marginBottom: Spacing.xs,
  },
  langDesc: {
    fontSize: Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: Spacing.xxl,
  },
  langOptions: {
    width: '100%',
    gap: Spacing.md,
  },
  langBtn: {
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    backgroundColor: Colors.card,
  },
  langBtnActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(76,175,80,0.1)',
  },
  langBtnText: {
    fontSize: Typography.h3,
    color: Colors.textPrimary,
    fontWeight: Typography.medium,
  },
  langBtnTextActive: {
    color: Colors.primary,
    fontWeight: Typography.bold,
  },
  slide: { width, alignItems: 'center', paddingHorizontal: Spacing.xl },
  imageContainer: {
    flex: 0.6,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  image: {
    width: width * 0.8,
    height: width * 0.8,
  },
  textContainer: {
    flex: 0.4,
    alignItems: 'center',
    paddingTop: Spacing.xl,
  },
  title: {
    fontSize: Typography.h1,
    fontWeight: Typography.bold,
    color: Colors.textPrimary,
    textAlign: 'center',
    marginBottom: Spacing.md,
  },
  description: {
    fontSize: Typography.body,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 24,
  },
  footer: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  indicatorContainer: { flexDirection: 'row', gap: 8 },
  indicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E2E8F0',
  },
  activeIndicator: {
    width: 24,
    backgroundColor: Colors.primary,
  },
  nextBtn: {
    paddingHorizontal: Spacing.xxl,
    paddingVertical: 14,
    borderRadius: BorderRadius.full,
    elevation: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  nextBtnText: {
    color: '#fff',
    fontSize: Typography.body,
    fontWeight: Typography.bold,
  },
});
