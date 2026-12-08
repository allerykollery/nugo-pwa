import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { LiveAssist } from '@/components/LiveAssist';
import { Screen } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
import { deriveLiveSession, mapLiveCommand, mapLiveMessage } from '@/services/liveSession';
import { useAppState } from '@/state/AppState';
import type { Visit } from '@/types/domain';

function sampleVisit(overrides: Partial<Visit> = {}): Visit {
  const createdAt = new Date().toISOString();
  return {
    id: `visit-${Date.now()}`,
    type: 'delivery',
    visitorTranscript: '택배입니다',
    recipientName: null,
    recipientMatched: false,
    aiResponse: '문 앞에 두겠습니다.',
    summary: '택배 방문',
    requiresAction: false,
    createdAt,
    status: 'completed',
    riskLevel: 'normal',
    sessionId: 's_demo_live',
    media: { type: 'photo', uri: null, capturedAt: createdAt },
    ...overrides,
  };
}

const DEMO_MESSAGES = [
  mapLiveMessage('1', { seq: 1, speaker: 'nugo', text: '누구세요?' })!,
  mapLiveMessage('2', { seq: 2, speaker: 'visitor', text: '도시가스 안전점검 나왔습니다' })!,
  mapLiveMessage('3', { seq: 3, speaker: 'nugo', text: '아, 잠시만 기다려 주세요.' })!,
];

function liveSession(status: string, commands: Parameters<typeof deriveLiveSession>[3] = []) {
  return deriveLiveSession('s_demo_live', status, DEMO_MESSAGES, commands);
}

export default function NotifyDemoScreen() {
  const {
    armDemoSayFailure,
    demoSession,
    enableNotifyDemo,
    sendDemoCommand,
    setIsHome,
    simulateLivePointer,
    simulateLiveSession,
    simulateVisitSaved,
    simulateReconnect,
    rememberDoorbell,
  } = useAppState();
  const [note, setNote] = useState('Firebase를 쓰지 않는 알림 검증 화면입니다.');

  useEffect(() => {
    enableNotifyDemo();
  }, [enableNotifyDemo]);

  return (
    <Screen>
      <Text style={styles.title}>알림 검증</Text>
      <Text style={styles.body}>{note}</Text>

      <Action
        label="진행 중 클릭"
        onPress={() => {
          setIsHome(true);
          simulateLivePointer({
            sessionId: 's_demo_live',
            status: 'ai_handling',
            interventionRequested: false,
            doorbellPressedAt: new Date().toISOString(),
            visitType: 'guest',
          });
          setNote('초인종 알림을 누르면 실시간 모니터링으로 이동합니다.');
        }}
      />
      <Action
        label="종료 후 늦은 클릭"
        onPress={() => {
          simulateLivePointer({
            sessionId: 's_demo_late',
            status: 'ai_handling',
            interventionRequested: false,
            doorbellPressedAt: new Date().toISOString(),
            visitType: 'guest',
          });
          window.setTimeout(() => {
            simulateLivePointer({
              sessionId: null,
              status: 'ended',
              interventionRequested: false,
              doorbellPressedAt: null,
              visitType: null,
            });
            setNote('초인종 알림을 누르면 준비 중 문구 후 방문 기록이 열립니다.');
            window.setTimeout(() => {
              simulateVisitSaved(sampleVisit({ id: 'visit-late', sessionId: 's_demo_late', type: 'guest' }));
            }, 1200);
          }, 400);
        }}
      />
      <Action
        label="초인종 없는 택배"
        onPress={() => {
          simulateVisitSaved(
            sampleVisit({ id: `parcel-visit-${Date.now()}`, type: 'delivery', sessionId: undefined }),
          );
          setNote('초인종 없는 택배 팝업을 누르면 방문 기록이 열립니다.');
        }}
      />
      <Action
        label="재택 직접 응대 2차"
        onPress={() => {
          setIsHome(true);
          simulateLivePointer({
            sessionId: 's_demo_direct',
            status: 'ai_handling',
            interventionRequested: false,
            doorbellPressedAt: new Date().toISOString(),
            visitType: 'inspection',
          });
          window.setTimeout(() => {
            simulateLivePointer({
              sessionId: 's_demo_direct',
              status: 'awaiting_user',
              interventionRequested: true,
              doorbellPressedAt: new Date().toISOString(),
              visitType: 'inspection',
            });
            setNote('초인종을 누르지 않으면 점검 방문 직접 응대 알림이 한 번 더 뜹니다.');
          }, 600);
        }}
      />
      <Action
        label="재연결 중복 억제"
        onPress={() => {
          simulateLivePointer({
            sessionId: 's_demo_reconnect',
            status: 'ai_handling',
            interventionRequested: false,
            doorbellPressedAt: new Date().toISOString(),
            visitType: 'guest',
          });
          window.setTimeout(() => {
            simulateReconnect();
            simulateLivePointer({
              sessionId: 's_demo_reconnect',
              status: 'awaiting_user',
              interventionRequested: true,
              doorbellPressedAt: new Date().toISOString(),
              visitType: 'guest',
            });
            setNote('같은 세션을 다시 구독해도 초인종·직접 응대 알림은 한 번씩만 남습니다.');
          }, 500);
        }}
      />
      <Action
        label="누고 응대"
        onPress={() => {
          simulateLiveSession(liveSession('ai_handling'));
          setNote('자동 응대 상태는 누고가 응대 중이에요.');
        }}
      />
      <Action
        label="전환 중"
        onPress={() => {
          simulateLiveSession(
            liveSession('awaiting_user', [mapLiveCommand('t', { type: 'takeover', status: 'pending' })!]),
          );
          setNote('응답 버튼은 user_handling 전까지 비활성화입니다.');
        }}
      />
      <Action
        label="직접 응대"
        onPress={() => {
          simulateLiveSession(liveSession('user_handling', [mapLiveCommand('t', { type: 'takeover', status: 'done' })!]));
          setNote('빠른 문구를 누르면 바로 보내고, 응대 종료는 패널 아래에 있습니다.');
        }}
      />
      <Action
        label="응대 종료 중"
        onPress={() => {
          simulateLiveSession(
            liveSession('user_handling', [
              mapLiveCommand('t', { type: 'takeover', status: 'done' })!,
              mapLiveCommand('e', { type: 'end', status: 'pending' })!,
            ]),
          );
          setNote('응대 종료 요청이 전송 중입니다.');
        }}
      />
      <Action
        label="응대 종료됨"
        onPress={() => {
          rememberDoorbell('s_demo_live');
          simulateVisitSaved(sampleVisit({ id: 'visit-ended', sessionId: 's_demo_live', type: 'guest' }));
          simulateLiveSession(
            liveSession('ended', [
              mapLiveCommand('t', { type: 'takeover', status: 'done' })!,
              mapLiveCommand('e', { type: 'end', status: 'done' })!,
            ]),
          );
          setNote('종료 후 방문 기록 링크가 보입니다.');
        }}
      />
      <Action
        label="송출 실패 켜기"
        onPress={() => {
          armDemoSayFailure();
          simulateLiveSession(liveSession('user_handling', [mapLiveCommand('t', { type: 'takeover', status: 'done' })!]));
          setNote('다음 문구 전송은 실패로 표시됩니다.');
        }}
      />
      <Action
        label="모니터에서 보기"
        onPress={() => router.push('/monitor')}
      />
      <Action
        label="응대 종료 실패"
        onPress={() => {
          simulateLiveSession(
            liveSession('user_handling', [
              mapLiveCommand('t', { type: 'takeover', status: 'done' })!,
              mapLiveCommand('e', { type: 'end', status: 'failed' })!,
            ]),
          );
          setNote('실패 후 다시 시도할 수 있습니다.');
        }}
      />
      {demoSession ? (
        <LiveAssist
          onSendCommand={sendDemoCommand}
          session={demoSession}
          visitId={demoSession.phase === 'ended' ? 'visit-ended' : null}
        />
      ) : null}
    </Screen>
  );
}

function Action({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <Text style={styles.buttonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { color: palette.ink, fontFamily, fontSize: 28, fontWeight: '800', marginTop: 8 },
  body: { color: palette.muted, fontFamily, fontSize: 14, fontWeight: '500', lineHeight: 21 },
  button: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: palette.keySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: palette.key, fontFamily, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.72 },
});
