import React, { useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Sparkles, X, ArrowUp, TriangleAlert, RotateCcw } from 'lucide-react-native';
import { useStyles, useThemeColors } from './settingsStore';
import { usePlants } from './plantsStore';
import { askPlantAI, aiConfigured } from './plantAI';

const GREETING =
  "Hi, I'm Willow — your Leafly plant assistant. Ask me about watering, light, " +
  'pests, repotting — anything plant-related.';

const SUGGESTIONS = [
  "Why are my plant's leaves turning yellow?",
  'How often should I water a snake plant?',
  "What's making holes in my monstera leaves?",
  'Which of my plants are toxic to cats?',
];

function Bubble({ role, text, isError }) {
  const styles = useStyles();
  const mine = role === 'user';
  return (
    <View
      style={[
        styles.assistantBubble,
        mine ? styles.assistantBubbleUser : styles.assistantBubbleAI,
        isError && styles.assistantBubbleError,
      ]}
    >
      <Text style={[styles.assistantBubbleText, mine && styles.assistantBubbleTextUser]}>
        {text}
      </Text>
    </View>
  );
}

function TypingBubble() {
  const styles = useStyles();
  const colors = useThemeColors();
  return (
    <View style={[styles.assistantBubble, styles.assistantBubbleAI, styles.assistantTyping]}>
      <ActivityIndicator size="small" color={colors.textMuted} />
    </View>
  );
}

export function PlantAssistantModal({ visible, onClose }) {
  const styles = useStyles();
  const colors = useThemeColors();
  const { plants } = usePlants();

  // Real conversation only — the greeting is rendered separately, not sent.
  const [turns, setTurns] = useState([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(!aiConfigured);
  const scrollRef = useRef(null);

  const scrollToEnd = () =>
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));

  const send = useCallback(
    async text => {
      const trimmed = text.trim();
      if (!trimmed || pending) return;

      setInput('');
      const next = [...turns, { role: 'user', text: trimmed }];
      setTurns(next);
      setPending(true);
      scrollToEnd();

      try {
        const reply = await askPlantAI(next, plants);
        setTurns(prev => [...prev, { role: 'model', text: reply }]);
      } catch (e) {
        if (e?.message === 'NO_KEY') {
          setNeedsSetup(true);
        } else {
          setTurns(prev => [
            ...prev,
            {
              role: 'model',
              isError: true,
              text:
                "Sorry — I couldn't reach Willow just now. Check your " +
                'connection and try again.',
            },
          ]);
        }
      } finally {
        setPending(false);
        scrollToEnd();
      }
    },
    [turns, pending, plants]
  );

  const resetChat = () => {
    setTurns([]);
    setInput('');
  };

  const canSend = input.trim().length > 0 && !pending;

  return (
    <Modal animationType="fade" transparent visible={visible} onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.assistantKav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.assistantCard}>
            {/* Header */}
            <View style={styles.assistantHeader}>
              <View style={styles.assistantTitleWrap}>
                <Sparkles size={18} color={colors.accent} strokeWidth={2} />
                <Text style={styles.assistantTitle}>Willow</Text>
              </View>
              <View style={styles.assistantHeaderActions}>
                {turns.length > 0 && !needsSetup ? (
                  <TouchableOpacity
                    onPress={resetChat}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityLabel="Start a new chat"
                  >
                    <RotateCcw size={18} color={colors.textMuted} strokeWidth={2} />
                  </TouchableOpacity>
                ) : null}
                <TouchableOpacity
                  onPress={onClose}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel="Close"
                >
                  <X size={20} color={colors.textMuted} strokeWidth={2} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Body */}
            {needsSetup ? (
              <View style={styles.assistantSetup}>
                <TriangleAlert size={24} color={colors.warn} strokeWidth={2} />
                <Text style={styles.assistantSetupTitle}>Willow isn't set up yet</Text>
                <Text style={styles.assistantSetupText}>
                  Add a Gemini API key to <Text style={styles.assistantCode}>.env</Text> as{' '}
                  <Text style={styles.assistantCode}>EXPO_PUBLIC_GEMINI_API_KEY</Text>, then
                  restart Expo. A free key takes a minute at aistudio.google.com.
                </Text>
              </View>
            ) : (
              <ScrollView
                ref={scrollRef}
                style={styles.assistantScroll}
                contentContainerStyle={styles.assistantScrollContent}
                keyboardShouldPersistTaps="handled"
                onContentSizeChange={scrollToEnd}
              >
                <Bubble role="model" text={GREETING} />

                {turns.map((m, i) => (
                  <Bubble key={i} role={m.role} text={m.text} isError={m.isError} />
                ))}

                {pending ? <TypingBubble /> : null}

                {turns.length === 0 && !pending ? (
                  <View style={styles.assistantSuggestions}>
                    {SUGGESTIONS.map(s => (
                      <TouchableOpacity
                        key={s}
                        style={styles.assistantChip}
                        activeOpacity={0.8}
                        onPress={() => send(s)}
                      >
                        <Text style={styles.assistantChipText}>{s}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}
              </ScrollView>
            )}

            {/* Composer */}
            {needsSetup ? (
              <View style={styles.assistantComposer}>
                <TouchableOpacity style={styles.assistantSetupButton} onPress={onClose}>
                  <Text style={styles.buttonText}>Close</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.assistantComposer}>
                  <TextInput
                    style={styles.assistantInput}
                    value={input}
                    onChangeText={setInput}
                    placeholder="Ask about your plants…"
                    placeholderTextColor={colors.textMuted}
                    multiline
                    editable={!pending}
                    onSubmitEditing={() => send(input)}
                    returnKeyType="send"
                    blurOnSubmit
                  />
                  <TouchableOpacity
                    style={[styles.assistantSend, !canSend && styles.buttonDisabled]}
                    onPress={() => send(input)}
                    disabled={!canSend}
                    accessibilityLabel="Send"
                  >
                    {pending ? (
                      <ActivityIndicator size="small" color={colors.onAccent} />
                    ) : (
                      <ArrowUp size={18} color={colors.onAccent} strokeWidth={2.5} />
                    )}
                  </TouchableOpacity>
                </View>
                <Text style={styles.assistantDisclaimer}>
                  Willow uses Google Gemini: your questions and plant names are sent to Google
                  to answer them. AI can get plant advice wrong — double-check anything
                  important.
                </Text>
              </>
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
