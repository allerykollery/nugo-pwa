import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DoorStream } from '@/components/DoorStream';
import { LineIcon } from '@/components/LineIcon';
import { LiveAssist } from '@/components/LiveAssist';
import { fontFamily, palette } from '@/constants/design';
import { isLocalPreviewHost, liveAssistDemoSession } from '@/lib/liveAssistDemo';
import { subscribeLiveSession, type LiveSession } from '@/services/liveSession';
import { useAppState } from '@/state/AppState';

export default function MonitorScreen() {
  const { authReady, authEmail, isTeam, notifyDemoActive, demoSession, sendDemoCommand, simulateLiveSession, visits, signInForTeam } = useAppState();
  const [session, setSession] = useState<LiveSession | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const localPreview = isLocalPreviewHost();

  useEffect(() => {
    if (!localPreview || demoSession) return;
    simulateLiveSession(liveAssistDemoSession('ai_handling'));
  }, [demoSession, localPreview, simulateLiveSession]);

  useEffect(() => {
    if (!authReady || !isTeam || notifyDemoActive || localPreview) return;
    return subscribeLiveSession(setSession, (error) => {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
      console.error('[live:read]', code, error);
      setLiveError('실시간 응대를 불러오지 못했어요.');
    });
  }, [authReady, isTeam, localPreview, notifyDemoActive]);

  const liveSession = notifyDemoActive || localPreview ? demoSession : session;
  const visitId = liveSession ? visits.find((item) => item.sessionId === liveSession.id)?.id ?? null : null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" style={styles.scrollView}>
      <View style={styles.header}>
        <Pressable accessibilityLabel="뒤로 가기" accessibilityRole="button" onPress={() => router.back()} style={styles.back}>
          <LineIcon color={palette.key} name="back" size={20} />
        </Pressable>
        <Text style={styles.title}>실시간 모니터링</Text>
      </View>
      <DoorStream allowAudio={!notifyDemoActive && !localPreview} large />
      {authReady && !isTeam && !notifyDemoActive && !localPreview ? (
        <View style={styles.login}>
          <Text style={styles.note}>{authEmail ? '이 계정은 실시간 응대를 볼 수 없어요.' : '실시간 응대는 팀 계정으로 로그인한 뒤에 볼 수 있어요.'}</Text>
          {loginError ? <Text style={styles.error}>{loginError}</Text> : null}
          <Pressable accessibilityRole="button" onPress={() => void signInForTeam().then(() => setLoginError(null)).catch(() => setLoginError('로그인하지 못했어요.'))} style={styles.loginButton}>
            <Text style={styles.loginText}>{authEmail ? '다른 계정으로 로그인' : 'Google로 로그인'}</Text>
          </Pressable>
        </View>
      ) : null}
      {isTeam && liveError ? <Text style={styles.error}>{liveError}</Text> : null}
      {liveSession ? (
        <LiveAssist
          key={liveSession.id}
          onSendCommand={notifyDemoActive || localPreview ? sendDemoCommand : undefined}
          session={liveSession}
          visitId={visitId}
        />
      ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, minHeight: 0, backgroundColor: palette.background },
  scrollView: { flex: 1, minHeight: 0 },
  scroll: { paddingHorizontal: 18, paddingBottom: 18, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { color: palette.ink, fontFamily, fontSize: 22, fontWeight: '800' },
  login: { gap: 8 },
  note: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500' },
  error: { color: palette.danger, fontFamily, fontSize: 12, fontWeight: '600' },
  loginButton: { minHeight: 48, borderRadius: 14, backgroundColor: palette.keySoft, alignItems: 'center', justifyContent: 'center' },
  loginText: { color: palette.key, fontFamily, fontSize: 14, fontWeight: '700' },
});
