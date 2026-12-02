import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KoreanTextInput } from '@/components/KoreanTextInput';
import { fontFamily, palette } from '@/constants/design';
import { sendLiveCommand, type LiveCommandView, type LiveSession } from '@/services/liveSession';
import { readQuickPhrases, writeQuickPhrases } from '@/services/quickPhrases';

const phaseLabel = {
  ai: '누고 응대 중',
  switching: '전환 확인 중',
  direct: '직접 응대 중',
  ending: '종료 확인 중',
} as const;

function commandNotice(command: LiveCommandView | undefined) {
  if (!command || command.status === 'done') return null;
  const name = command.type === 'takeover' ? '직접 응대 전환' : command.type === 'end' ? '응대 종료' : '문장 송출';
  if (command.status === 'failed') return `${name}에 실패했어요. 스피커 재생은 확인되지 않았어요.`;
  return `${name} 대기 중이에요.`;
}

export function LiveAssist({ session }: { session: LiveSession }) {
  const [draft, setDraft] = useState('');
  const [phrasesOpen, setPhrasesOpen] = useState(false);
  const [editingPhrases, setEditingPhrases] = useState(false);
  const [phrases, setPhrases] = useState(readQuickPhrases);
  const [sendError, setSendError] = useState<string | null>(null);
  const [phraseNote, setPhraseNote] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const latest = [...session.commands].reverse().find((item) => item.status !== 'done') ?? [...session.commands].reverse()[0];
  const notice = sendError ?? phraseNote ?? commandNotice(latest);

  const send = async (command: { type: 'takeover' } | { type: 'end' } | { type: 'say'; text: string; textSource: 'preset' | 'custom' }) => {
    setSending(true);
    setSendError(null);
    try {
      await sendLiveCommand(session.id, command);
      if (command.type === 'say') setDraft('');
    } catch (error) {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
      console.error('[live:command]', code, error);
      setSendError('명령을 만들지 못했어요. 스피커 재생은 확인되지 않았어요.');
    } finally {
      setSending(false);
    }
  };

  return (
    <View style={styles.wrap}>
      <Text style={styles.phase}>{phaseLabel[session.phase]}</Text>
      <View style={styles.thread}>
        {session.messages.map((message) => {
          const mine = message.role !== 'visitor';
          return (
            <View key={message.id} style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleVisitor]}>
              <Text style={styles.speaker}>{message.role === 'visitor' ? '방문자' : message.role === 'user' ? '내 응대' : '누고'}</Text>
              <Text style={styles.bubbleText}>{message.text}</Text>
            </View>
          );
        })}
      </View>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {!session.inputEnabled ? (
        <Pressable
          accessibilityRole="button"
          disabled={sending || session.phase === 'switching' || session.phase === 'ending'}
          onPress={() => void send({ type: 'takeover' })}
          style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
          <Text style={styles.primaryText}>직접 대응하기</Text>
        </Pressable>
      ) : (
        <View style={styles.composer}>
          <Pressable accessibilityRole="button" onPress={() => setPhrasesOpen((open) => !open)} style={styles.secondary}>
            <Text style={styles.secondaryText}>빠른 문구</Text>
          </Pressable>
          <KoreanTextInput accessibilityLabel="직접 응대 문장" onChangeText={setDraft} placeholder="전달할 말" value={draft} />
          <Pressable
            accessibilityRole="button"
            disabled={sending || draft.trim().length === 0}
            onPress={() => void send({ type: 'say', text: draft.trim(), textSource: 'custom' })}
            style={({ pressed }) => [styles.primary, pressed && styles.pressed]}>
            <Text style={styles.primaryText}>전송</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={sending}
            onPress={() => void send({ type: 'end' })}
            style={styles.secondary}>
            <Text style={styles.secondaryText}>직접 응대 종료하기</Text>
          </Pressable>
          {phrasesOpen ? (
            <View style={styles.sheet}>
              <View style={styles.modeRow}>
                <Pressable accessibilityRole="button" onPress={() => setEditingPhrases(false)} style={[styles.mode, !editingPhrases && styles.modeOn]}>
                  <Text style={[styles.modeText, !editingPhrases && styles.modeTextOn]}>보내기</Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => setEditingPhrases(true)} style={[styles.mode, editingPhrases && styles.modeOn]}>
                  <Text style={[styles.modeText, editingPhrases && styles.modeTextOn]}>문구 수정</Text>
                </Pressable>
              </View>
              {phrases.map((phrase, index) =>
                editingPhrases ? (
                  <KoreanTextInput
                    accessibilityLabel={`빠른 문구 ${index + 1}`}
                    key={`edit-${index}`}
                    onChangeText={(value) => {
                      setPhrases((current) => current.map((item, itemIndex) => (itemIndex === index ? value : item)));
                    }}
                    value={phrase}
                  />
                ) : (
                  <Pressable accessibilityRole="button" disabled={sending || phrase.trim().length === 0} key={`send-${index}`} onPress={() => void send({ type: 'say', text: phrase.trim(), textSource: 'preset' })} style={styles.phrase}>
                    <Text style={styles.phraseText}>{phrase}</Text>
                  </Pressable>
                ),
              )}
              {editingPhrases ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    writeQuickPhrases(phrases);
                    setPhraseNote('문구를 이 기기에 저장했어요. 스피커로는 보내지 않았어요.');
                  }}
                  style={styles.primary}>
                  <Text style={styles.primaryText}>문구 저장</Text>
                </Pressable>
              ) : null}
            </View>
          ) : null}
        </View>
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
  primary: { minHeight: 48, borderRadius: 14, backgroundColor: palette.key, alignItems: 'center', justifyContent: 'center' },
  primaryText: { color: palette.surface, fontFamily, fontSize: 14, fontWeight: '700' },
  secondary: { minHeight: 42, borderRadius: 14, backgroundColor: palette.keySoft, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: palette.key, fontFamily, fontSize: 13, fontWeight: '700' },
  composer: { gap: 8 },
  sheet: { gap: 8, backgroundColor: palette.surface, borderRadius: 18, padding: 12 },
  modeRow: { flexDirection: 'row', backgroundColor: palette.soft, borderRadius: 14, padding: 4, gap: 4 },
  mode: { flex: 1, minHeight: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  modeOn: { backgroundColor: palette.key },
  modeText: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '700' },
  modeTextOn: { color: palette.surface },
  phrase: { minHeight: 42, borderRadius: 12, backgroundColor: palette.soft, justifyContent: 'center', paddingHorizontal: 12 },
  phraseText: { color: palette.ink, fontFamily, fontSize: 14, fontWeight: '600' },
  pressed: { opacity: 0.72 },
});
