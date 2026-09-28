import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { MediaViewer } from '@/components/MediaViewer';
import { Card, Eyebrow, Screen } from '@/components/ui';
import { palette } from '@/constants/design';
import { formatVisitTime, visitStatusLabels, visitTypeLabels } from '@/lib/visits';
import { useAppState } from '@/state/AppState';

export default function VisitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { visits } = useAppState();
  const [mediaOpen, setMediaOpen] = useState(false);
  const visit = visits.find((item) => item.id === id);
  const openMedia = () => {
    if (Platform.OS === 'web') {
      (document.activeElement as HTMLElement | null)?.blur();
    }
    setMediaOpen(true);
  };

  if (!visit) {
    return (
      <Screen>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Ionicons name="arrow-back" size={20} color={palette.ink} />
        </Pressable>
        <Text style={styles.notFound}>방문 기록을 찾을 수 없습니다.</Text>
      </Screen>
    );
  }

  const fields = [
    ['방문 목적', visitTypeLabels[visit.type]],
    ['방문자가 말한 내용', `“${visit.visitorTranscript}”`],
    ['AI 판단 결과', `${visitTypeLabels[visit.type]} · 수취인 ${visit.recipientMatched ? '일치' : '미확인'}`],
    ['AI가 방문자에게 말한 내용', `“${visit.aiResponse}”`],
    ['최종 처리 결과', visitStatusLabels[visit.status]],
  ];

  return (
    <Screen>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Ionicons name="arrow-back" size={20} color={palette.ink} />
        </Pressable>
        <View style={styles.headerText}>
          <Eyebrow>VISIT DETAIL</Eyebrow>
          <Text style={styles.title}>{visitTypeLabels[visit.type]} 방문</Text>
          <Text style={styles.date}>{formatVisitTime(visit.createdAt, true)}</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        onPress={openMedia}
        style={({ pressed }) => [styles.photo, pressed && styles.photoPressed]}>
        <View style={styles.camera}>
          <Ionicons
            name={visit.media.type === 'video' ? 'play' : 'camera-outline'}
            size={30}
            color={palette.green}
          />
        </View>
        <Text style={styles.photoTitle}>
          방문자 {visit.media.type === 'video' ? '영상' : '사진'} 확인
        </Text>
        <Text style={styles.photoText}>눌러서 {visit.media.type === 'video' ? '재생' : '크게 보기'}</Text>
      </Pressable>

      <Card style={styles.details}>
        {fields.map(([label, value], index) => (
          <View key={label} style={[styles.field, index < fields.length - 1 && styles.fieldBorder]}>
            <Text style={styles.fieldLabel}>{label}</Text>
            <Text style={styles.fieldValue}>{value}</Text>
          </View>
        ))}
      </Card>
      <MediaViewer onClose={() => setMediaOpen(false)} visit={mediaOpen ? visit : null} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  back: { width: 42, height: 42, borderRadius: 14, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' },
  headerText: { flex: 1, gap: 3 },
  title: { color: palette.ink, fontSize: 25, fontWeight: '800', letterSpacing: -0.5 },
  date: { color: palette.muted, fontSize: 12 },
  photo: { height: 218, backgroundColor: palette.blueSoft, borderRadius: 22, alignItems: 'center', justifyContent: 'center', gap: 7, borderWidth: 1, borderColor: '#D9DFEE' },
  photoPressed: { opacity: 0.72 },
  camera: { width: 60, height: 60, borderRadius: 20, backgroundColor: palette.greenSoft, alignItems: 'center', justifyContent: 'center' },
  photoTitle: { color: palette.ink, fontWeight: '800', fontSize: 14 },
  photoText: { color: palette.muted, fontSize: 11 },
  details: { paddingVertical: 4 },
  field: { paddingVertical: 17, gap: 7 },
  fieldBorder: { borderBottomWidth: 1, borderBottomColor: palette.line },
  fieldLabel: { color: palette.green, fontSize: 11, fontWeight: '800' },
  fieldValue: { color: palette.ink, fontSize: 14, lineHeight: 22, fontWeight: '600' },
  notFound: { color: palette.ink, textAlign: 'center', fontSize: 17, fontWeight: '700', marginTop: 60 },
});
