import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DoorStream } from '@/components/DoorStream';
import { LineIcon } from '@/components/LineIcon';
import { LiveAssist } from '@/components/LiveAssist';
import { fontFamily, palette } from '@/constants/design';
import { subscribeLiveSession, type LiveSession } from '@/services/liveSession';

export default function MonitorScreen() {
  const [session, setSession] = useState<LiveSession | null>(null);

  useEffect(() => subscribeLiveSession(setSession), []);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable accessibilityLabel="뒤로 가기" accessibilityRole="button" onPress={() => router.back()} style={styles.back}>
          <LineIcon color={palette.key} name="back" size={20} />
        </Pressable>
        <Text style={styles.title}>실시간 모니터링</Text>
      </View>
      <DoorStream large />
      {session ? <LiveAssist session={session} /> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.background, paddingHorizontal: 18, paddingBottom: 18, gap: 14 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8 },
  back: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  title: { color: palette.ink, fontFamily, fontSize: 22, fontWeight: '800' },
});