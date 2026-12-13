import { useEffect, useState, type PropsWithChildren } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LineIcon, type IconName } from '@/components/LineIcon';
import { fontFamily, palette } from '@/constants/design';
import {
  formatClock,
  formatVisitTime,
  historyBadge,
  visitTitles,
  type BadgeTone,
} from '@/lib/visits';
import type { Visit } from '@/types/domain';

const visitIcons: Record<Visit['type'], IconName> = {
  registered_mail: 'registeredMail',
  delivery: 'delivery',
  delivery_food: 'food',
  guest: 'guest',
  inspection: 'inspection',
  installation: 'repair',
  repair: 'repair',
  unconfirmed: 'question',
  unknown: 'alert',
};

function VisitTypeIcon({ type }: { type: Visit['type'] }) {
  return (
    <View style={styles.lineIcon}>
      <LineIcon color={palette.key} name={visitIcons[type]} size={24} />
    </View>
  );
}

export function Screen({ children }: PropsWithChildren) {
  return (
    <SafeAreaView edges={['top']} style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        style={styles.scrollView}>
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

export function SlidingChoiceToggle<Value extends string | boolean>({
  disabled,
  onChange,
  options,
  value,
}: {
  disabled?: boolean;
  onChange: (value: Value) => void;
  options: { icon?: IconName; label: string; value: Value }[];
  value: Value;
}) {
  const selectedIndex = Math.max(0, options.findIndex((option) => option.value === value));
  const [trackWidth, setTrackWidth] = useState(0);
  const [slide] = useState(() => new Animated.Value(selectedIndex));
  const innerWidth = Math.max(0, trackWidth - 8);
  const itemWidth = options.length > 0 && innerWidth > 0 ? innerWidth / options.length : 0;

  useEffect(() => {
    const animation = Animated.spring(slide, {
      toValue: selectedIndex,
      damping: 16,
      stiffness: 240,
      mass: 0.7,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [selectedIndex, slide]);

  const onLayout = (event: LayoutChangeEvent) => {
    setTrackWidth(event.nativeEvent.layout.width);
  };

  return (
    <View onLayout={onLayout} style={[styles.toggle, disabled && styles.toggleDisabled]}>
      {itemWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.toggleThumb,
            {
              width: itemWidth,
              transform: [
                {
                  translateX: slide.interpolate({
                    inputRange: options.map((_, index) => index),
                    outputRange: options.map((_, index) => index * itemWidth),
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected, disabled: !!disabled }}
            disabled={disabled}
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            style={({ pressed }) => [styles.toggleItem, pressed && !disabled && styles.toggleItemPressed]}>
            {option.icon ? (
              <LineIcon color={selected ? palette.surface : palette.muted} name={option.icon} size={22} />
            ) : null}
            <Text style={[styles.toggleLabel, selected && styles.toggleLabelOn]}>{option.label}</Text>
          </Pressable>
        );
      })}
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
  return (
    <SlidingChoiceToggle
      onChange={onChange}
      options={[
        { label: '집에 있음', value: true, icon: 'home' },
        { label: '외출 중', value: false, icon: 'away' },
      ]}
      value={isHome}
    />
  );
}

export function RecentVisit({ visit, onPress }: { visit: Visit; onPress: () => void }) {
  const badge = historyBadge(visit);

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.recentRow, pressed && styles.pressed]}>
      <VisitTypeIcon type={visit.type} />
      <View style={styles.recentBody}>
        <Text style={styles.itemTitle}>{visitTitles[visit.type]}</Text>
        <Text style={styles.meta}>{formatVisitTime(visit.createdAt, true)}</Text>
        <StatusBadge label={badge.label} tone={badge.tone} />
      </View>
    </Pressable>
  );
}

export function HistoryDelivery({ startedAt, onPress }: { startedAt: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.historyCard, pressed && styles.pressed]}>
      <View style={styles.lineIcon}>
        <LineIcon color={palette.key} name="delivery" size={24} />
      </View>
      <View style={styles.recentBody}>
        <Text style={styles.itemTitle}>택배</Text>
        <Text style={styles.meta}>{formatClock(startedAt)}</Text>
      </View>
    </Pressable>
  );
}

export function HistoryVisit({ visit, onPress }: { visit: Visit; onPress: () => void }) {
  const badge = historyBadge(visit);

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.historyCard, pressed && styles.pressed]}>
      <VisitTypeIcon type={visit.type} />
      <View style={styles.recentBody}>
        <Text style={styles.itemTitle}>{visitTitles[visit.type]}</Text>
        <Text style={styles.meta}>{formatClock(visit.createdAt)}</Text>
        <StatusBadge label={badge.label} tone={badge.tone} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, minHeight: 0, backgroundColor: palette.background },
  scrollView: { flex: 1, minHeight: 0 },
  scroll: { flexGrow: 1, alignItems: 'center', paddingBottom: 28 },
  content: { width: '100%', maxWidth: 480, paddingHorizontal: 22, paddingTop: 18, gap: 22 },
  card: {
    backgroundColor: palette.surface,
    borderRadius: 24,
    padding: 16,
    boxShadow: '0 8px 18px rgba(28, 35, 51, 0.05)',
  },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  badgeWarning: { backgroundColor: palette.warningSoft },
  badgeSuccess: { backgroundColor: palette.successSoft },
  badgeDanger: { backgroundColor: palette.dangerSoft },
  badgeText: { fontFamily, fontSize: 12, fontWeight: '600' },
  badgeTextWarning: { color: palette.warning },
  badgeTextSuccess: { color: palette.success },
  badgeTextDanger: { color: palette.danger },
  toggle: { position: 'relative', flexDirection: 'row', backgroundColor: palette.soft, borderRadius: 18, padding: 4 },
  toggleDisabled: { opacity: 0.55 },
  toggleThumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: 15,
    backgroundColor: palette.key,
  },
  toggleItem: {
    flex: 1,
    zIndex: 1,
    minHeight: 52,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  toggleItemPressed: { transform: [{ scale: 0.94 }] },
  lineIcon: { width: 30, alignItems: 'center', justifyContent: 'center' },
  toggleLabel: { color: palette.muted, fontFamily, fontSize: 15, fontWeight: '600' },
  toggleLabelOn: { color: palette.surface, fontWeight: '800' },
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
    boxShadow: '0 8px 16px rgba(28, 35, 51, 0.04)',
  },
  recentBody: { flex: 1, gap: 4 },
  itemTitle: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '700' },
  meta: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500' },
  pressed: { opacity: 0.72 },
});
