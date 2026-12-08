import { usePathname } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fontFamily, palette } from '@/constants/design';
import { isLocalPreviewHost } from '@/lib/liveAssistDemo';
import { useAppState } from '@/state/AppState';

export function AuthGate({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { authEmail, authReady, isTeam, notifyDemoActive, signInForTeam } = useAppState();
  const [loginError, setLoginError] = useState<string | null>(null);
  const denied = authReady && Boolean(authEmail) && !isTeam;

  if (notifyDemoActive || path === '/notify-demo' || (path === '/monitor' && isLocalPreviewHost())) return children;
  if (authReady && isTeam) return children;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.content}>
        <Image
          accessibilityLabel="NUGO 로고"
          resizeMode="contain"
          source={require('../../assets/images/nugo-symbol.png')}
          style={styles.logo}
        />
        <View style={styles.copy}>
          <Text style={styles.title}>
            {denied ? '사용할 수 없는 계정이에요' : authReady ? '로그인이 필요해요' : '계정을 확인하고 있어요'}
          </Text>
          <Text style={styles.description}>
            {denied
              ? `${authEmail}은 사용할 수 없는 계정이에요.`
              : '허용된 팀 Google 계정으로 로그인하면 누고를 사용할 수 있어요.'}
          </Text>
          {loginError ? <Text style={styles.error}>{loginError}</Text> : null}
        </View>
        {authReady ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setLoginError(null);
              void signInForTeam().catch(() => setLoginError('로그인하지 못했어요. 다시 시도해 주세요.'));
            }}
            style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
            <Text style={styles.buttonText}>{denied ? '다른 Google 계정으로 로그인' : 'Google로 로그인'}</Text>
          </Pressable>
        ) : null}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background },
  content: {
    flex: 1,
    paddingHorizontal: 26,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
  },
  logo: { width: 96, height: 96 },
  copy: { alignItems: 'center', gap: 8 },
  title: { color: palette.ink, fontFamily, fontSize: 24, fontWeight: '800', textAlign: 'center' },
  description: { color: palette.muted, fontFamily, fontSize: 14, fontWeight: '500', lineHeight: 21, textAlign: 'center' },
  error: { color: palette.danger, fontFamily, fontSize: 12, fontWeight: '600', textAlign: 'center' },
  button: {
    width: '100%',
    minHeight: 50,
    borderRadius: 16,
    backgroundColor: palette.key,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: palette.surface, fontFamily, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.72 },
});
