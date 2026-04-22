import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { Colors } from '../theme/colors';
import { Typography, Spacing, BorderRadius } from '../theme/typography';
import { useMarket } from '../context/MarketContext';
import { Commodity } from '../types';
import { useTranslation } from 'react-i18next';
import {
  ExpoSpeechRecognitionModule,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
  language?: 'en' | 'hi' | 'te';
}

const LANGUAGES = [
  { id: 'en', label: 'English', native: 'English' },
  { id: 'hi', label: 'Hindi', native: 'हिंदी' },
  { id: 'te', label: 'Telugu', native: 'తెలుగు' },
];

const SAMPLE_VOICE_COMMANDS: Record<string, string[]> = {
  en: ["What is the price of wheat?", "Tell me tomorrow's forecast", "Which crop is trending?"],
  hi: ["गेहूं का भाव क्या है?", "कल का पूर्वानुमान बताएं", "कौन सा अनाज बढ़ रहा है?"],
  te: ["గోధుమల ధర ఎంత?", "రేపటి అంచనా చెప్పండి", "ఏ పంట ట్రెండ్ అవుతోంది?"],
};

export const ChatbotScreen: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigation = useNavigation();
  const { commodities, selectedState, selectedDistrict } = useMarket();
  
  const selectedLang = (['en', 'hi', 'te'].includes(i18n.language) ? i18n.language : 'en') as 'en' | 'hi' | 'te';
  
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      text: t('chatbot.bot_greeting', { 
        region: selectedDistrict ? `${selectedState} -> ${selectedDistrict}` : (selectedState || 'All India') 
      }),
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  // Map i18n language code to BCP-47 locale for speech recognition
  const speechLocale = selectedLang === 'hi' ? 'hi-IN' : selectedLang === 'te' ? 'te-IN' : 'en-IN';

  // Listen for real-time transcription results
  useSpeechRecognitionEvent('result', (event) => {
    if (event.results?.[0]?.transcript) {
      setInputText(event.results[0].transcript);
    }
  });

  // When recognition ends, stop listening state
  useSpeechRecognitionEvent('end', () => {
    setIsListening(false);
  });

  useSpeechRecognitionEvent('error', (event) => {
    console.warn('Speech recognition error:', event.error, event.message);
    setIsListening(false);
  });

  const handleSend = () => {
    if (!inputText.trim()) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      text: inputText.trim(),
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    // Simulate Gemini 2.5 Flash Grounded Response
    setTimeout(() => {
      const botMsg: Message = {
        id: (Date.now() + 1).toString(),
        text: getGroundedBotResponse(userMsg.text, commodities, selectedState, selectedDistrict, selectedLang),
        sender: 'bot',
        timestamp: new Date(),
        language: selectedLang,
      };
      setMessages((prev) => [...prev, botMsg]);
      setIsTyping(false);
    }, 1500);
  };

  const toggleVoiceInput = async () => {
    if (isListening) {
      // Stop recording
      ExpoSpeechRecognitionModule.stop();
      setIsListening(false);
      return;
    }

    // Request permission first
    const { granted } = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
    if (!granted) {
      alert('Microphone permission is required for voice input.');
      return;
    }

    setInputText('');
    setIsListening(true);
    ExpoSpeechRecognitionModule.start({
      lang: speechLocale,
      interimResults: true,
      maxAlternatives: 1,
      continuous: false,
    });
  };

  const getGroundedBotResponse = (input: string, data: Commodity[], state: string, district: string, lang: 'en' | 'hi' | 'te'): string => {
    const text = input.toLowerCase();
    
    // Simple translation/response logic for demo
    if (lang === 'hi') {
      if (text.includes('भाव') || text.includes('कीमत')) return "वर्तमान में आपके क्षेत्र में गेहूं का भाव ₹2350 है और बाजार में तेजी है।";
      if (text.includes('पूर्वानुमान')) return "अगले सप्ताह कीमतों में 2% की वृद्धि होने की संभावना है।";
      return "मैं आपका एग्री-प्राइस एआई सहायक हूं। आप मुझसे फसल की कीमतों या मौसम के बारे में पूछ सकते हैं।";
    }
    
    if (lang === 'te') {
      if (text.includes('ధర') || text.includes('రేటు')) return "ప్రస్తుతం మీ ప్రాంతంలో గోధుమల ధర ₹2350 ఉంది. మార్కెట్ పెరుగుతోంది.";
      if (text.includes('అంచనా')) return "వచ్చే వారం ధరలు 2% పెరిగే అవకాశం ఉంది.";
      return "నేను మీ అగ్రి-ప్రైస్ AI అసిస్టెంట్ ని. మీరు నన్ను పంట ధరలు లేదా వాతావరణం గురించి అడగవచ్చు.";
    }

    const regionText = district ? `in ${district}, ${state}` : state ? `in ${state}` : "across India";

    // Find if user mentioned a specific crop using word boundaries to avoid matching "rice" in "price"
    const mentionedCrop = data.find(c => {
      const nameRegex = new RegExp(`\\b${c.name.toLowerCase()}\\b`, 'i');
      const idRegex = new RegExp(`\\b${c.id.toLowerCase()}\\b`, 'i');
      return nameRegex.test(text) || idRegex.test(text);
    });

    if (mentionedCrop) {
      if (text.includes('price') || text.includes('rate') || text.includes('how much')) {
        const trend = mentionedCrop.changePercent >= 0 ? 'up' : 'down';
        return `Current price for ${mentionedCrop.name} ${regionText} is ₹${mentionedCrop.currentPrice} per ${mentionedCrop.unit.split(' ')[0]}. It is ${trend} by ${Math.abs(mentionedCrop.changePercent)}% compared to yesterday.`;
      }
      if (text.includes('predict') || text.includes('future') || text.includes('tommorow') || text.includes('next week')) {
        const nextPrice = mentionedCrop.predictions[0].price;
        const trend = nextPrice >= mentionedCrop.currentPrice ? 'rise' : 'fall';
        const confidence = mentionedCrop.predictions[0].confidence;
        return `My Gemini 2.5 Flash analysis suggests ${mentionedCrop.name} prices will likely ${trend} to ₹${nextPrice} within the next 7 days (Confidence: ${confidence}%). My recommendation: ${trend === 'rise' ? 'Hold your stock for better returns.' : 'Consider selling soon to avoid losses.'}`;
      }
    }

    if (text.includes('trending') || text.includes('best') || text.includes('high')) {
      const top = [...data].sort((a, b) => b.changePercent - a.changePercent)[0];
      return `Currently, ${top.name} is the highest trending crop ${regionText}, with a ${top.changePercent}% price increase today!`;
    }

    if (text.includes('weather')) {
      return `I've analyzed the weather forecast for ${state || 'your region'}. Conditions are stable for harvesting, but keep an eye on possible light humidity changes which might affect perishables like Tomatoes.`;
    }

    if (text.includes('market') || text.includes('mandi')) {
      return `There are currently ${data.length} main commodities being traded ${regionText}. The average price change is steady at 0.5%. Would you like a list of top gainers?`;
    }

    return "I'm your AgriPrice AI Assistant. You can ask me about specific crop prices, 7-day forecasts, or market trends in your selected region. Try asking: 'What is the price of Wheat?' or 'Which crops are trending up in my district?'";
  };

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages, isTyping]);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Colors.primary} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>{t('chatbot.header_title')}</Text>
          <View style={styles.onlineStatus}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>{t('chatbot.online_status')}</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.headerIcon}>
          <Ionicons name="ellipsis-vertical" size={20} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Language Selector */}
      <View style={styles.langBar}>
        {LANGUAGES.map((lang) => (
          <TouchableOpacity
            key={lang.id}
            style={[styles.langChip, selectedLang === lang.id && styles.langChipActive]}
            onPress={() => i18n.changeLanguage(lang.id)}
          >
            <Text style={[styles.langText, selectedLang === lang.id && styles.langTextActive]}>
              {lang.native}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 90 : 0}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.chatArea}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((msg) => (
            <View
              key={msg.id}
              style={[
                styles.messageRow,
                msg.sender === 'user' ? styles.userRow : styles.botRow,
              ]}
            >
              {msg.sender === 'bot' && (
                <View style={styles.botAvatar}>
                  <Text style={styles.botAvatarText}>AI</Text>
                </View>
              )}
              <View
                style={[
                  styles.messageBubble,
                  msg.sender === 'user' ? styles.userBubble : styles.botBubble,
                ]}
              >
                <Text
                  style={[
                    styles.messageText,
                    msg.sender === 'user' ? styles.userText : styles.botText,
                  ]}
                >
                  {msg.text}
                </Text>
                <Text style={styles.timestamp}>
                  {msg.timestamp.getHours()}:{msg.timestamp.getMinutes().toString().padStart(2, '0')}
                </Text>
              </View>
            </View>
          ))}
          {isTyping && (
            <View style={[styles.messageRow, styles.botRow]}>
              <View style={styles.botAvatar}>
                <Text style={styles.botAvatarText}>AI</Text>
              </View>
              <View style={[styles.messageBubble, styles.botBubble, styles.typingBubble]}>
                <ActivityIndicator size="small" color={Colors.primary} />
              </View>
            </View>
          )}
        </ScrollView>

        <View style={styles.inputWrapper}>
          <View style={styles.inputContainer}>
            <TouchableOpacity 
              style={[styles.micBtn, isListening && styles.micBtnActive]} 
              onPress={toggleVoiceInput}
            >
              <Ionicons 
                name={isListening ? "mic" : "mic-outline"} 
                size={22} 
                color={isListening ? Colors.danger : Colors.primary} 
              />
            </TouchableOpacity>
            <TextInput
              style={styles.input}
              placeholder={t('chatbot.placeholder')}
              placeholderTextColor={Colors.textMuted}
              value={inputText}
              onChangeText={setInputText}
              multiline
              maxLength={200}
            />
            <TouchableOpacity
              style={[styles.sendBtn, !inputText.trim() && styles.sendBtnDisabled]}
              onPress={handleSend}
              disabled={!inputText.trim()}
            >
              <Ionicons name="send" size={20} color="#fff" />
            </TouchableOpacity>
          </View>
          {isListening && (
            <View style={styles.listeningOverlay}>
              <Text style={styles.listeningText}>{t('chatbot.listening')} ({LANGUAGES.find(l => l.id === selectedLang)?.label})...</Text>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F7F8' },
  header: {
    paddingTop: 50, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.md,
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.primary,
    borderBottomLeftRadius: BorderRadius.xl, borderBottomRightRadius: BorderRadius.xl,
  },
  backBtn: { padding: 4 },
  headerInfo: { flex: 1, marginLeft: Spacing.md },
  headerTitle: { color: '#fff', fontSize: Typography.body, fontWeight: Typography.bold },
  onlineStatus: { flexDirection: 'row', alignItems: 'center', marginTop: 2 },
  onlineDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ADE80', marginRight: 4 },
  onlineText: { color: 'rgba(255,255,255,0.7)', fontSize: 10 },
  headerIcon: { padding: 4 },
  chatArea: { flex: 1 },
  chatContent: { padding: Spacing.xl },
  messageRow: { flexDirection: 'row', marginBottom: Spacing.xl, maxWidth: '85%' },
  userRow: { alignSelf: 'flex-end', justifyContent: 'flex-end' },
  botRow: { alignSelf: 'flex-start' },
  botAvatar: {
    width: 32, height: 32, borderRadius: 16, backgroundColor: Colors.primaryDark,
    justifyContent: 'center', alignItems: 'center', marginRight: Spacing.sm, marginTop: 4,
  },
  botAvatarText: { color: '#fff', fontSize: 10, fontWeight: Typography.bold },
  messageBubble: { padding: 12, borderRadius: 18, elevation: 1 },
  userBubble: { backgroundColor: Colors.primary, borderBottomRightRadius: 2 },
  botBubble: { backgroundColor: '#fff', borderBottomLeftRadius: 2 },
  typingBubble: { paddingVertical: 8, paddingHorizontal: 16 },
  messageText: { fontSize: 14, lineHeight: 20 },
  userText: { color: '#fff' },
  botText: { color: Colors.textPrimary },
  timestamp: { fontSize: 9, color: 'rgba(0,0,0,0.3)', marginTop: 4, alignSelf: 'flex-end' },
  inputWrapper: {
    padding: Spacing.lg, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: Colors.border,
  },
  langBar: {
    flexDirection: 'row', backgroundColor: '#fff', paddingHorizontal: Spacing.xl, 
    paddingVertical: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  langChip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 15, marginRight: Spacing.sm,
    backgroundColor: '#F0F2F5',
  },
  langChipActive: { backgroundColor: Colors.primary },
  langText: { fontSize: 12, color: Colors.textSecondary },
  langTextActive: { color: '#fff', fontWeight: Typography.bold },
  inputContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#F0F2F5',
    borderRadius: 25, paddingHorizontal: 12, paddingVertical: 4,
  },
  micBtn: { width: 36, height: 36, borderRadius: 18, justifyContent: 'center', alignItems: 'center', marginRight: 4 },
  micBtnActive: { backgroundColor: 'rgba(239,83,80,0.1)' },
  input: { flex: 1, maxHeight: 100, color: Colors.textPrimary, fontSize: 14, paddingTop: 8, paddingBottom: 8 },
  sendBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary,
    justifyContent: 'center', alignItems: 'center', marginLeft: 8,
  },
  sendBtnDisabled: { backgroundColor: Colors.border },
  listeningOverlay: { position: 'absolute', top: -30, left: 20, right: 20, alignItems: 'center' },
  listeningText: { fontSize: 10, color: Colors.danger, fontWeight: Typography.bold, textTransform: 'uppercase' },
});
