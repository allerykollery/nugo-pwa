import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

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
import { useAppState } from '@/state/AppState';

export default function DeveloperScreen() {
  const { simulateRegisteredMail } = useAppState();
  const [testIsHome, setTestIsHome] = useState(true);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const runSimulation = async () => {
    setRunning(true);
    setResult(null);
    const visit = await simulateRegisteredMail(testIsHome);
    setResult(visit.summary);
    setRunning(false);
  };

  return (
    <Screen>
      <Eyebrow>DEVELOPER LAB</Eyebrow>
      <Title>시나리오 테스트</Title>
      <Text style={styles.description}>
        Raspberry Pi 이벤트와 동일한 도메인 인터페이스를 통해 mock 방문을 생성합니다.
      </Text>

      <Card style={styles.flow}>
        <SettingRow icon="hardware-chip" title="현관 장치" subtitle="Mock gateway · 연결됨" />
        <View style={styles.connector} />
        <SettingRow icon="sparkles" title="AI 판단" subtitle="registered_mail로 분류" />
        <View style={styles.connector} />
        <SettingRow icon="phone-portrait" title="NUGO 앱" subtitle="방문 저장 및 알림 조건 확인" />
      </Card>

      <Card style={styles.testCard}>
        <View>
          <Text style={styles.cardTitle}>등기 방문 시뮬레이션</Text>
          <Text style={styles.cardText}>테스트할 사용자의 재실 상태를 선택하세요.</Text>
        </View>
        <SegmentedHomeToggle isHome={testIsHome} onChange={setTestIsHome} />
        <View style={styles.script}>
          <Text style={styles.scriptLabel}>예상 AI 응답</Text>
          <Text style={styles.scriptText}>
            {testIsHome
              ? '“등기의 수취인 성함을 말씀해주세요.”'
              : '“현재 수령이 어려우니 재배달 부탁드립니다.”'}
          </Text>
        </View>
        <ActionButton
          disabled={running}
          icon="play"
          label={running ? '이벤트 생성 중...' : '등기 방문 시뮬레이션'}
          onPress={runSimulation}
        />
        {result ? <Text style={styles.result}>✓ {result}</Text> : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  description: { color: palette.muted, fontSize: 14, lineHeight: 21, marginTop: -10 },
  flow: { paddingVertical: 8 },
  connector: { width: 1, height: 8, backgroundColor: palette.line, marginLeft: 18 },
  testCard: { gap: 18 },
  cardTitle: { color: palette.ink, fontSize: 18, fontWeight: '800' },
  cardText: { color: palette.muted, fontSize: 13, marginTop: 5 },
  script: { borderLeftWidth: 3, borderLeftColor: palette.lime, paddingLeft: 12, gap: 5 },
  scriptLabel: { color: palette.muted, fontSize: 11, fontWeight: '800' },
  scriptText: { color: palette.ink, fontSize: 14, lineHeight: 21, fontWeight: '600' },
  result: { color: palette.green, fontSize: 13, textAlign: 'center', fontWeight: '800' },
});
