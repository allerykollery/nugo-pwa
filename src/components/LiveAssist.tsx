import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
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
  SENDING_COPY,
  SWITCHING_COPY,
  TAB_CUSTOM,
  TAB_EDIT,
  TAB_PRESET,
  TAKEOVER_BUTTON,
  VISIT_LINK,
  liveSaySource,
  phraseFlightPhase,
  phraseSendBlocked,
  phraseStatusCopy,
  type PhraseFlightPhase,
  type PhraseSendStatus,
} from '@/lib/liveAssistCopy';
import { speakerName } from '@/lib/speakers';
import { DEFAULT_QUICK_PHRASES, readQuickPhrases } from '@/services/quickPhrases';
import type { LiveCommandRequest, LiveMessage, LiveRole, LiveSession } from '@/services/liveSession';

type Tab = 'preset' | 'edit' | 'custom';

const tabs: { id: Tab; label: string }[] = [
  { id: 'preset', label: TAB_PRESET },
  { id: 'edit', label: TAB_EDIT },
  { id: 'custom', label: TAB_CUSTOM },
];

const tabHint: Record<Tab, string> = {
  preset: HINT_PRESET,
  edit: HINT_EDIT,
  custom: HINT_CUSTOM,
};

const CUSTOM_ITEM_ID = 'typed';

function requestKey(tabId: Tab, itemId: string) {
  return `${tabId}:${itemId}`;
}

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
    const source = stored.length ? stored : [...DEFAULT_QUICK_PHRASES];
    return source.map((text, index) => ({ id: `phrase-${index}`, text }));
  }, []);
  const [tab, setTab] = useState<Tab>('preset');
  const [editDraft, setEditDraft] = useState('');
  const [editOriginal, setEditOriginal] = useState<string | null>(null);
  const [editItemId, setEditItemId] = useState<string | null>(null);
  const [customDraft, setCustomDraft] = useState('');
  const [flights, setFlights] = useState<Record<string, { commandId?: string; settled?: 'done' | 'failed' }>>({});
  const editDraftRef = useRef('');
  const customDraftRef = useRef('');
  const gates = useRef<Record<string, { open: boolean }>>({});
  const updateEditDraft = (value: string) => {
    editDraftRef.current = value;
    setEditDraft(value);
  };
  const updateCustomDraft = (value: string) => {
    customDraftRef.current = value;
    setCustomDraft(value);
  };
  const [endError, setEndError] = useState(false);
  const replayKey = preview && session.phase === 'ai' ? session.id : '';
  const [replay, setReplay] = useState({ key: replayKey, tick: 0 });
  if (replay.key !== replayKey) setReplay({ key: replayKey, tick: 0 });
  const [fadeTop, setFadeTop] = useState(false);
  const [scrollActive, setScrollActive] = useState(false);
  const [keyboardInset, setKeyboardInset] = useState(0);
  const [assistHeight, setAssistHeight] = useState(0);
  const stickToBottom = useRef(true);
  const chatRef = useRef<ScrollView>(null);
  const chatWebRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const scrollIdle = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tabIndex = Math.max(0, tabs.findIndex((item) => item.id === tab));
  const [trackWidth, setTrackWidth] = useState(0);
  const [tabSlide] = useState(() => new Animated.Value(tabIndex));
  const [editorReveal] = useState(() => new Animated.Value(0));
  const tabInner = Math.max(0, trackWidth - 8);
  const tabWidth = tabInner > 0 ? tabInner / tabs.length : 0;
  const editorOpen = tab === 'edit' && Boolean(editDraft || editOriginal);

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

  useEffect(() => {
    const animation = Animated.timing(editorReveal, {
      toValue: editorOpen ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [editorOpen, editorReveal]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;
    const viewport = window.visualViewport;
    const onResize = () => {
      setKeyboardInset(Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop));
    };
    onResize();
    viewport.addEventListener('resize', onResize);
    viewport.addEventListener('scroll', onResize);
    return () => {
      viewport.removeEventListener('resize', onResize);
      viewport.removeEventListener('scroll', onResize);
    };
  }, []);

  const commandFor = (key: string) => {
    const flight = flights[key];
    if (!flight?.commandId) return undefined;
    return session.commands.find((item) => item.type === 'say' && item.id === flight.commandId);
  };
  const phaseFor = (tabId: Tab, itemId: string): PhraseFlightPhase => {
    const key = requestKey(tabId, itemId);
    return phraseFlightPhase(flights[key], commandFor(key)?.status);
  };
  const presetSendingIds = phrases.flatMap((phrase) => (phraseSendBlocked(phaseFor('preset', phrase.id)) ? [phrase.id] : []));
  const editPhase = editItemId ? phaseFor('edit', editItemId) : 'idle';
  const customPhase = phaseFor('custom', CUSTOM_ITEM_ID);
  const editSending = phraseSendBlocked(editPhase);
  const customSending = phraseSendBlocked(customPhase);
  const editFailed = editPhase === 'failed';
  const customFailed = customPhase === 'failed';

  useEffect(() => {
    for (const [key, flight] of Object.entries(flights)) {
      if (!flight.settled && !flight.commandId) continue;
      const command = flight.commandId
        ? session.commands.find((item) => item.type === 'say' && item.id === flight.commandId)
        : undefined;
      const phase = phraseFlightPhase(flight, command?.status);
      if (!phraseSendBlocked(phase) && gates.current[key]) gates.current[key].open = true;
    }
    setFlights((current) => {
      let changed = false;
      const next = { ...current };
      for (const [key, flight] of Object.entries(current)) {
        if (flight.settled || !flight.commandId) continue;
        const command = session.commands.find((item) => item.type === 'say' && item.id === flight.commandId);
        if (!command || command.status === 'pending') continue;
        next[key] = { ...flight, settled: command.status === 'failed' ? 'failed' : 'done' };
        if (gates.current[key]) gates.current[key].open = true;
        changed = true;
      }
      return changed ? next : current;
    });
  }, [flights, session.commands]);

  const sendText = async (tabId: Tab, itemId: string, text: string, original: string | null) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const key = requestKey(tabId, itemId);
    const gate = gates.current[key];
    if (gate && !gate.open) return;
    const phase = phraseFlightPhase(flights[key], commandFor(key)?.status);
    if (phraseSendBlocked(phase)) return;
    gates.current[key] = { open: false };
    setFlights((current) => ({ ...current, [key]: {} }));
    const release = () => {
      if (gates.current[key]) gates.current[key].open = true;
      setFlights((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    };
    try {
      const commandId = await onSend({ type: 'say', text: trimmed, textSource: liveSaySource(original, trimmed) });
      if (typeof commandId !== 'string' || !commandId) {
        release();
        return;
      }
      setFlights((current) => ({ ...current, [key]: { commandId } }));
    } catch {
      release();
    }
  };

  const markScroll = (node: { scrollTop: number; clientHeight: number; scrollHeight: number }) => {
    setFadeTop(node.scrollTop > 8);
    stickToBottom.current = node.scrollTop + node.clientHeight >= node.scrollHeight - 28;
    const track = trackRef.current;
    const thumb = thumbRef.current;
    if (!track || !thumb) return;
    const overflow = node.scrollHeight > node.clientHeight + 4;
    track.style.opacity = overflow ? '1' : '0';
    if (!overflow) return;
    const thumbH = Math.max(22, (node.clientHeight / node.scrollHeight) * node.clientHeight);
    const maxTop = Math.max(0, node.clientHeight - thumbH);
    const top = node.scrollHeight === node.clientHeight ? 0 : (node.scrollTop / (node.scrollHeight - node.clientHeight)) * maxTop;
    thumb.style.height = `${thumbH}px`;
    thumb.style.transform = `translateY(${top}px)`;
  };

  const onChatScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    markScroll({
      scrollTop: contentOffset.y,
      clientHeight: layoutMeasurement.height,
      scrollHeight: contentSize.height,
    });
  };

  const bumpScrollbar = () => {
    setScrollActive(true);
    if (scrollIdle.current) clearTimeout(scrollIdle.current);
    scrollIdle.current = setTimeout(() => setScrollActive(false), 260);
  };

  const pinChatToLatest = () => {
    if (!stickToBottom.current) return;
    if (Platform.OS === 'web' && chatWebRef.current) {
      const node = chatWebRef.current;
      node.scrollTop = node.scrollHeight;
      requestAnimationFrame(() => {
        node.scrollTop = node.scrollHeight;
        markScroll(node);
      });
      return;
    }
    chatRef.current?.scrollToEnd({ animated: false });
  };

  useEffect(() => {
    pinChatToLatest();
    const timer = setTimeout(pinChatToLatest, 80);
    return () => clearTimeout(timer);
  }, [session.messages.length, showTyping]); // eslint-disable-line react-hooks/exhaustive-deps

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
  const dockHeight = tab === 'custom' || editorOpen ? 96 : 0;
  const reserved = 40 + 20 + 44 + 24 + dockHeight + (keyboardInset > 80 ? 24 : 0);
  const phraseMax = Math.max(0, Math.min(editorOpen ? 52 : 128, assistHeight - reserved - 64));

  const thread = (
    <>
      {session.messages.map((message) => (
        <ChatBubble key={message.id} message={message} />
      ))}
      {showTyping && typingRole ? <TypingBubble role={typingRole} /> : null}
    </>
  );

  return (
    <View onLayout={(event) => setAssistHeight(event.nativeEvent.layout.height)} style={styles.wrap}>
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
          <div
            data-nugo-chat="1"
            onScroll={(event) => {
              bumpScrollbar();
              markScroll(event.currentTarget);
            }}
            ref={(node) => {
              chatWebRef.current = node;
              if (node) pinChatToLatest();
            }}
            style={{ flex: 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
            <style>{'[data-nugo-chat]::-webkit-scrollbar{display:none;width:0;height:0}'}</style>
            {thread}
          </div>
        ) : (
          <ScrollView
            onContentSizeChange={pinChatToLatest}
            onScroll={onChatScroll}
            ref={chatRef}
            scrollEventThrottle={16}
            showsVerticalScrollIndicator={false}
            style={styles.chat}>
            {thread}
          </ScrollView>
        )}
        {Platform.OS === 'web' ? (
          <div
            ref={trackRef}
            style={{
              position: 'absolute',
              top: 4,
              right: 1,
              bottom: 4,
              width: scrollActive ? 5 : 3,
              borderRadius: 99,
              background: 'transparent',
              opacity: 0,
              transition: 'width 160ms ease, opacity 180ms ease',
              pointerEvents: 'none',
            }}>
            <div
              ref={thumbRef}
              style={{
                width: '100%',
                borderRadius: 99,
                background: scrollActive ? 'rgba(39, 54, 95, 0.42)' : 'rgba(39, 54, 95, 0.22)',
                transition: 'background-color 160ms ease',
              }}
            />
          </div>
        ) : null}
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

          <Text style={styles.hint}>{tabHint[tab]}</Text>

          {tab !== 'custom' ? (
            <ScrollView
              nestedScrollEnabled
              showsVerticalScrollIndicator={false}
              style={[styles.phraseScroll, { maxHeight: phraseMax }]}>
              <View style={styles.grid}>
                <PhraseGrid
                  onPress={(phrase) => {
                    if (tab === 'preset') {
                      void sendText('preset', phrase.id, phrase.text, phrase.text);
                      return;
                    }
                    updateEditDraft(phrase.text);
                    setEditOriginal(phrase.text);
                    setEditItemId(phrase.id);
                  }}
                  phrases={phrases}
                  selectedId={tab === 'edit' ? editItemId : null}
                  sendingIds={tab === 'preset' ? presetSendingIds : []}
                />
              </View>
            </ScrollView>
          ) : null}

          {tab === 'edit' ? (
            <Animated.View
              style={[
                styles.editorDock,
                {
                  maxHeight: editorReveal.interpolate({ inputRange: [0, 1], outputRange: [0, 96] }),
                  opacity: editorReveal,
                },
              ]}>
              {editorOpen ? (
                <>
                  <ClearableInput
                    accessibilityLabel="수정할 문구"
                    onChangeText={updateEditDraft}
                    onClear={() => updateEditDraft('')}
                    placeholder="문구를 고친 뒤 보내기"
                    value={editDraft}
                  />
                  <Pressable
                    accessibilityRole="button"
                    disabled={!editDraft.trim() || !editItemId || editSending}
                    onPress={() => {
                      if (!editItemId) return;
                      void sendText('edit', editItemId, editDraftRef.current, editOriginal);
                    }}
                    style={({ pressed }) => [styles.send, (!editDraft.trim() || !editItemId || editSending) && styles.disabled, pressed && styles.pressShrink]}>
                    <Text style={styles.sendText}>{editSending ? SENDING_COPY : SEND_BUTTON}</Text>
                  </Pressable>
                  {editStatus === 'failed' ? <Text style={styles.status}>{phraseStatusCopy('failed')}</Text> : null}
                </>
              ) : null}
            </Animated.View>
          ) : null}

          {tab === 'custom' ? (
            <View style={styles.editorDock}>
              <ClearableInput
                accessibilityLabel="직접 입력"
                onChangeText={updateCustomDraft}
                onClear={() => updateCustomDraft('')}
                placeholder="직접 입력"
                value={customDraft}
              />
              <Pressable
                accessibilityRole="button"
                disabled={!customDraft.trim() || customSending}
                onPress={() => void sendText('custom', CUSTOM_ITEM_ID, customDraftRef.current, null)}
                style={({ pressed }) => [styles.send, (!customDraft.trim() || customSending) && styles.disabled, pressed && styles.pressShrink]}>
                <Text style={styles.sendText}>{customSending ? SENDING_COPY : SEND_BUTTON}</Text>
              </Pressable>
              {customStatus === 'failed' ? <Text style={styles.status}>{phraseStatusCopy('failed')}</Text> : null}
            </View>
          ) : null}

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

function ChatBubble({ message }: { message: LiveMessage }) {
  const visitor = message.role === 'visitor';
  return (
    <View style={[styles.bubbleRow, visitor ? styles.left : styles.right]}>
      <View style={styles.stack}>
        <Text style={[styles.speaker, visitor ? styles.speakerLeft : styles.speakerRight]}>{speakerName(message.role)}</Text>
        <View
          style={[
            styles.bubble,
            visitor && styles.visitorBubble,
            message.role === 'nugo' && styles.nugoBubble,
            message.role === 'user' && styles.userBubble,
          ]}>
          <Text style={[styles.bubbleText, visitor && styles.visitorText]}>{message.text}</Text>
        </View>
      </View>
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
  const [focused, setFocused] = useState(false);
  return (
    <View style={[styles.inputRow, focused && styles.inputRowFocus]}>
      <KoreanTextInput
        accessibilityLabel={accessibilityLabel}
        onChangeText={onChangeText}
        onFocusChange={setFocused}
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
  wrap: { flex: 1, minHeight: 0, overflow: 'hidden', gap: 6 },
  phaseRow: { minHeight: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 },
  phase: { color: palette.ink, fontFamily, fontSize: 15, fontWeight: '700' },
  visitLink: { color: palette.key, fontFamily, fontSize: 13, fontWeight: '700' },
  chatShell: { flex: 1, minHeight: 64, overflow: 'hidden', position: 'relative' },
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
  stack: { maxWidth: '84%', gap: 4 },
  speaker: { color: palette.muted, fontFamily, fontSize: 11, fontWeight: '600' },
  speakerLeft: { textAlign: 'left' },
  speakerRight: { textAlign: 'right' },
  bubble: { borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8 },
  visitorBubble: { backgroundColor: '#DDE3F0' },
  nugoBubble: { backgroundColor: palette.keySoft },
  userBubble: { backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line },
  bubbleText: { color: palette.ink, fontFamily, fontSize: 14, fontWeight: '500', lineHeight: 21 },
  visitorText: { color: '#1C2333' },
  primary: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: palette.key,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  primaryText: { color: palette.surface, fontFamily, fontSize: 15, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  pressShrink: { transform: [{ scale: 0.97 }] },
  panel: {
    gap: 6,
    paddingTop: 8,
    boxShadow: '0 -10px 18px rgba(28, 35, 51, 0.06)',
    flexShrink: 0,
    backgroundColor: palette.background,
  },
  tabTrack: {
    position: 'relative',
    flexDirection: 'row',
    backgroundColor: palette.soft,
    borderRadius: 16,
    padding: 4,
    flexShrink: 0,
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
  hint: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500', lineHeight: 18, paddingHorizontal: 2, flexShrink: 0 },
  phraseScroll: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 2 },
  editorDock: {
    gap: 8,
    overflow: 'hidden',
    flexShrink: 0,
  },
  inputRow: {
    position: 'relative',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: palette.line,
    backgroundColor: palette.surface,
  },
  inputRowFocus: {
    borderColor: palette.key,
    backgroundColor: '#FFFFFF',
    boxShadow: '0 0 0 3px rgba(39, 54, 95, 0.12)',
  },
  input: { backgroundColor: 'transparent', paddingRight: 36 },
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
    minHeight: 40,
    borderRadius: 14,
    backgroundColor: palette.key,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { color: palette.surface, fontFamily, fontSize: 14, fontWeight: '700' },
  status: { color: palette.key, fontFamily, fontSize: 12, fontWeight: '700' },
  end: {
    minHeight: 42,
    borderRadius: 14,
    backgroundColor: palette.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  endText: { color: '#9B2C3C', fontFamily, fontSize: 14, fontWeight: '700' },
  endError: { color: palette.danger, fontFamily, fontSize: 12, fontWeight: '600' },
});
