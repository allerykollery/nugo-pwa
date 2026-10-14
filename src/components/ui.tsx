import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import type { PropsWithChildren } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fontFamily, palette } from '@/constants/design';
import {
  formatClock,
  formatVisitTime,
  historyBadge,
  homeBadge,
  mediaLabel,
  visitEmoji,
  visitTitles,
  type BadgeTone,
} from '@/lib/visits';
import type { Visit } from '@/types/domain';

export function Screen({ children }: PropsWithChildren) {
  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: PropsWithChildren<{ style?: StyleProp<ViewStyle> }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function StatusBadge({ label, tone }: { label: string; tone: BadgeTone }) {
  return (
    <View
      style={[
        styles.badge,
        tone === 'warning' && styles.badgeWarning,
        tone === 'success' && styles.badgeSuccess,
        tone === 'danger' && styles.badgeDanger,
      ]}>
      <Text
        style={[
          styles.badgeText,
          tone === 'warning' && styles.badgeTextWarning,
          tone === 'success' && styles.badgeTextSuccess,
          tone === 'danger' && styles.badgeTextDanger,
        ]}>
        {label}
      </Text>
    </View>
  );
}

export function PresenceToggle({
  isHome,
  onChange,
}: {
  isHome: boolean;
  onChange: (value: boolean) => void;
}) {
  const options = [
    { label: '집에 있음', value: true, emoji: '🏠' },
    { label: '외출 중', value: false, emoji: '🚶' },
  ];

  return (
    <View style={styles.toggle}>
      {options.map((option) => {
        const selected = isHome === option.value;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={option.label}
            onPress={() => onChange(option.value)}
            style={[styles.toggleItem, selected && styles.toggleItemOn]}>
            <Text style={styles.toggleEmoji}>{option.emoji}</Text>
            <Text style={[styles.toggleLabel, selected && styles.toggleLabelOn]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function RecentVisit({ visit }: { visit: Visit }) {
  const badge = homeBadge(visit);
  return (
    <Link href={`/visit/${visit.id}`} asChild>
      <Pressable style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}>
        <Text style={styles.mark}>{visitEmoji[visit.type]}</Text>
        <View style={styles.recentBody}>
          <Text style={styles.itemTitle}>{visitTitles[visit.type]}</Text>
          <Text style={styles.meta}>{formatVisitTime(visit.createdAt, true)}</Text>
          <StatusBadge label={badge.label} tone={badge.tone} />
        </View>
      </Pressable>
    </Link>
  );
}

export function HistoryVisit({ visit }: { visit: Visit }) {
  const badge = historyBadge(visit);
  const alert = visit.riskLevel !== 'normal';

  return (
    <Link href={`/visit/${visit.id}`} asChild>
      <Pressable style={({ pressed }) => [styles.historyCard, pressed && styles.pressed]}>
        <View style={[styles.markPlate, alert && styles.markPlateAlert]}>
          <Text style={styles.mark}>{visitEmoji[visit.type]}</Text>
        </View>
        <View style={styles.recentBody}>
          <Text style={styles.itemTitle}>{visitTitles[visit.type]}</Text>
          <Text style={styles.meta}>
            {formatClock(visit.createdAt)} · {mediaLabel(visit)}
          </Text>
          <StatusBadge label={badge.label} tone={badge.tone} />
        </View>
        <Ionicons color="#C5CAD6" name="chevron-forward" size={18} />
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: palette.background },
  scroll: { flexGrow: 1, alignItems: 'center', paddingBottom: 28 },
  content: { width: '100%', maxWidth: 480, paddingHorizontal: 22, paddingTop: 18, gap: 22 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    padding: 16,
    shadowColor: '#1C2333',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 18,
  },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  badgeWarning: { backgroundColor: palette.warningSoft },
  badgeSuccess: { backgroundColor: palette.successSoft },
  badgeDanger: { backgroundColor: palette.dangerSoft },
  badgeText: { fontFamily, fontSize: 12, fontWeight: '600' },
  badgeTextWarning: { color: palette.warning },
  badgeTextSuccess: { color: palette.success },
  badgeTextDanger: { color: palette.danger },
  toggle: { flexDirection: 'row', backgroundColor: palette.soft, borderRadius: 18, padding: 4, gap: 4 },
  toggleItem: {
    flex: 1,
    minHeight: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  toggleItemOn: { backgroundColor: palette.key },
  toggleEmoji: { fontSize: 16 },
  toggleLabel: { color: palette.muted, fontFamily, fontSize: 15, fontWeight: '600' },
  toggleLabelOn: { color: palette.surface },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4 },
  historyCard: {
    minHeight: 92,
    borderRadius: 22,
    backgroundColor: palette.surface,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowColor: '#1C2333',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.04,
    shadowRadius: 16,
  },
  markPlate: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: palette.keySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  markPlateAlert: { backgroundColor: palette.dangerSoft },
  mark: { fontSize: 22 },
  recentBody: { flex: 1, gap: 4 },
  itemTitle: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '700' },
  meta: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500' },
  pressed: { opacity: 0.72 },
});
