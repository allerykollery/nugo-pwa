import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { KoreanTextInput } from '@/components/KoreanTextInput';
import { LineIcon } from '@/components/LineIcon';
import { Card, Screen, SlidingChoiceToggle } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
import { useAppState } from '@/state/AppState';
import type { FamilyMember } from '@/types/domain';

const RELATION_OPTIONS = [
  '엄마',
  '아빠',
  '친할머니',
  '친할아버지',
  '동생',
  '외할아버지',
  '외할머니',
  '누나',
  '언니',
  '형',
  '오빠',
  '직접 입력',
] as const;

export default function SettingsScreen() {
  const {
    user,
    setName,
    familyMembers,
    addFamilyMember,
    updateFamilyMember,
    removeFamilyMember,
    settingsError,
    previewDeliveryBanner,
    voiceGender,
    voiceReady,
    voiceError,
    setVoiceGender,
    authReady,
    authEmail,
    isTeam,
    signInForTeam,
    signOutForTeam,
    retrySettings,
  } = useAppState();
  const [draftName, setDraftName] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const name = draftName ?? user.name;
  const [selectedRelation, setSelectedRelation] = useState<string | null>(null);
  const [customRelation, setCustomRelation] = useState('');
  const [memberName, setMemberName] = useState('');
  const [formKey, setFormKey] = useState(0);
  const [voiceLoginError, setVoiceLoginError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);
  const relationship = selectedRelation === '직접 입력' ? customRelation.trim() : (selectedRelation ?? '');
  const canAdd = memberName.trim().length > 0 && relationship.length > 0;

  const trimmedName = name.trim();
  const canSaveName = trimmedName.length > 0 && trimmedName !== user.name && !savingName;

  const saveName = async () => {
    if (!canSaveName) return;
    setSavingName(true);
    try {
      await setName(trimmedName);
      setDraftName(null);
      setSaveError(false);
      setSaved(true);
    } catch {
      setSaved(false);
      setSaveError(true);
    } finally {
      setSavingName(false);
    }
  };

  const addMember = () => {
    if (!canAdd) return;
    addFamilyMember(relationship, memberName);
    setSelectedRelation(null);
    setCustomRelation('');
    setMemberName('');
    setFormKey((current) => current + 1);
  };

  return (
    <Screen>
      <Text style={styles.title}>설정</Text>

      <Card style={styles.card}>
        <Text style={styles.label}>사용자 이름</Text>
        <View style={styles.nameRow}>
          <KoreanTextInput
            accessibilityLabel="사용자 이름"
            onChangeText={(value) => {
              setDraftName(value);
              setSaved(false);
              setSaveError(false);
            }}
            placeholder="김누고"
            style={styles.flexInput}
            value={name}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSaveName, busy: savingName }}
            disabled={!canSaveName}
            onPress={() => void saveName()}
            style={({ pressed }) => [
              styles.saveButton,
              canSaveName && styles.saveButtonEnabled,
              savingName && styles.saveButtonSaving,
              !canSaveName && !savingName && styles.saveButtonDisabled,
              pressed && canSaveName && styles.saveButtonPressed,
            ]}>
            <Text
              style={[
                styles.saveText,
                canSaveName && styles.saveTextEnabled,
                savingName && styles.saveTextEnabled,
                !canSaveName && !savingName && styles.saveTextDisabled,
              ]}>
              {savingName ? '저장 중' : '저장'}
            </Text>
          </Pressable>
        </View>
        <Text style={styles.helper}>
          별명, 줄임명 등의 입력을 지양해주세요. 거주자의 이름을 풀네임으로 작성해주세요.
        </Text>
        {saved ? <Text style={styles.saved}>저장되었습니다.</Text> : null}
        {saveError || settingsError ? <Text style={styles.saveError}>{saveError ? '이름을 저장하지 못했어요.' : settingsError}</Text> : null}
      </Card>

      <Card style={styles.card}>
        <Text style={styles.label}>음성 설정</Text>
        <Text style={styles.helper}>다음 초인종부터 선택한 목소리로 응대해요.</Text>
        {authReady && !authEmail ? <Text style={styles.helper}>음성을 바꾸려면 팀 계정으로 로그인해요.</Text> : null}
        {authReady && authEmail && !isTeam ? <Text style={styles.saveError}>이 계정은 음성을 바꿀 수 없어요.</Text> : null}
        {voiceLoginError ? <Text style={styles.saveError}>{voiceLoginError}</Text> : null}
        {authReady && !isTeam ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => void signInForTeam().then(() => setVoiceLoginError(null)).catch(() => setVoiceLoginError('로그인하지 못했어요.'))}
            style={({ pressed }) => [styles.previewButton, pressed && styles.pressed]}>
            <Text style={styles.previewText}>{authEmail ? '다른 계정으로 로그인' : 'Google로 로그인'}</Text>
          </Pressable>
        ) : null}
        <SlidingChoiceToggle
          disabled={!voiceReady}
          onChange={setVoiceGender}
          options={[
            { label: '여성', value: 'female' },
            { label: '남성', value: 'male' },
          ]}
          value={voiceReady && voiceGender ? voiceGender : 'female'}
        />
        {!voiceReady && !voiceError ? <Text style={styles.helper}>음성 설정을 불러오는 중이에요.</Text> : null}
        {voiceError ? (
          <View style={styles.voiceErrorRow}>
            <Text style={styles.saveError}>{voiceError}</Text>
            <Pressable accessibilityRole="button" onPress={retrySettings} style={styles.miniButton}>
              <Text style={styles.miniText}>다시 시도</Text>
            </Pressable>
          </View>
        ) : null}
      </Card>

      <Card style={styles.card}>
        <View style={styles.familyHeading}>
          <LineIcon color={palette.key} name="family" size={24} />
          <View style={styles.familyHeadingText}>
            <Text style={styles.label}>가족 구성원</Text>
            <Text style={styles.helperTight}>관계를 고르고 이름을 적으면 추가할 수 있어요.</Text>
          </View>
        </View>

        {familyMembers.length ? (
          <View style={styles.memberList}>
            {familyMembers.map((member) => (
              <FamilyRow
                key={member.id}
                member={member}
                onRemove={() => removeFamilyMember(member.id)}
                onUpdate={(next) => updateFamilyMember(member.id, next)}
              />
            ))}
          </View>
        ) : (
          <Text style={styles.empty}>아직 추가된 가족이 없어요.</Text>
        )}

        <View key={formKey} style={styles.addForm}>
          <RelationPicker
            custom={customRelation}
            onCustomChange={setCustomRelation}
            onSelect={setSelectedRelation}
            selected={selectedRelation}
          />
          <KoreanTextInput
            accessibilityLabel="가족 이름"
            onChangeText={setMemberName}
            placeholder="이름"
            value={memberName}
          />
          <Pressable
            accessibilityRole="button"
            disabled={!canAdd}
            onPress={addMember}
            style={({ pressed }) => [styles.addButton, !canAdd && styles.addButtonDisabled, pressed && canAdd && styles.pressed]}>
            <Text style={[styles.addText, !canAdd && styles.addTextDisabled]}>추가</Text>
          </Pressable>
        </View>
      </Card>

      <Pressable
        accessibilityRole="button"
        onPress={() => router.push({ pathname: '/report', params: { from: 'settings', instance: String(Date.now()) } })}
        style={({ pressed }) => [styles.reportRow, pressed && styles.pressed]}>
        <View style={styles.reportIcon}>
          <LineIcon color={palette.key} name="report" size={22} />
        </View>
        <Text style={styles.reportRowText}>월간 리포트</Text>
        <Text style={styles.reportArrow}>›</Text>
      </Pressable>

      <Card style={styles.card}>
        <Text style={styles.label}>팀 계정</Text>
        <Text style={styles.helper}>{authEmail}</Text>
        {logoutError ? <Text style={styles.saveError}>{logoutError}</Text> : null}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setLogoutError(null);
            void signOutForTeam().catch(() => setLogoutError('로그아웃하지 못했어요.'));
          }}
          style={({ pressed }) => [styles.previewButton, pressed && styles.pressed]}>
          <Text style={styles.previewText}>로그아웃</Text>
        </Pressable>
      </Card>

      <Card style={styles.card}>
        <Text style={styles.label}>방문 알림</Text>
        <Text style={styles.helper}>택배 감지 알림이 화면에 어떻게 나타나는지 미리 볼 수 있어요. Firebase에는 기록되지 않아요.</Text>
        <Pressable
          accessibilityRole="button"
          onPress={previewDeliveryBanner}
          style={({ pressed }) => [styles.previewButton, pressed && styles.pressed]}>
          <Text style={styles.previewText}>알림 미리보기</Text>
        </Pressable>
      </Card>
    </Screen>
  );
}

function FamilyRow({
  member,
  onUpdate,
  onRemove,
}: {
  member: FamilyMember;
  onUpdate: (relationship: string) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const preset = RELATION_OPTIONS.includes(member.relationship as (typeof RELATION_OPTIONS)[number]);
  const [selected, setSelected] = useState<string | null>(preset ? member.relationship : '직접 입력');
  const [custom, setCustom] = useState(preset ? '' : member.relationship);
  const nextRelationship = selected === '직접 입력' ? custom.trim() : (selected ?? '');

  const save = () => {
    if (!nextRelationship) return;
    onUpdate(nextRelationship);
    setEditing(false);
  };

  return (
    <View style={[styles.member, editing && styles.memberEditing]}>
      {editing ? (
        <View style={styles.editBlock}>
          <RelationPicker custom={custom} onCustomChange={setCustom} onSelect={setSelected} selected={selected} />
          <Pressable accessibilityRole="button" onPress={save} style={styles.miniButton}>
            <Text style={styles.miniText}>완료</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <Text style={styles.relationship}>{member.relationship}</Text>
          <Text numberOfLines={1} style={styles.memberName}>
            {member.name}
          </Text>
          <View style={styles.memberActions}>
            <Pressable accessibilityRole="button" onPress={() => setEditing(true)} style={styles.miniButton}>
              <Text style={styles.miniText}>수정</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onRemove} style={styles.miniButton}>
              <Text style={styles.removeText}>삭제</Text>
            </Pressable>
          </View>
        </>
      )}
    </View>
  );
}

function RelationPicker({
  selected,
  custom,
  onSelect,
  onCustomChange,
}: {
  selected: string | null;
  custom: string;
  onSelect: (option: string) => void;
  onCustomChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <View style={styles.picker}>
      <Pressable
        accessibilityRole="button"
        onPress={() => setOpen((current) => !current)}
        style={styles.pickerButton}>
        <Text style={[styles.pickerLabel, !selected && styles.pickerPlaceholder]}>
          {selected ?? '관계를 선택하세요'}
        </Text>
        <Text style={styles.pickerChevron}>{open ? '▴' : '▾'}</Text>
      </Pressable>
      {open ? (
        <View style={styles.menu}>
          {RELATION_OPTIONS.map((option) => {
            const active = selected === option;
            return (
              <Pressable
                accessibilityRole="button"
                key={option}
                onPress={() => {
                  onSelect(option);
                  setOpen(false);
                }}
                style={[styles.option, active && styles.optionActive]}>
                <Text style={[styles.optionText, active && styles.optionTextActive]}>{option}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {selected === '직접 입력' ? (
        <KoreanTextInput
          accessibilityLabel="관계 직접 입력"
          onChangeText={onCustomChange}
          placeholder="관계를 입력하세요"
          value={custom}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: palette.ink,
    fontFamily,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.6,
    paddingTop: 12,
  },
  card: { gap: 12 },
  label: { color: palette.ink, fontFamily, fontSize: 16, fontWeight: '700' },
  nameRow: { flexDirection: 'row', gap: 8 },
  flexInput: { flex: 1 },
  saveButton: {
    minWidth: 68,
    minHeight: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  saveButtonEnabled: { backgroundColor: palette.key },
  saveButtonSaving: { backgroundColor: '#4A5A84' },
  saveButtonDisabled: { backgroundColor: '#E6E9F1' },
  saveButtonPressed: { backgroundColor: '#1B2748', transform: [{ scale: 0.96 }] },
  saveText: { fontFamily, fontSize: 14, fontWeight: '700' },
  saveTextEnabled: { color: palette.surface },
  saveTextDisabled: { color: '#A7AEC0' },
  previewButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: palette.keySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewText: { color: palette.key, fontFamily, fontSize: 14, fontWeight: '700' },
  voiceErrorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  helper: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500', lineHeight: 18 },
  helperTight: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500', lineHeight: 18, marginTop: 3 },
  saved: { color: palette.success, fontFamily, fontSize: 12, fontWeight: '600' },
  saveError: { color: palette.danger, fontFamily, fontSize: 12, fontWeight: '600' },
  familyHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  familyHeadingText: { flex: 1 },
  memberList: { gap: 8 },
  member: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: palette.soft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  memberEditing: { alignItems: 'stretch' },
  relationship: { color: palette.key, fontFamily, fontSize: 13, fontWeight: '700' },
  memberName: { flex: 1, color: palette.ink, fontFamily, fontSize: 15, fontWeight: '600' },
  memberActions: { flexDirection: 'row', gap: 6 },
  miniButton: {
    minHeight: 30,
    borderRadius: 999,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: palette.surface,
  },
  miniText: { color: palette.key, fontFamily, fontSize: 12, fontWeight: '700' },
  removeText: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  editBlock: { flex: 1, gap: 8 },
  empty: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500' },
  addForm: { gap: 8 },
  addButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: palette.key,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonDisabled: { backgroundColor: '#E6E9F1' },
  addText: { color: palette.surface, fontFamily, fontSize: 14, fontWeight: '700' },
  addTextDisabled: { color: '#A7AEC0' },
  picker: { gap: 8 },
  pickerButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: palette.soft,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerLabel: { color: palette.ink, fontFamily, fontSize: 15, fontWeight: '600' },
  pickerPlaceholder: { color: '#B0B6C4', fontWeight: '500' },
  pickerChevron: { color: palette.key, fontSize: 12 },
  menu: { borderRadius: 16, backgroundColor: palette.surface, borderWidth: 1, borderColor: palette.line, overflow: 'hidden' },
  option: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 14 },
  optionActive: { backgroundColor: palette.keySoft },
  optionText: { color: palette.ink, fontFamily, fontSize: 14, fontWeight: '500' },
  optionTextActive: { color: palette.key, fontWeight: '700' },
  reportRow: {
    minHeight: 62,
    borderRadius: 18,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: palette.surface,
    borderWidth: 1,
    borderColor: palette.line,
  },
  reportIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: palette.keySoft },
  reportRowText: { flex: 1, color: palette.ink, fontFamily, fontSize: 15, fontWeight: '700' },
  reportArrow: { color: palette.muted, fontFamily, fontSize: 24, fontWeight: '500', marginTop: -2 },
  pressed: { opacity: 0.72 },
});
