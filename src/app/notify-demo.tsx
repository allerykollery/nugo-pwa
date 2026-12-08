import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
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

export default function NotifyDemoScreen() {
  const {
    enableNotifyDemo,
    setIsHome,
    simulateLivePointer,
    simulateVisitSaved,
    simulateReconnect,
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
          });
          window.setTimeout(() => {
            simulateLivePointer({
              sessionId: null,
              status: 'ended',
              interventionRequested: false,
              doorbellPressedAt: null,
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
          });
          window.setTimeout(() => {
            simulateLivePointer({
              sessionId: 's_demo_direct',
              status: 'awaiting_user',
              interventionRequested: true,
              doorbellPressedAt: new Date().toISOString(),
            });
            setNote('초인종을 누르지 않으면 직접 응대 알림이 한 번 더 뜹니다.');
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
          });
          window.setTimeout(() => {
            simulateReconnect();
            simulateLivePointer({
              sessionId: 's_demo_reconnect',
              status: 'awaiting_user',
              interventionRequested: true,
              doorbellPressedAt: new Date().toISOString(),
            });
            setNote('같은 세션을 다시 구독해도 초인종·직접 응대 알림은 한 번씩만 남습니다.');
          }, 500);
        }}
      />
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
