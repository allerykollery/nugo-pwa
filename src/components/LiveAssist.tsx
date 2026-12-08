import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KoreanTextInput } from '@/components/KoreanTextInput';
import { PhraseStrip } from '@/components/PhraseStrip';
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
  SEND_FAIL_COPY,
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
import { PREPARING_COPY } from '@/lib/visitNotifications';
import { sendLiveCommand, type LiveCommandRequest, type LiveSession } from '@/services/liveSession';
import { readQuickPhrases } from '@/services/quickPhrases';

const phaseLabel = {
  ai: NUGO_HANDLING,
  switching: SWITCHING_COPY,
  direct: DIRECT_HANDLING,
  ending: ENDING_COPY,
  ended: ENDED_COPY,
} as const;

type ResponseTab = 'preset' | 'edit' | 'custom';

function speakerName(role: LiveSession['messages'][number]['role']) {
  if (role === 'visitor') return '방문자';
  if (role === 'user') return '내 응대';
  return '누고';
}

export function LiveAssist({
  session,
  visitId,
  onSendCommand,
}: {
  session: LiveSession;
  visitId?: string | null;
  onSendCommand?: (command: LiveCommandRequest) => Promise<void>;
}) {
  const [tab, setTab] = useState<ResponseTab>('preset');
  const [phrases] = useState(readQuickPhrases);
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [customDraft, setCustomDraft] = useState('');
  const [sendError, setSendError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [endingRequest, setEndingRequest] = useState(false);
  const [localStatus, setLocalStatus] = useState<Record<string, PhraseSendStatus>>({});
  const endCommand = [...session.commands].reverse().find((item) => item.type === 'end');
  const ending = endingRequest || session.phase === 'ending' || endCommand?.status === 'pending';
  const endFailed = Boolean(endCommand?.status === 'failed' && !endingRequest);
  const canRespond = session.status === 'user_handling' && session.inputEnabled && !ending;
  const phaseText = ending && session.phase !== 'ended' ? ENDING_COPY : phaseLabel[session.phase];

  const commandStatus = useMemo(() => {
    const map: Record<string, PhraseSendStatus> = {};
    for (const command of session.commands) {
      if (command.type !== 'say' || !command.text) continue;
      map[command.text] = command.status === 'done' ? 'done' : command.status === 'failed' ? 'failed' : 'sending';
    }
    return map;
  }, [session.commands]);

  const statusFor = (phrase: string): PhraseSendStatus => commandStatus[phrase] ?? localStatus[phrase] ?? 'idle';

  const send = async (command: LiveCommandRequest) => {
    if (command.type === 'end' && (endingRequest || endCommand?.status === 'pending')) return;
    if (command.type === 'say') {
      const text = command.text.trim();
      if (!text) return;
      if (shouldBlockPhraseResend(statusFor(text))) return;
      setLocalStatus((current) => ({ ...current, [text]: 'sending' }));
    }
    setSending(true);
    if (command.type === 'end') {
      setEndingRequest(true);
      setSendError(null);
    } else {
      setSendError(null);
    }
    try {
      if (onSendCommand) await onSendCommand(command);
      else await sendLiveCommand(session.id, command);
    } catch (error) {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
      console.error('[live:command]', code, error);
      if (command.type === 'say') {
        setLocalStatus((current) => ({ ...current, [command.text.trim()]: 'failed' }));
        setSendError(SEND_FAIL_COPY);
      } else {
        setSendError(command.type === 'end' ? END_ERROR : SEND_FAIL_COPY);
      }
    } finally {
      setSending(false);
      if (command.type === 'end') setEndingRequest(false);
    }
  };

  const sendEdited = () => {
    const text = editDraft.trim();
    if (!text || editIndex === null) return;
    const original = phrases[editIndex] ?? '';
    void send({ type: 'say', text, textSource: liveSaySource(original, text) });
  };

  const sendCustom = () => {
    const text = customDraft.trim();
    if (!text) return;
    void send({ type: 'say', text, textSource: 'custom' });
  };

  return (
    <View style={styles.wrap}>
      <Text accessibilityLiveRegion="polite" style={styles.phase}>
        {phaseText}
      </Text>
      <View style={styles.thread}>
        {session.messages.map((message) => (
          <View key={message.id} style={[styles.bubble, message.role !== 'visitor' ? styles.bubbleMine : styles.bubbleVisitor]}>
            <Text style={styles.speaker}>{speakerName(message.role)}</Text>
            <Text style={styles.bubbleText}>{message.text}</Text>
          </View>
        ))}
      </View>
      {session.phase === 'ended' ? (
        <View style={styles.ended}>
          {visitId ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push({ pathname: '/visit/[id]', params: { id: visitId } })}
              style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
              <Text style={styles.primaryText}>{VISIT_LINK}</Text>
            </Pressable>
          ) : (
            <Text style={styles.notice}>{PREPARING_COPY}</Text>
          )}
        </View>
      ) : (
        <>
          {endFailed ? <Text style={[styles.notice, styles.error]}>{END_ERROR}</Text> : null}
          {sendError && sendError !== END_ERROR ? <Text style={[styles.notice, styles.error]}>{sendError}</Text> : null}
          {ending ? null : !canRespond ? (
            <Pressable
              accessibilityRole="button"
              disabled={sending || session.phase === 'switching'}
              onPress={() => void send({ type: 'takeover' })}
              style={({ pressed }) => [styles.primary, pressed && styles.pressed, (sending || session.phase === 'switching') && styles.disabled]}>
              <Text style={styles.primaryText}>{session.phase === 'switching' ? SWITCHING_COPY : TAKEOVER_BUTTON}</Text>
            </Pressable>
          ) : (
            <View style={styles.panel}>
              <View style={styles.tabs}>
                {(
                  [
                    ['preset', TAB_PRESET],
                    ['edit', TAB_EDIT],
                    ['custom', TAB_CUSTOM],
                  ] as const
                ).map(([id, label]) => (
                  <Pressable
                    accessibilityRole="tab"
                    accessibilityState={{ selected: tab === id }}
                    key={id}
                    onPress={() => setTab(id)}
                    style={[styles.tab, tab === id && styles.tabOn]}>
                    <Text numberOfLines={1} style={[styles.tabText, tab === id && styles.tabTextOn]}>
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={styles.hint}>{tab === 'preset' ? HINT_PRESET : tab === 'edit' ? HINT_EDIT : HINT_CUSTOM}</Text>
              {tab === 'preset' ? (
                <PhraseStrip
                  phrases={phrases}
                  statusFor={statusFor}
                  onSelect={(index) => {
                    const phrase = phrases[index]?.trim() ?? '';
                    if (!phrase || shouldBlockPhraseResend(statusFor(phrase))) return;
                    void send({ type: 'say', text: phrase, textSource: 'preset' });
                  }}
                />
              ) : null}
              {tab === 'edit' ? (
                <View style={styles.tabBody}>
                  <PhraseStrip
                    phrases={phrases}
                    selectedIndex={editIndex}
                    statusFor={statusFor}
                    onSelect={(index) => {
                      setEditIndex(index);
                      setEditDraft(phrases[index] ?? '');
                    }}
                  />
                  <KoreanTextInput
                    accessibilityLabel="이번 응대 문구"
                    onChangeText={setEditDraft}
                    placeholder="문구를 고친 뒤 보내세요"
                    value={editDraft}
                  />
                  <Pressable
                    accessibilityRole="button"
                    disabled={sending || editDraft.trim().length === 0}
                    onPress={sendEdited}
                    style={({ pressed }) => [styles.primary, pressed && styles.pressed, (sending || editDraft.trim().length === 0) && styles.disabled]}>
                    <Text style={styles.primaryText}>{SEND_BUTTON}</Text>
                  </Pressable>
                  {phraseStatusCopy(statusFor(editDraft.trim())) ? (
                    <Text style={[styles.sendStatus, statusFor(editDraft.trim()) === 'failed' && styles.error, statusFor(editDraft.trim()) === 'done' && styles.sendDone]}>
                      {phraseStatusCopy(statusFor(editDraft.trim()))}
                    </Text>
                  ) : null}
                </View>
              ) : null}
              {tab === 'custom' ? (
                <View style={styles.tabBody}>
                  <KoreanTextInput
                    accessibilityLabel="직접 입력한 응대 문장"
                    onChangeText={setCustomDraft}
                    placeholder="전달할 말"
                    value={customDraft}
                  />
                  <Pressable
                    accessibilityRole="button"
                    disabled={sending || customDraft.trim().length === 0}
                    onPress={sendCustom}
                    style={({ pressed }) => [styles.primary, pressed && styles.pressed, (sending || customDraft.trim().length === 0) && styles.disabled]}>
                    <Text style={styles.primaryText}>{SEND_BUTTON}</Text>
                  </Pressable>
                  {phraseStatusCopy(statusFor(customDraft.trim())) ? (
                    <Text style={[styles.sendStatus, statusFor(customDraft.trim()) === 'failed' && styles.error, statusFor(customDraft.trim()) === 'done' && styles.sendDone]}>
                      {phraseStatusCopy(statusFor(customDraft.trim()))}
                    </Text>
                  ) : null}
                </View>
              ) : null}
              <View style={styles.endWrap}>
                <Pressable
                  accessibilityRole="button"
                  disabled={sending || ending}
                  onPress={() => void send({ type: 'end' })}
                  style={({ pressed }) => [styles.endButton, pressed && styles.pressed, (sending || ending) && styles.disabled]}>
                  <Text style={styles.endText}>{ending ? ENDING_COPY : END_BUTTON}</Text>
                </Pressable>
                {endFailed ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={sending || ending}
                    onPress={() => void send({ type: 'end' })}
                    style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
                    <Text style={styles.primaryText}>다시 시도</Text>
                  </Pressable>
                ) : null}
              </View>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  phase: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '800' },
  thread: { gap: 8 },
  bubble: { maxWidth: '86%', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 8, gap: 2 },
  bubbleVisitor: { alignSelf: 'flex-start', backgroundColor: palette.soft },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: palette.keySoft },
  speaker: { color: palette.muted, fontFamily, fontSize: 11, fontWeight: '700' },
  bubbleText: { color: palette.ink, fontFamily, fontSize: 14, fontWeight: '500', lineHeight: 20 },
  notice: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  error: { color: palette.danger },
  ended: { gap: 10 },
  panel: {
    gap: 10,
    backgroundColor: palette.surface,
    borderRadius: 22,
    padding: 12,
    borderWidth: 1,
    borderColor: palette.line,
  },
  sendStatus: { color: palette.key, fontFamily, fontSize: 12, fontWeight: '700' },
  sendDone: { color: palette.success },
  tabs: { flexDirection: 'row', backgroundColor: palette.soft, borderRadius: 14, padding: 4, gap: 4 },
  tab: { flex: 1, minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  tabOn: { backgroundColor: palette.key },
  tabText: { color: palette.muted, fontFamily, fontSize: 11, fontWeight: '700', textAlign: 'center' },
  tabTextOn: { color: palette.surface },
  hint: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500', lineHeight: 18 },
  tabBody: { gap: 10 },
  endWrap: { gap: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: palette.line },
  endButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: palette.keySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  endText: { color: palette.key, fontFamily, fontSize: 14, fontWeight: '700' },
  primary: { minHeight: 48, borderRadius: 14, backgroundColor: palette.key, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: palette.surface, fontFamily, fontSize: 14, fontWeight: '700' },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.45 },
});
