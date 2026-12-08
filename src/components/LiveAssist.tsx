import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { KoreanTextInput } from '@/components/KoreanTextInput';
import { LineIcon } from '@/components/LineIcon';
import { PhraseGrid } from '@/components/PhraseGrid';
import { TypingBubble } from '@/components/TypingBubble';
import { fontFamily, palette } from '@/constants/design';
import {
  DIRECT_HANDLING,
  END_BUTTON,
  END_ERROR,
  ENDED_COPY,
  ENDING_COPY,
  HINT_CUSTOM,
  HINT_EDIT,
  HINT_PRESET,
  NUGO_HANDLING,
  SEND_BUTTON,
  SWITCHING_COPY,
  TAB_CUSTOM,
  TAB_EDIT,
  TAB_PRESET,
  TAKEOVER_BUTTON,
  VISIT_LINK,
  liveSaySource,
  phraseStatusCopy,
  shouldBlockPhraseResend,
  type PhraseSendStatus,
} from '@/lib/liveAssistCopy';
import { DEFAULT_QUICK_PHRASES, readQuickPhrases } from '@/services/quickPhrases';
import type { LiveCommandRequest, LiveRole, LiveSession } from '@/services/liveSession';

type Tab = 'preset' | 'edit' | 'custom';

const tabs: { id: Tab; label: string }[] = [
  { id: 'preset', label: TAB_PRESET },
  { id: 'edit', label: TAB_EDIT },
  { id: 'custom', label: TAB_CUSTOM },
];

export function LiveAssist({
  session,
  preview = false,
  onSend,
  visitId,
  onOpenVisit,
}: {
  session: LiveSession;
  preview?: boolean;
  onSend: (command: LiveCommandRequest) => Promise<string | void>;
  visitId?: string | null;
  onOpenVisit?: () => void;
}) {
  const openVisit = onOpenVisit ?? (visitId ? () => router.push(`/visit/${visitId}`) : undefined);
  const phrases = useMemo(() => {
    const stored = readQuickPhrases();
    return stored.length ? stored : [...DEFAULT_QUICK_PHRASES];
  }, []);
  const [tab, setTab] = useState<Tab>('preset');
  const [expanded, setExpanded] = useState(false);
  const [editDraft, setEditDraft] = useState('');
  const [editOriginal, setEditOriginal] = useState<string | null>(null);
  const [customDraft, setCustomDraft] = useState('');
  const [flights, setFlights] = useState<Partial<Record<Tab, { text: string; at: number }>>>({});
  const [endError, setEndError] = useState(false);
  const replayKey = preview && session.phase === 'ai' ? session.id : '';
  const [replay, setReplay] = useState({ key: replayKey, tick: 0 });
  if (replay.key !== replayKey) setReplay({ key: replayKey, tick: 0 });
  const [fadeTop, setFadeTop] = useState(false);
  const stickToBottom = useRef(true);
  const chatRef = useRef<ScrollView>(null);
  const chatWebRef = useRef<HTMLDivElement | null>(null);
  const tabIndex = Math.max(0, tabs.findIndex((item) => item.id === tab));
  const [trackWidth, setTrackWidth] = useState(0);
  const [tabSlide] = useState(() => new Animated.Value(tabIndex));
  const tabInner = Math.max(0, trackWidth - 8);
  const tabWidth = tabInner > 0 ? tabInner / tabs.length : 0;

  useEffect(() => {
    if (!replayKey) return;
    const timer = setTimeout(() => {
      setReplay((current) => (current.key === replayKey ? { key: replayKey, tick: 1 } : current));
    }, 1400);
    return () => clearTimeout(timer);
  }, [replayKey]);

  const previewSpeaking: LiveRole | null = replayKey ? (replay.tick === 0 ? 'visitor' : 'nugo') : null;
  const typingRole = preview ? previewSpeaking : session.speakingRole;
  const latest = session.messages[session.messages.length - 1];
  const showTyping =
    Boolean(typingRole) &&
    session.phase !== 'ended' &&
    session.phase !== 'ending' &&
    (preview || latest?.role !== typingRole);

  useEffect(() => {
    const animation = Animated.spring(tabSlide, {
      toValue: tabIndex,
      damping: 16,
      stiffness: 240,
      mass: 0.7,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [tabIndex, tabSlide]);

  const flightCommand = (tabId: Tab) => {
    const flight = flights[tabId];
    if (!flight) return undefined;
    return session.commands.slice(flight.at).find((item) => item.type === 'say' && item.text === flight.text);
  };
  const tabSending = (tabId: Tab) => {
    const flight = flights[tabId];
    if (!flight) return false;
    const command = flightCommand(tabId);
    return !command || command.status === 'pending';
  };
  const presetSending = tabSending('preset') ? flights.preset?.text ?? null : null;
  const editSending = tabSending('edit');
  const customSending = tabSending('custom');
  const editFailed = flightCommand('edit')?.status === 'failed';
  const customFailed = flightCommand('custom')?.status === 'failed';

  const sendText = async (tabId: Tab, text: string, original: string | null) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (shouldBlockPhraseResend(tabSending(tabId) ? 'sending' : 'idle')) return;
    setFlights((current) => ({ ...current, [tabId]: { text: trimmed, at: session.commands.length } }));
    try {
      await onSend({ type: 'say', text: trimmed, textSource: liveSaySource(original, trimmed) });
    } catch {
      setFlights((current) => {
        const next = { ...current };
        delete next[tabId];
        return next;
      });
    }
  };

  const onChatScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    setFadeTop(contentOffset.y > 8);
    stickToBottom.current = contentOffset.y + layoutMeasurement.height >= contentSize.height - 28;
  };

  const pinChatToLatest = () => {
    if (!stickToBottom.current) return;
    if (Platform.OS === 'web' && chatWebRef.current) {
      const node = chatWebRef.current;
      node.scrollTop = node.scrollHeight;
      requestAnimationFrame(() => {
        node.scrollTop = node.scrollHeight;
      });
      return;
    }
    chatRef.current?.scrollToEnd({ animated: false });
  };

  useEffect(() => {
    pinChatToLatest();
    const timer = setTimeout(pinChatToLatest, 80);
    return () => clearTimeout(timer);
  }, [session.messages.length, showTyping]);

  const sendEnd = async () => {
    setEndError(false);
    try {
      await onSend({ type: 'end' });
    } catch {
      setEndError(true);
    }
  };

  const editStatus: PhraseSendStatus = editSending ? 'sending' : editFailed ? 'failed' : 'idle';
  const customStatus: PhraseSendStatus = customSending ? 'sending' : customFailed ? 'failed' : 'idle';

  return (
    <View style={styles.wrap}>
      <View style={styles.phaseRow}>
        <Text style={styles.phase}>
          {session.phase === 'ended'
            ? ENDED_COPY
            : session.phase === 'ending'
              ? ENDING_COPY
              : session.phase === 'direct'
                ? DIRECT_HANDLING
                : session.phase === 'switching'
                  ? SWITCHING_COPY
                  : NUGO_HANDLING}
        </Text>
        {session.phase === 'ended' && openVisit ? (
          <Pressable accessibilityRole="button" onPress={openVisit}>
            <Text style={styles.visitLink}>{VISIT_LINK}</Text>
          </Pressable>
        ) : null}
      </View>

      <View style={styles.chatShell}>
        {Platform.OS === 'web' ? (
          <>
          <style>{'[data-nugo-chat]::-webkit-scrollbar{display:none}'}</style>
          <div
            data-nugo-chat="1"
            onScroll={(event) => {
              const node = event.currentTarget;
              setFadeTop(node.scrollTop > 8);
              stickToBottom.current = node.scrollTop + node.clientHeight >= node.scrollHeight - 28;
            }}
            ref={(node) => {
              chatWebRef.current = node;
              if (node) pinChatToLatest();
            }}
            style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            {session.messages.map((message) => (
              <View
                key={message.id}
                style={[styles.bubbleRow, message.role === 'visitor' ? styles.left : styles.right]}>
                <View
                  style={[
                    styles.bubble,
                    message.role === 'visitor' && styles.visitorBubble,
                    message.role === 'nugo' && styles.nugoBubble,
                    message.role === 'user' && styles.userBubble,
                  ]}>
                  <Text style={[styles.bubbleText, message.role === 'visitor' && styles.visitorText]}>{message.text}</Text>
                </View>
              </View>
            ))}
            {showTyping && typingRole ? <TypingBubble role={typingRole} /> : null}
          </div>
          </>
        ) : (
        <ScrollView
          onContentSizeChange={pinChatToLatest}
          onScroll={onChatScroll}
          ref={chatRef}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          style={styles.chat}>
          {session.messages.map((message) => (
            <View
              key={message.id}
              style={[styles.bubbleRow, message.role === 'visitor' ? styles.left : styles.right]}>
              <View
                style={[
                  styles.bubble,
                  message.role === 'visitor' && styles.visitorBubble,
                  message.role === 'nugo' && styles.nugoBubble,
                  message.role === 'user' && styles.userBubble,
                ]}>
                <Text style={[styles.bubbleText, message.role === 'visitor' && styles.visitorText]}>{message.text}</Text>
              </View>
            </View>
          ))}
          {showTyping && typingRole ? <TypingBubble role={typingRole} /> : null}
        </ScrollView>
        )}
        {fadeTop ? (
          <View pointerEvents="none" style={styles.fade}>
            {Platform.OS === 'web' ? (
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: `linear-gradient(to bottom, ${palette.background}, rgba(244, 246, 251, 0))`,
                }}
              />
            ) : (
              <View style={styles.fadeNative} />
            )}
          </View>
        ) : null}
      </View>

      {session.phase === 'ai' || session.phase === 'switching' ? (
        <Pressable
          accessibilityRole="button"
          disabled={session.phase === 'switching'}
          onPress={() => void onSend({ type: 'takeover' })}
          style={({ pressed }) => [styles.primary, session.phase === 'switching' && styles.disabled, pressed && styles.pressShrink]}>
          <Text style={styles.primaryText}>{session.phase === 'switching' ? SWITCHING_COPY : TAKEOVER_BUTTON}</Text>
        </Pressable>
      ) : null}

      {session.inputEnabled ? (
        <View style={styles.panel}>
          <View
            onLayout={(event: LayoutChangeEvent) => setTrackWidth(event.nativeEvent.layout.width)}
            style={styles.tabTrack}>
            {tabWidth > 0 ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.tabThumb,
                  {
                    width: tabWidth,
                    transform: [
                      {
                        translateX: tabSlide.interpolate({
                          inputRange: tabs.map((_, index) => index),
                          outputRange: tabs.map((_, index) => index * tabWidth),
                        }),
                      },
                    ],
                  },
                ]}
              />
            ) : null}
            {tabs.map((item) => (
              <Pressable
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === item.id }}
                key={item.id}
                onPress={() => setTab(item.id)}
                style={({ pressed }) => [styles.tab, pressed && styles.pressShrink]}>
                <Text style={[styles.tabLabel, tab === item.id && styles.tabLabelOn]}>{item.label}</Text>
              </Pressable>
            ))}
          </View>

          <ScrollView nestedScrollEnabled showsVerticalScrollIndicator={false} style={styles.panelScroll}>
            {tab === 'preset' ? (
              <View style={styles.block}>
                <PhraseGrid
                  expanded={expanded}
                  onExpand={() => setExpanded(true)}
                  onPress={(phrase) => void sendText('preset', phrase, phrase)}
                  phrases={phrases}
                  sendingText={presetSending}
                />
                <Text style={styles.hint}>{HINT_PRESET}</Text>
              </View>
            ) : null}

            {tab === 'edit' ? (
              <View style={styles.block}>
                <PhraseGrid
                  expanded={expanded}
                  onExpand={() => setExpanded(true)}
                  onPress={(phrase) => {
                    setEditDraft(phrase);
                    setEditOriginal(phrase);
                  }}
                  phrases={phrases}
                  selectedText={editOriginal}
                />
                <ClearableInput
                  accessibilityLabel="수정할 문구"
                  onChangeText={setEditDraft}
                  onClear={() => setEditDraft('')}
                  placeholder="문구를 고친 뒤 보내기"
                  value={editDraft}
                />
                <Pressable
                  accessibilityRole="button"
                  disabled={!editDraft.trim() || editSending}
                  onPress={() => void sendText('edit', editDraft, editOriginal)}
                  style={({ pressed }) => [styles.send, (!editDraft.trim() || editSending) && styles.disabled, pressed && styles.pressShrink]}>
                  <Text style={styles.sendText}>{SEND_BUTTON}</Text>
                </Pressable>
                {phraseStatusCopy(editStatus) ? <Text style={styles.status}>{phraseStatusCopy(editStatus)}</Text> : null}
                <Text style={styles.hint}>{HINT_EDIT}</Text>
              </View>
            ) : null}

            {tab === 'custom' ? (
              <View style={styles.block}>
                <ClearableInput
                  accessibilityLabel="직접 입력"
                  onChangeText={setCustomDraft}
                  onClear={() => setCustomDraft('')}
                  placeholder="직접 입력"
                  value={customDraft}
                />
                <Pressable
                  accessibilityRole="button"
                  disabled={!customDraft.trim() || customSending}
                  onPress={() => void sendText('custom', customDraft, null)}
                  style={({ pressed }) => [styles.send, (!customDraft.trim() || customSending) && styles.disabled, pressed && styles.pressShrink]}>
                  <Text style={styles.sendText}>{SEND_BUTTON}</Text>
                </Pressable>
                {phraseStatusCopy(customStatus) ? <Text style={styles.status}>{phraseStatusCopy(customStatus)}</Text> : null}
                <Text style={styles.hint}>{HINT_CUSTOM}</Text>
              </View>
            ) : null}
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            onPress={() => void sendEnd()}
            style={({ pressed }) => [styles.end, pressed && styles.pressShrink]}>
            <Text style={styles.endText}>{END_BUTTON}</Text>
          </Pressable>
          {endError ? <Text style={styles.endError}>{END_ERROR}</Text> : null}
        </View>
      ) : null}
    </View>
  );
}

function ClearableInput({
  value,
  onChangeText,
  onClear,
  placeholder,
  accessibilityLabel,
}: {
  value: string;
  onChangeText: (value: string) => void;
  onClear: () => void;
  placeholder?: string;
  accessibilityLabel?: string;
}) {
  return (
    <View style={styles.inputRow}>
      <KoreanTextInput
        accessibilityLabel={accessibilityLabel}
        onChangeText={onChangeText}
        placeholder={placeholder}
        style={styles.input}
        value={value}
      />
      {value ? (
        <Pressable
          accessibilityLabel="입력 지우기"
          accessibilityRole="button"
          hitSlop={8}
          onPress={onClear}
          style={({ pressed }) => [styles.clear, pressed && styles.pressShrink]}>
          <LineIcon color={palette.muted} name="close" size={14} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, minHeight: 0, overflow: 'hidden', gap: 10 },
  phaseRow: { minHeight: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  phase: { color: palette.ink, fontFamily, fontSize: 15, fontWeight: '700' },
  visitLink: { color: palette.key, fontFamily, fontSize: 13, fontWeight: '700' },
  chatShell: { flex: 1, minHeight: 0, overflow: 'hidden', position: 'relative' },
  chat: { flex: 1, minHeight: 0, overflow: 'hidden' },
  fade: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 28,
  },
  fadeNative: {
    flex: 1,
    backgroundColor: palette.background,
    opacity: 0.86,
  },
  bubbleRow: { width: '100%', marginBottom: 8, flexDirection: 'row' },
  left: { justifyContent: 'flex-start' },
  right: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '84%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  visitorBubble: { backgroundColor: '#F3F1EA' },
  nugoBubble: { backgroundColor: palette.keySoft },
  userBubble: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line },
  bubbleText: { color: palette.ink, fontFamily, fontSize: 14, fontWeight: '500', lineHeight: 21 },
  visitorText: { color: '#3A3F4A' },
  primary: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: palette.key,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: palette.surface, fontFamily, fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  pressShrink: { transform: [{ scale: 0.97 }] },
  panel: {
    gap: 10,
    paddingTop: 4,
    borderTopWidth: 1,
    borderTopColor: palette.line,
    flexShrink: 0,
  },
  tabTrack: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: palette.soft,
    borderRadius: 16,
    padding: 4,
  },
  tabThumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 12,
    backgroundColor: palette.surface,
  },
  tab: { flex: 1, minHeight: 36, alignItems: 'center', justifyContent: 'center', zIndex: 1 },
  tabLabel: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '600' },
  tabLabelOn: { color: palette.ink, fontWeight: '800' },
  panelScroll: { maxHeight: 150 },
  block: { gap: 10, paddingBottom: 4 },
  hint: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500', lineHeight: 18 },
  inputRow: { position: 'relative', justifyContent: 'center' },
  input: { paddingRight: 36 },
  clear: {
    position: 'absolute',
    right: 10,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#E4E7F0',
  },
  send: {
    minHeight: 44,
    borderRadius: 14,
    backgroundColor: palette.key,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: palette.surface, fontFamily, fontSize: 14, fontWeight: '700' },
  status: { color: palette.key, fontFamily, fontSize: 12, fontWeight: '700' },
  end: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: palette.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  endText: { color: '#9B2C3C', fontFamily, fontSize: 14, fontWeight: '700' },
  endError: { color: palette.danger, fontFamily, fontSize: 12, fontWeight: '600' },
});
