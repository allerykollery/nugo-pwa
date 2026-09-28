import { useState } from 'react';
import { Alert, Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import {
  ActionButton,
  Card,
  Eyebrow,
  Screen,
  SegmentedHomeToggle,
  SettingRow,
  Title,
} from '@/components/ui';
import { palette } from '@/constants/design';
import { requestPushToken } from '@/services/notifications';
import { useAppState } from '@/state/AppState';

export default function SettingsScreen() {
  const { user, setIsHome, setName, setPushToken } = useAppState();
  const [name, updateName] = useState(user.name);
  const [requesting, setRequesting] = useState(false);

  const requestNotifications = async () => {
    setRequesting(true);
    try {
      const token = await requestPushToken();
      setPushToken(token);
      Alert.alert('알림 설정 완료', '이 기기에서 방문 알림을 받을 수 있어요.');
    } catch (error) {
      Alert.alert('알림 설정 확인', error instanceof Error ? error.message : '알림 설정에 실패했습니다.');
    } finally {
      setRequesting(false);
    }
  };

  return (
    <Screen>
      <Eyebrow>MY NUGO</Eyebrow>
      <Title>설정</Title>

      <Card>
        <Text style={styles.label}>사용자 이름</Text>
        <View style={styles.nameRow}>
          <TextInput
            accessibilityLabel="사용자 이름"
            onBlur={() => setName(name.trim() || user.name)}
            onChangeText={updateName}
            style={styles.input}
            value={name}
          />
          <Text style={styles.save}>입력 후 자동 저장</Text>
        </View>
      </Card>

      <Card style={styles.cardGap}>
        <Text style={styles.label}>현재 상태</Text>
        <SegmentedHomeToggle isHome={user.isHome} onChange={setIsHome} />
      </Card>

      <Card style={styles.notifications}>
        <SettingRow
          icon="notifications"
          title="방문 알림"
          subtitle={user.pushToken ? 'FCM Web Push가 연결되어 있어요.' : '등기처럼 직접 대응이 필요할 때 알려드려요.'}
          trailing={<View style={[styles.statusDot, user.pushToken && styles.statusDotReady]} />}
        />
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            iPhone은 Safari에서 홈 화면에 추가한 뒤 앱을 열어 알림을 허용해야 합니다.
          </Text>
        </View>
        <ActionButton
          disabled={requesting || Platform.OS !== 'web'}
          icon="notifications-outline"
          label={requesting ? '설정 확인 중...' : user.pushToken ? '알림 다시 연결' : '알림 허용'}
          onPress={requestNotifications}
        />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { color: palette.ink, fontSize: 14, fontWeight: '800', marginBottom: 12 },
  nameRow: { gap: 8 },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: palette.line,
    borderRadius: 13,
    paddingHorizontal: 14,
    color: palette.ink,
    backgroundColor: palette.background,
    fontSize: 16,
    fontWeight: '700',
  },
  save: { color: palette.muted, fontSize: 11 },
  cardGap: { gap: 2 },
  notifications: { gap: 13 },
  statusDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: '#C8CECA' },
  statusDotReady: { backgroundColor: palette.green },
  notice: { backgroundColor: palette.warm, borderRadius: 12, padding: 12 },
  noticeText: { color: '#725A43', fontSize: 12, lineHeight: 18 },
});
