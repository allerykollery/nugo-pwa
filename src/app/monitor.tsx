import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DoorStream } from '@/components/DoorStream';
import { LineIcon } from '@/components/LineIcon';
import { LiveAssist } from '@/components/LiveAssist';
import { fontFamily, palette } from '@/constants/design';
import { completeDemoCommand, isLocalPreviewHost, liveAssistDemoSession, pendingDemoSession } from '@/lib/liveAssistDemo';
import type { VideoAspect } from '@/lib/videoAspect';
import { sendLiveCommand, subscribeLiveSession, type LiveCommandRequest, type LiveSession } from '@/services/liveSession';
import { useAppState } from '@/state/AppState';

export default function MonitorScreen() {
  const {
    authReady,
    authEmail,
    isTeam,
    notifyDemoActive,
    demoSession,
    sendDemoCommand,
    visits,
    signInForTeam,
  } = useAppState();
  const localPreview = isLocalPreviewHost();
  const [session, setSession] = useState<LiveSession | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [previewAspect, setPreviewAspect] = useState<VideoAspect>('16:9');
  const [previewSession, setPreviewSession] = useState<LiveSession | null>(() =>
    localPreview ? liveAssistDemoSession('ai_handling') : null,
  );

  useEffect(() => {
    if (!authReady || !isTeam || notifyDemoActive || localPreview) return;
    return subscribeLiveSession(setSession, (error) => {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
      console.error('[live:read]', code, error);
      setLiveError('실시간 응대를 불러오지 못했어요.');
    });
  }, [authReady, isTeam, localPreview, notifyDemoActive]);

  const sendPreviewCommand = useCallback(async (command: LiveCommandRequest) => {
    const commandId = `preview-${Date.now()}`;
    setPreviewSession((current) => (current ? pendingDemoSession(current, command, commandId) : current));
    if (typeof window === 'undefined') return commandId;
    await new Promise<void>((resolve) => {
      window.setTimeout(() => {
        setPreviewSession((current) =>
          current ? completeDemoCommand(current, command, commandId, false) : current,
        );
        resolve();
      }, command.type === 'say' ? 700 : 800);
    });
    return commandId;
  }, []);

  const liveSession = localPreview ? previewSession : notifyDemoActive ? demoSession : session;
  const visitId = liveSession ? visits.find((item) => item.sessionId === liveSession.id)?.id ?? null : null;

  const sendCommand = async (command: LiveCommandRequest) => {
    if (localPreview) return sendPreviewCommand(command);
    if (notifyDemoActive) return sendDemoCommand(command);
    if (!liveSession) return;
    return sendLiveCommand(liveSession.id, command);
  };

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.body}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="뒤로 가기"
          accessibilityRole="button"
          onPress={() => router.back()}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}>
          <LineIcon color={palette.key} name="back" size={20} />
        </Pressable>
        <Text style={styles.title}>실시간 모니터링</Text>
        <View style={styles.back} />
      </View>

      <View style={styles.video}>
        <DoorStream
          allowAudio={!notifyDemoActive && !localPreview}
          large
          onPreviewAspectChange={localPreview ? setPreviewAspect : undefined}
          previewAspect={previewAspect}
          showFullscreen
          testPattern={localPreview || notifyDemoActive}
        />
      </View>

      {authReady && !isTeam && !notifyDemoActive && !localPreview ? (
        <View style={styles.login}>
          <Text style={styles.note}>
            {authEmail ? '이 계정은 실시간 응대를 볼 수 없어요.' : '실시간 응대는 팀 계정으로 로그인한 뒤에 볼 수 있어요.'}
          </Text>
          {loginError ? <Text style={styles.error}>{loginError}</Text> : null}
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              void signInForTeam()
                .then(() => setLoginError(null))
                .catch(() => setLoginError('로그인하지 못했어요.'))
            }
            style={styles.loginButton}>
            <Text style={styles.loginText}>{authEmail ? '다른 계정으로 로그인' : 'Google로 로그인'}</Text>
          </Pressable>
        </View>
      ) : null}

      {isTeam && liveError ? <Text style={styles.error}>{liveError}</Text> : null}

      {liveSession ? (
        <View style={styles.assist}>
          <LiveAssist onSend={sendCommand} preview={localPreview || notifyDemoActive} session={liveSession} visitId={visitId} />
        </View>
      ) : (
        <Text style={styles.empty}>지금은 진행 중인 응대가 없어요.</Text>
      )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, minHeight: 0, backgroundColor: palette.background },
  body: { flex: 1, minHeight: 0, overflow: 'hidden', paddingHorizontal: 18, paddingBottom: 12 },
  header: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 },
  assist: { flex: 1, minHeight: 0, overflow: 'hidden' },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { color: palette.ink, fontFamily, fontSize: 18, fontWeight: '800' },
  video: { paddingTop: 4, paddingBottom: 6, flexShrink: 0 },
  login: { gap: 8, paddingVertical: 8 },
  note: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500' },
  error: { color: palette.danger, fontFamily, fontSize: 12, fontWeight: '600' },
  loginButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: palette.keySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginText: { color: palette.key, fontFamily, fontSize: 14, fontWeight: '700' },
  empty: { color: palette.muted, fontFamily, fontSize: 14, fontWeight: '500', paddingVertical: 24 },
  pressed: { opacity: 0.7 },
});
