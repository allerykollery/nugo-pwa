import { useEffect, useMemo, useRef, useState } from 'react';
import { Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { KoreanTextInput } from '@/components/KoreanTextInput';
import { LineIcon } from '@/components/LineIcon';
import { TimeWheel } from '@/components/TimeWheel';
import { Card, Screen } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
import { daysInMonth, parseSeoulSlot, seoulClockToHm, seoulHm, seoulHmToClock, seoulToday, seoulWeekdayIndex, seoulYmd, type SeoulClock } from '@/lib/seoulTime';
import { useAppState } from '@/state/AppState';
import {
  countSchedulesByDay,
  removeSchedule,
  saveSchedule,
  scheduleTypeLabels,
  SCHEDULE_TYPES,
  subscribeSchedules,
  type ScheduleType,
  type VisitSchedule,
} from '@/services/schedules';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const PERIODS = [0, 1];
const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);
const MINUTES = Array.from({ length: 12 }, (_, index) => index * 5);

function formatScheduleDay(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  if (!year || !month || !day) return date;
  const weekday = WEEKDAYS[seoulWeekdayIndex(year, month, day)];
  return `${month}월 ${day}일 ${weekday}요일`;
}

function ScheduleMarkers({ active, count }: { active: boolean; count: number }) {
  const dotCount = Math.min(count, 3);
  return (
    <View style={styles.markers}>
      {Array.from({ length: dotCount }, (_, index) => (
        <View key={index} style={[styles.dot, active && styles.dotOn]} />
      ))}
      {count > 3 ? <Text style={[styles.markerOverflow, active && styles.markerOverflowOn]}>+{count - 3}</Text> : null}
    </View>
  );
}

export default function ScheduleScreen() {
  const { authReady, authEmail, isTeam, signInForTeam } = useAppState();
  const today = seoulToday();
  const [year, setYear] = useState(() => Number(today.slice(0, 4)));
  const [month, setMonth] = useState(() => Number(today.slice(5, 7)));
  const [selected, setSelected] = useState(today);
  const [items, setItems] = useState<VisitSchedule[]>([]);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [editor, setEditor] = useState<VisitSchedule | 'new' | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [focusedDay, setFocusedDay] = useState<string | null>(null);
  const keyboardNavigation = useRef(false);

  const monthId = `${year}-${month}`;
  const loading = isTeam && loadedKey !== monthId;

  useEffect(() => {
    if (!authReady || !isTeam) return;
    return subscribeSchedules(
      year,
      month,
      (next) => {
        setItems(next);
        setLoadedKey(monthId);
        setError(null);
      },
      (message) => {
        setLoadedKey(monthId);
        setError(message);
      },
    );
  }, [authReady, isTeam, month, monthId, year]);

  const scheduleCounts = useMemo(() => countSchedulesByDay(items), [items]);
  const dayItems = items
    .filter((item) => seoulYmd(new Date(item.startAt)) === selected)
    .sort((a, b) => a.startAt.localeCompare(b.startAt));
  const leading = seoulWeekdayIndex(year, month, 1);
  const total = daysInMonth(year, month);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const handleKeyDown = () => {
      keyboardNavigation.current = true;
    };
    const handlePointerDown = () => {
      keyboardNavigation.current = false;
    };
    document.addEventListener('keydown', handleKeyDown, true);
    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, []);

  const shiftMonth = (delta: number) => {
    const next = new Date(Date.UTC(year, month - 1 + delta, 1));
    const nextYear = next.getUTCFullYear();
    const nextMonth = next.getUTCMonth() + 1;
    setYear(nextYear);
    setMonth(nextMonth);
    setSelected(`${nextYear}-${String(nextMonth).padStart(2, '0')}-01`);
    setSaved(false);
  };

  return (
    <Screen>
      <Text style={styles.title}>방문 일정</Text>
      <Card style={styles.card}>
        <View style={styles.monthRow}>
          <Pressable accessibilityLabel="이전 달" accessibilityRole="button" onPress={() => shiftMonth(-1)} style={styles.monthButton}>
            <LineIcon color={palette.key} name="back" size={18} />
          </Pressable>
          <Text style={styles.monthLabel}>{year}년 {month}월</Text>
          <Pressable accessibilityLabel="다음 달" accessibilityRole="button" onPress={() => shiftMonth(1)} style={styles.monthButton}>
            <Text style={styles.next}>›</Text>
          </Pressable>
        </View>
        <View style={styles.weekRow}>
          {WEEKDAYS.map((day) => (
            <Text key={day} style={styles.weekday}>{day}</Text>
          ))}
        </View>
        <View style={styles.grid}>
          {Array.from({ length: leading }).map((_, index) => (
            <View key={`blank-${index}`} style={styles.cell} />
          ))}
          {Array.from({ length: total }).map((_, index) => {
            const day = index + 1;
            const key = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const active = key === selected;
            const count = scheduleCounts.get(key) ?? 0;
            return (
              <Pressable
                accessibilityRole="button"
                key={key}
                onBlur={() => setFocusedDay((current) => current === key ? null : current)}
                onFocus={() => setFocusedDay(keyboardNavigation.current ? key : null)}
                onPress={() => { setSelected(key); setSaved(false); }}
                style={[styles.cell, focusedDay === key && styles.cellFocused]}>
                <View style={[styles.day, active && styles.dayOn]}>
                  <Text style={[styles.dayText, active && styles.dayTextOn]}>{day}</Text>
                  <ScheduleMarkers active={active} count={count} />
                </View>
              </Pressable>
            );
          })}
        </View>
      </Card>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>{formatScheduleDay(selected)}</Text>
        {!authReady ? <Text style={styles.empty}>로그인 상태를 확인하는 중이에요.</Text> : null}
        {authReady && !isTeam ? (
          <View style={styles.loginBlock}>
            <Text style={styles.empty}>{authEmail ? '이 계정은 일정을 볼 수 없어요.' : '일정은 팀 계정으로 로그인한 뒤에 볼 수 있어요.'}</Text>
            {loginError ? <Text style={styles.error}>{loginError}</Text> : null}
            <Pressable accessibilityRole="button" onPress={() => void signInForTeam().then(() => setLoginError(null)).catch(() => setLoginError('로그인하지 못했어요.'))} style={({ pressed }) => [styles.loginButton, pressed && styles.pressed]}>
              <Text style={styles.loginText}>{authEmail ? '다른 계정으로 로그인' : 'Google로 로그인'}</Text>
            </Pressable>
          </View>
        ) : null}
        {loading ? <Text style={styles.empty}>일정을 불러오는 중이에요.</Text> : null}
        {isTeam && error ? <Text style={styles.error}>{error}</Text> : null}
        {isTeam && !loading && !error && dayItems.length === 0 ? <Text style={styles.empty}>예정된 방문이 없어요.</Text> : null}
        {isTeam ? dayItems.map((item) => (
          <Pressable accessibilityRole="button" key={item.id} onPress={() => setEditor(item)} style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
            <View style={styles.itemBody}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemTime}>{seoulHm(new Date(item.startAt))}–{seoulHm(new Date(item.endAt))}</Text>
            </View>
            <Text style={styles.itemType}>{scheduleTypeLabels[item.type]}</Text>
          </Pressable>
        )) : null}
        {isTeam && saved ? <Text style={styles.saved}>저장되었습니다.</Text> : null}
        {isTeam ? <Pressable accessibilityRole="button" onPress={() => setEditor('new')} style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
          <Text style={styles.addText}>+ 일정 추가하기</Text>
        </Pressable> : null}
      </View>
      {editor !== null ? (
      <ScheduleEditor
        key={editor === 'new' ? `new-${selected}` : editor.id}
        initialDate={selected}
        schedule={editor === 'new' ? null : editor}
        visible
        onClose={() => setEditor(null)}
        onSaved={(date, action) => {
          const [nextYear, nextMonth] = date.split('-').map(Number);
          setYear(nextYear);
          setMonth(nextMonth);
          setSelected(date);
          setSaved(action === 'save');
          setEditor(null);
        }}
      />
      ) : null}
    </Screen>
  );
}

function TimeSelect({
  label,
  value,
  onChange,
}: {
  label: string;
  value: SeoulClock;
  onChange: (value: SeoulClock) => void;
}) {
  const minutes = value.minute % 5 === 0 ? MINUTES : [...MINUTES, value.minute].sort((left, right) => left - right);
  return (
    <View style={styles.timeBlock}>
      <Text style={styles.timeSide}>{label}</Text>
      <View style={styles.timeControls}>
        <View pointerEvents="none" style={styles.selectionBand} />
        <View style={styles.wheelSlot}>
          <TimeWheel
            format={(period) => period === 0 ? '오전' : '오후'}
            label="오전 또는 오후"
            values={PERIODS}
            value={value.period === 'am' ? 0 : 1}
            onChange={(period) => onChange({ ...value, period: period === 0 ? 'am' : 'pm' })}
          />
        </View>
        <View style={styles.wheelSlot}>
          <TimeWheel format={(hour) => `${hour}시`} label="시" values={HOURS} value={value.hour} onChange={(hour) => onChange({ ...value, hour })} />
        </View>
        <View style={styles.wheelSlot}>
          <TimeWheel format={(minute) => `${String(minute).padStart(2, '0')}분`} label="분" values={minutes} value={value.minute} onChange={(minute) => onChange({ ...value, minute })} />
        </View>
      </View>
    </View>
  );
}

function ScheduleEditor({
  visible,
  schedule,
  initialDate,
  onClose,
  onSaved,
}: {
  visible: boolean;
  schedule: VisitSchedule | null;
  initialDate: string;
  onClose: () => void;
  onSaved: (date: string, action: 'save' | 'delete') => void;
}) {
  const { height, width } = useWindowDimensions();
  const date = schedule ? seoulYmd(new Date(schedule.startAt)) : initialDate;
  const [title, setTitle] = useState(schedule?.title ?? '');
  const titleRef = useRef(title);
  const [type, setType] = useState<ScheduleType>(schedule?.type ?? 'repair');
  const [start, setStart] = useState(() => seoulHmToClock(schedule ? seoulHm(new Date(schedule.startAt)) : '09:00'));
  const [end, setEnd] = useState(() => seoulHmToClock(schedule ? seoulHm(new Date(schedule.endAt)) : '10:00'));
  const [nameError, setNameError] = useState<string | null>(null);
  const [timeError, setTimeError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const changeTitle = (value: string) => {
    titleRef.current = value;
    setTitle(value);
  };

  const submit = async () => {
    const nextTitle = titleRef.current;
    if (!nextTitle.trim()) {
      setNameError('일정 이름을 입력해 주세요.');
      return;
    }
    const startDate = parseSeoulSlot(date, seoulClockToHm(start));
    const endDate = parseSeoulSlot(date, seoulClockToHm(end));
    if (!startDate || !endDate) {
      setTimeError('날짜와 시간을 확인해 주세요.');
      return;
    }
    if (endDate.getTime() <= startDate.getTime()) {
      setTimeError('종료 시간은 시작 시간보다 늦어야 해요.');
      return;
    }
    setSaving(true);
    setNameError(null);
    setTimeError(null);
    setSaveError(null);
    try {
      await saveSchedule({ id: schedule?.id, title: nextTitle.trim(), type, start: startDate, end: endDate });
      onSaved(date, 'save');
    } catch (error) {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
      console.error('[visit_schedules:write]', code, error);
      setSaving(false);
      setSaveError('일정을 저장하지 못했어요.');
    }
  };

  const remove = async () => {
    if (!schedule || deleting) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await removeSchedule(schedule.id);
      onSaved(date, 'delete');
    } catch {
      setDeleting(false);
      setDeleteError('일정을 삭제하지 못했어요.');
    }
  };

  const returnToForm = () => {
    if (deleting) return;
    setConfirmDelete(false);
    setDeleteError(null);
  };

  const closeOrReturn = () => {
    if (confirmDelete) returnToForm();
    else onClose();
  };

  return (
    <Modal animationType="fade" onRequestClose={closeOrReturn} transparent visible={visible}>
      <View style={styles.backdrop}>
        <View style={[styles.sheet, { width: Math.min(362, Math.max(0, width - 28)), maxHeight: height - 28 }]}>
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>
              {confirmDelete ? '이 일정을 삭제할까요?' : schedule ? '일정 수정' : '일정 추가'}
            </Text>
            <Pressable accessibilityLabel="닫기" disabled={deleting} onPress={closeOrReturn} style={styles.monthButton}>
              <LineIcon color={palette.key} name="close" size={18} />
            </Pressable>
          </View>
          {confirmDelete && schedule ? (
            <View style={styles.deleteConfirm}>
              <View style={styles.deleteTarget}>
                <Text style={styles.deleteTargetTitle}>{schedule.title}</Text>
                <Text style={styles.deleteTargetDate}>{formatScheduleDay(date)}</Text>
              </View>
              {deleteError ? <Text style={styles.error}>{deleteError}</Text> : null}
              <View style={styles.deleteActions}>
                <Pressable
                  accessibilityRole="button"
                  disabled={deleting}
                  onPress={returnToForm}
                  style={({ pressed }) => [styles.cancelDelete, pressed && !deleting && styles.pressed]}>
                  <Text style={styles.cancelDeleteText}>취소</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  disabled={deleting}
                  onPress={() => void remove()}
                  style={({ pressed }) => [styles.confirmDelete, deleting && styles.disabled, pressed && !deleting && styles.pressed]}>
                  <Text style={styles.confirmDeleteText}>{deleting ? '삭제 중' : '일정 삭제'}</Text>
                </Pressable>
              </View>
            </View>
          ) : (
            <ScrollView contentContainerStyle={styles.form} style={{ maxHeight: Math.max(180, height - 140) }}>
              <Text style={styles.fieldLabel}>방문 유형</Text>
              <View style={styles.types}>
                {SCHEDULE_TYPES.map((option) => {
                  const active = type === option;
                  return (
                    <Pressable accessibilityRole="button" key={option} onPress={() => setType(option)} style={[styles.type, styles.scheduleType, active && styles.typeOn]}>
                      <Text style={[styles.typeText, active && styles.typeTextOn]}>{scheduleTypeLabels[option]}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text style={styles.fieldLabel}>일정 이름</Text>
              <KoreanTextInput accessibilityLabel="일정 이름" onChangeText={changeTitle} placeholder="친구 방문" value={title} />
              {nameError ? <Text style={styles.error}>{nameError}</Text> : null}
              <View accessibilityLabel="방문 날짜" pointerEvents="none" style={styles.dateRow}>
                <Text style={[styles.fieldLabel, styles.inlineFieldLabel]}>방문 날짜</Text>
                <Text style={styles.dateText}>{formatScheduleDay(date)}</Text>
              </View>
              <Text style={styles.fieldLabel}>예정 시간</Text>
              <View style={styles.timeStack}>
                <TimeSelect label="시작" value={start} onChange={setStart} />
                <TimeSelect label="종료" value={end} onChange={setEnd} />
              </View>
              {timeError ? <Text style={styles.error}>{timeError}</Text> : null}
              {saveError ? <Text style={styles.error}>{saveError}</Text> : null}
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => void submit()} style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
                <Text style={styles.addText}>{saving ? '저장 중' : '일정 저장하기'}</Text>
              </Pressable>
              {schedule ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setDeleteError(null);
                    setConfirmDelete(true);
                  }}
                  style={styles.secondary}>
                  <Text style={styles.secondaryText}>삭제</Text>
                </Pressable>
              ) : null}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  title: { color: palette.ink, fontFamily, fontSize: 32, fontWeight: '800', letterSpacing: -0.6, paddingTop: 12 },
  card: { gap: 8 },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthButton: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  monthLabel: { color: palette.ink, fontFamily, fontSize: 18, fontWeight: '800' },
  next: { color: palette.key, fontSize: 28, lineHeight: 28 },
  weekRow: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: '14.285%', height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', outlineWidth: 0 },
  cellFocused: { boxShadow: '0 0 0 2px rgba(39, 54, 95, 0.28)' },
  day: { width: '100%', maxWidth: 36, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  dayOn: { backgroundColor: palette.key },
  dayText: { color: palette.ink, fontFamily, fontSize: 14, fontWeight: '700' },
  dayTextOn: { color: palette.surface },
  markers: { height: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 2, marginTop: 1 },
  dot: { width: 4, height: 4, borderRadius: 2, backgroundColor: palette.key },
  dotOn: { backgroundColor: palette.surface },
  markerOverflow: { color: palette.key, fontFamily, fontSize: 8, fontWeight: '700', lineHeight: 8, letterSpacing: -0.5 },
  markerOverflowOn: { color: palette.surface },
  loginBlock: { gap: 8 },
  loginButton: { minHeight: 48, borderRadius: 14, backgroundColor: palette.keySoft, alignItems: 'center', justifyContent: 'center' },
  loginText: { color: palette.key, fontFamily, fontSize: 14, fontWeight: '700' },
  section: { gap: 10 },
  sectionTitle: { color: palette.ink, fontFamily, fontSize: 18, fontWeight: '700' },
  empty: { color: palette.muted, fontFamily, fontSize: 14, fontWeight: '500' },
  error: { color: palette.danger, fontFamily, fontSize: 12, fontWeight: '600' },
  saved: { color: palette.success, fontFamily, fontSize: 12, fontWeight: '600' },
  item: { backgroundColor: palette.surface, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 13, flexDirection: 'row', alignItems: 'center', gap: 12 },
  itemBody: { flex: 1, gap: 3 },
  itemTitle: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '800' },
  itemTime: { color: '#59637A', fontFamily, fontSize: 13, fontWeight: '600' },
  itemType: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  add: { minHeight: 50, borderRadius: 16, backgroundColor: palette.key, alignItems: 'center', justifyContent: 'center' },
  addText: { color: palette.surface, fontFamily, fontSize: 15, fontWeight: '700' },
  pressed: { opacity: 0.72 },
  backdrop: { flex: 1, backgroundColor: 'rgba(22, 28, 46, 0.46)', alignItems: 'center', justifyContent: 'center', paddingVertical: 14 },
  sheet: { backgroundColor: palette.surface, borderRadius: 28, overflow: 'hidden' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingTop: 16, paddingBottom: 12 },
  sheetTitle: { color: palette.ink, fontFamily, fontSize: 20, fontWeight: '800' },
  form: { paddingHorizontal: 18, paddingBottom: 22, gap: 8 },
  fieldLabel: { color: '#687186', fontFamily, fontSize: 12, fontWeight: '700', marginTop: 6 },
  inlineFieldLabel: { marginTop: 0 },
  types: { flexDirection: 'row', gap: 4 },
  type: { minHeight: 36, borderRadius: 999, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.soft },
  scheduleType: { flex: 1, minWidth: 0, paddingHorizontal: 4 },
  typeOn: { backgroundColor: palette.key },
  typeText: { color: palette.ink, fontFamily, fontSize: 13, fontWeight: '700' },
  typeTextOn: { color: palette.surface },
  dateRow: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 4 },
  dateText: { color: palette.ink, fontFamily, fontSize: 14, fontWeight: '600' },
  timeStack: { gap: 12 },
  timeBlock: { gap: 6 },
  timeSide: { color: palette.ink, fontFamily, fontSize: 13, fontWeight: '700' },
  timeControls: { height: 72, flexDirection: 'row', backgroundColor: palette.soft, borderRadius: 14, overflow: 'hidden', position: 'relative' },
  selectionBand: { position: 'absolute', top: 22, left: 0, right: 0, height: 28, backgroundColor: palette.keySoft },
  wheelSlot: { flex: 1, height: 72 },
  secondary: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  secondaryText: { color: palette.danger, fontFamily, fontSize: 14, fontWeight: '700' },
  deleteConfirm: { paddingHorizontal: 18, paddingBottom: 20, gap: 14 },
  deleteTarget: { borderRadius: 16, backgroundColor: palette.soft, padding: 14, gap: 5 },
  deleteTargetTitle: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '700' },
  deleteTargetDate: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '600' },
  deleteActions: { flexDirection: 'row', gap: 8 },
  cancelDelete: { flex: 1, minHeight: 48, borderRadius: 14, backgroundColor: palette.soft, alignItems: 'center', justifyContent: 'center' },
  cancelDeleteText: { color: palette.key, fontFamily, fontSize: 14, fontWeight: '700' },
  confirmDelete: { flex: 1, minHeight: 48, borderRadius: 14, backgroundColor: palette.danger, alignItems: 'center', justifyContent: 'center' },
  confirmDeleteText: { color: palette.surface, fontFamily, fontSize: 14, fontWeight: '700' },
  disabled: { opacity: 0.6 },
});
