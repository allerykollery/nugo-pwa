import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card, Screen } from '@/components/ui';
import { fontFamily, palette } from '@/constants/design';
import { useAppState } from '@/state/AppState';

export default function SettingsScreen() {
  const { user, setName, familyMembers, addFamilyMember, removeFamilyMember } = useAppState();
  const [name, setDraftName] = useState(user.name);
  const [saved, setSaved] = useState(false);
  const [relationship, setRelationship] = useState('');
  const [memberName, setMemberName] = useState('');
  const canAdd = relationship.trim().length > 0 && memberName.trim().length > 0;

  const saveName = () => {
    const nextName = name.trim();
    if (!nextName) return;
    setName(nextName);
    setDraftName(nextName);
    setSaved(true);
  };

  const addMember = () => {
    if (!canAdd) return;
    addFamilyMember(relationship, memberName);
    setRelationship('');
    setMemberName('');
  };

  return (
    <Screen>
      <Text style={styles.title}>설정</Text>

      <Card style={styles.card}>
        <Text style={styles.label}>사용자 이름</Text>
        <View style={styles.nameRow}>
          <TextInput
            accessibilityLabel="사용자 이름"
            onChangeText={(value) => {
              setDraftName(value);
              setSaved(false);
            }}
            placeholder="김누고"
            placeholderTextColor="#B0B6C4"
            style={styles.input}
            value={name}
          />
          <Pressable
            accessibilityRole="button"
            onPress={saveName}
            style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}>
            <Text style={styles.saveText}>저장</Text>
          </Pressable>
        </View>
        <Text style={styles.helper}>
          별명, 줄임명 등의 입력을 지양해주세요. 거주자의 이름을 풀네임으로 작성해주세요.
        </Text>
        {saved ? <Text style={styles.saved}>저장되었습니다.</Text> : null}
      </Card>

      <Card style={styles.card}>
        <View style={styles.familyHeading}>
          <Text style={styles.familyEmoji}>👨‍👩‍👧</Text>
          <View style={styles.familyHeadingText}>
            <Text style={styles.label}>가족 구성원</Text>
            <Text style={styles.helperTight}>관계와 이름을 자유롭게 추가할 수 있어요.</Text>
          </View>
        </View>

        {familyMembers.length ? (
          <View style={styles.memberList}>
            {familyMembers.map((member) => (
              <View key={member.id} style={styles.member}>
                <Text style={styles.relationship}>{member.relationship}</Text>
                <Text numberOfLines={1} style={styles.memberName}>
                  {member.name}
                </Text>
                <Pressable accessibilityRole="button" hitSlop={8} onPress={() => removeFamilyMember(member.id)}>
                  <Text style={styles.remove}>삭제</Text>
                </Pressable>
              </View>
            ))}
          </View>
        ) : (
          <Text style={styles.empty}>아직 추가된 가족이 없어요.</Text>
        )}

        <View style={styles.addForm}>
          <TextInput
            accessibilityLabel="가족 관계"
            onChangeText={setRelationship}
            placeholder="관계  예: 엄마"
            placeholderTextColor="#B0B6C4"
            style={[styles.input, styles.formInput]}
            value={relationship}
          />
          <TextInput
            accessibilityLabel="가족 이름"
            onChangeText={setMemberName}
            placeholder="이름"
            placeholderTextColor="#B0B6C4"
            style={[styles.input, styles.formInput]}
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
    </Screen>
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
  input: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: palette.soft,
    paddingHorizontal: 14,
    color: palette.ink,
    fontFamily,
    fontSize: 15,
    fontWeight: '500',
  },
  saveButton: {
    minWidth: 68,
    borderRadius: 14,
    backgroundColor: palette.keySoft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  saveText: { color: palette.key, fontFamily, fontSize: 14, fontWeight: '700' },
  helper: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500', lineHeight: 18 },
  helperTight: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '500', lineHeight: 18, marginTop: 3 },
  saved: { color: palette.success, fontFamily, fontSize: 12, fontWeight: '600' },
  familyHeading: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  familyEmoji: { fontSize: 24 },
  familyHeadingText: { flex: 1 },
  memberList: { gap: 8 },
  member: {
    minHeight: 48,
    borderRadius: 16,
    backgroundColor: palette.soft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  relationship: {
    color: palette.key,
    backgroundColor: palette.surface,
    overflow: 'hidden',
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 4,
    fontFamily,
    fontSize: 12,
    fontWeight: '700',
  },
  memberName: { flex: 1, color: palette.ink, fontFamily, fontSize: 15, fontWeight: '600' },
  remove: { color: palette.muted, fontFamily, fontSize: 12, fontWeight: '600' },
  empty: { color: palette.muted, fontFamily, fontSize: 13, fontWeight: '500' },
  addForm: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  formInput: { flexGrow: 1, flexBasis: 120 },
  addButton: {
    minWidth: 68,
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: palette.key,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  addButtonDisabled: { backgroundColor: palette.keySoft },
  addText: { color: palette.surface, fontFamily, fontSize: 14, fontWeight: '700' },
  addTextDisabled: { color: '#A7AEC0' },
  pressed: { opacity: 0.72 },
});
