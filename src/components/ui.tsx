import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import type { PropsWithChildren, ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { palette } from '@/constants/design';
import { formatVisitTime, visitStatusLabels, visitTypeLabels } from '@/lib/visits';
import type { Visit } from '@/types/domain';

export function Screen({ children }: PropsWithChildren) {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Eyebrow({ children }: PropsWithChildren) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export function Title({ children, detail }: PropsWithChildren<{ detail?: string }>) {
  return (
    <View style={styles.titleRow}>
      <Text style={styles.title}>{children}</Text>
      {detail ? <Text style={styles.titleDetail}>{detail}</Text> : null}
    </View>
  );
}

export function Card({
  children,
  style,
}: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ActionButton({
  label,
  onPress,
  disabled,
  icon = 'arrow-forward',
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed, disabled && styles.disabled]}>
      <Text style={styles.buttonText}>{label}</Text>
      <Ionicons name={icon} size={18} color={palette.surface} />
    </Pressable>
  );
}

export function SegmentedHomeToggle({
  isHome,
  onChange,
}: {
  isHome: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <View style={styles.segment}>
      {[
        { label: '집에 있음', value: true, icon: 'home' as const },
        { label: '외출 중', value: false, icon: 'walk' as const },
      ].map((item) => (
        <Pressable
          accessibilityRole="button"
          key={item.label}
          onPress={() => onChange(item.value)}
          style={[styles.segmentItem, isHome === item.value && styles.segmentItemActive]}>
          <Ionicons
            name={item.icon}
            size={17}
            color={isHome === item.value ? palette.surface : palette.muted}
          />
          <Text style={[styles.segmentText, isHome === item.value && styles.segmentTextActive]}>
            {item.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function VisitCard({
  visit,
  onOpenMedia,
}: {
  visit: Visit;
  onOpenMedia?: (visit: Visit) => void;
}) {
  const mediaIsVideo = visit.media.type === 'video';

  return (
    <View style={styles.visit}>
      <Link href={`/visit/${visit.id}`} asChild>
        <Pressable style={({ pressed }) => [styles.visitMain, pressed && styles.pressed]}>
          <View style={[styles.visitIcon, mediaIsVideo && styles.visitIconAlert]}>
            <Ionicons
              name={
                visit.type === 'registered_mail'
                  ? 'mail'
                  : visit.type === 'delivery'
                    ? 'cube'
                    : visit.type === 'delivery_food'
                      ? 'restaurant'
                      : visit.riskLevel === 'normal'
                        ? 'person'
                        : 'shield'
              }
              color={mediaIsVideo ? palette.red : palette.green}
              size={21}
            />
          </View>
          <View style={styles.visitBody}>
            <View style={styles.visitTop}>
              <Text style={styles.visitTitle}>{visitTypeLabels[visit.type]}</Text>
              <Text style={styles.visitTime}>{formatVisitTime(visit.createdAt, true)}</Text>
            </View>
            <Text numberOfLines={1} style={styles.visitSummary}>
              {visit.summary}
            </Text>
            <Text style={[styles.visitStatus, visit.requiresAction && styles.visitStatusUrgent]}>
              {visitStatusLabels[visit.status]}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#A7ADBD" />
        </Pressable>
      </Link>
      {onOpenMedia ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => onOpenMedia(visit)}
          style={({ pressed }) => [styles.mediaButton, pressed && styles.pressed]}>
          <Ionicons
            name={mediaIsVideo ? 'videocam-outline' : 'camera-outline'}
            size={16}
            color={mediaIsVideo ? palette.red : palette.green}
          />
          <Text style={[styles.mediaButtonText, mediaIsVideo && styles.mediaButtonTextAlert]}>
            {mediaIsVideo ? '영상 확인' : '사진 확인'}
          </Text>
          <Text style={styles.mediaMeta}>
            {mediaIsVideo ? `${visit.media.durationSeconds ?? 0}초 기록` : '방문 시점 캡처'}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function SettingRow({
  icon,
  title,
  subtitle,
  trailing,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  trailing?: ReactNode;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingIcon}>
        <Ionicons name={icon} size={19} color={palette.green} />
      </View>
      <View style={styles.settingBody}>
        <Text style={styles.settingTitle}>{title}</Text>
        {subtitle ? <Text style={styles.settingSubtitle}>{subtitle}</Text> : null}
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  scroll: { flexGrow: 1, alignItems: 'center', paddingBottom: 32 },
  content: { width: '100%', maxWidth: 760, paddingHorizontal: 20, paddingTop: 24, gap: 18 },
  eyebrow: {
    color: palette.green,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 },
  title: { color: palette.ink, fontSize: 28, lineHeight: 34, fontWeight: '800', letterSpacing: -0.7 },
  titleDetail: { color: palette.muted, fontSize: 13, fontWeight: '600' },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: palette.line,
    padding: 20,
  },
  button: {
    minHeight: 52,
    borderRadius: 15,
    paddingHorizontal: 18,
    backgroundColor: palette.green,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  buttonText: { color: palette.surface, fontSize: 15, fontWeight: '800' },
  pressed: { opacity: 0.72 },
  disabled: { opacity: 0.45 },
  segment: {
    flexDirection: 'row',
    backgroundColor: palette.greenSoft,
    padding: 4,
    borderRadius: 16,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 44,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  segmentItemActive: { backgroundColor: palette.green },
  segmentText: { color: palette.muted, fontSize: 14, fontWeight: '700' },
  segmentTextActive: { color: palette.surface },
  visit: {
    minHeight: 92,
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: palette.line,
  },
  visitMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingVertical: 12,
  },
  visitIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: palette.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  visitIconAlert: { backgroundColor: '#FBECEE' },
  visitBody: { flex: 1, gap: 4 },
  visitTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  visitTitle: { color: palette.ink, fontSize: 15, fontWeight: '800' },
  visitTime: { color: palette.muted, fontSize: 12 },
  visitSummary: { color: palette.muted, fontSize: 13 },
  visitStatus: { color: palette.green, fontSize: 12, fontWeight: '700' },
  visitStatusUrgent: { color: palette.red },
  mediaButton: {
    minHeight: 39,
    marginLeft: 55,
    marginBottom: 9,
    borderRadius: 12,
    backgroundColor: palette.background,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 7,
  },
  mediaButtonText: { color: palette.green, fontSize: 12, fontWeight: '800' },
  mediaButtonTextAlert: { color: palette.red },
  mediaMeta: { marginLeft: 'auto', color: palette.muted, fontSize: 10 },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: palette.greenSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingBody: { flex: 1, gap: 2 },
  settingTitle: { color: palette.ink, fontSize: 15, fontWeight: '700' },
  settingSubtitle: { color: palette.muted, fontSize: 12, lineHeight: 17 },
});
