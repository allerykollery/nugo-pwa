import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteField, doc, getDoc, setDoc, deleteDoc, collection, query, where, orderBy, getDocs, serverTimestamp, Timestamp } from 'firebase/firestore';

const TEAM = 'rladbstjrladbstj@naver.com';
const FRIEND = 'joowon010905@gmail.com';
const OTHER = 'other@example.com';
const rules = readFileSync(process.env.FIRESTORE_RULES_PATH || new URL('../firestore.rules', import.meta.url), 'utf8');

const testEnv = await initializeTestEnvironment({
  projectId: 'nugo-rules-test',
  firestore: { rules },
});

const team = (verified = true) => testEnv.authenticatedContext('team', { email: TEAM, email_verified: verified }).firestore();
const friend = () => testEnv.authenticatedContext('friend', { email: FRIEND, email_verified: true }).firestore();
const other = () => testEnv.authenticatedContext('other', { email: OTHER, email_verified: true }).firestore();
const guest = () => testEnv.unauthenticatedContext().firestore();

const baseSettings = {
  homeStatus: 'home',
  recipientName: '이주아',
  updatedAt: Timestamp.fromDate(new Date('2026-12-02T00:00:00Z')),
};

const schedule = {
  title: '가스 안전점검',
  type: 'inspection',
  startAt: Timestamp.fromDate(new Date('2026-12-03T06:00:00Z')),
  endAt: Timestamp.fromDate(new Date('2026-12-03T07:00:00Z')),
  updatedAt: Timestamp.fromDate(new Date('2026-12-02T00:00:00Z')),
};

function monthQuery(db) {
  return query(
    collection(db, 'visit_schedules'),
    where('startAt', '>=', Timestamp.fromDate(new Date('2026-12-01T00:00:00+09:00'))),
    where('startAt', '<', Timestamp.fromDate(new Date('2027-01-01T00:00:00+09:00'))),
    orderBy('startAt', 'asc'),
  );
}

const failures = [];
async function check(name, promise, shouldFail) {
  try {
    if (shouldFail) await assertFails(promise);
    else await assertSucceeds(promise);
    console.log(`ok ${name}`);
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
    console.error(`fail ${name}: ${error.message}`);
  }
}

await testEnv.withSecurityRulesDisabled(async (context) => {
  await setDoc(doc(context.firestore(), 'settings/current'), baseSettings);
  await setDoc(doc(context.firestore(), 'visits/sample'), { result: '기존' });
  await setDoc(doc(context.firestore(), 'delivery_events/sample'), { status: 'possible_new_object' });
});

await check('team reads settings', getDoc(doc(team(), 'settings/current')), false);
await check('friend reads settings', getDoc(doc(friend(), 'settings/current')), false);
await check('guest reads settings', getDoc(doc(guest(), 'settings/current')), true);
await check('other reads settings', getDoc(doc(other(), 'settings/current')), true);
await check('unverified team reads settings', getDoc(doc(team(false), 'settings/current')), true);
await check('guest updates name', setDoc(doc(guest(), 'settings/current'), { recipientName: '김누고', updatedAt: Timestamp.now() }, { merge: true }), true);
await check('guest updates home', setDoc(doc(guest(), 'settings/current'), { homeStatus: 'away', updatedAt: Timestamp.now() }, { merge: true }), true);
await check('other sets voice', setDoc(doc(other(), 'settings/current'), { voiceGender: 'female', updatedAt: Timestamp.now() }, { merge: true }), true);
await check('unverified team sets voice', setDoc(doc(team(false), 'settings/current'), { voiceGender: 'female', updatedAt: Timestamp.now() }, { merge: true }), true);
await check('team sets female', setDoc(doc(team(), 'settings/current'), { voiceGender: 'female', updatedAt: Timestamp.now() }, { merge: true }), false);
await check('friend sets male', setDoc(doc(friend(), 'settings/current'), { voiceGender: 'male', updatedAt: Timestamp.now() }, { merge: true }), false);
await check('team rejects invalid voice', setDoc(doc(team(), 'settings/current'), { voiceGender: 'other', updatedAt: Timestamp.now() }, { merge: true }), true);
await check('team deletes voice', setDoc(doc(team(), 'settings/current'), { voiceGender: deleteField() }, { merge: true }), false);

await testEnv.withSecurityRulesDisabled(async (context) => {
  const ref = doc(context.firestore(), 'settings/current');
  await deleteDoc(ref);
});
await check('guest creates settings without voice', setDoc(doc(guest(), 'settings/current'), baseSettings), true);
await check('friend creates settings without voice', setDoc(doc(friend(), 'settings/current'), baseSettings), false);
await testEnv.withSecurityRulesDisabled(async (context) => {
  await deleteDoc(doc(context.firestore(), 'settings/current'));
});
await check('team creates settings with voice', setDoc(doc(team(), 'settings/current'), { ...baseSettings, voiceGender: 'male' }), false);

const saved = await getDoc(doc(team(), 'settings/current'));
if (saved.data()?.voiceGender !== 'male' || saved.data()?.recipientName !== '이주아' || saved.data()?.homeStatus !== 'home') {
  failures.push(`settings shape ${JSON.stringify(saved.data())}`);
}

await check('guest lists schedules', getDocs(monthQuery(guest())), true);
await check('other lists schedules', getDocs(monthQuery(other())), true);
await check('other writes schedule', setDoc(doc(other(), 'visit_schedules/x'), schedule), true);
await check('guest writes schedule', setDoc(doc(guest(), 'visit_schedules/y'), schedule), true);
await check('team writes schedule', setDoc(doc(team(), 'visit_schedules/ok'), schedule), false);
await check('friend writes schedule', setDoc(doc(friend(), 'visit_schedules/friend'), { ...schedule, title: '친구 일정' }), false);
await check('team writes parcel schedule', setDoc(doc(team(), 'visit_schedules/parcel'), { ...schedule, title: '택배 예정', type: 'parcel' }), false);
for (const type of ['repair', 'installation', 'other']) {
  await check(`team keeps legacy ${type} schedule`, setDoc(doc(team(), `visit_schedules/legacy-${type}`), { ...schedule, type }), false);
}
await check('team rejects unknown schedule type', setDoc(doc(team(), 'visit_schedules/unknown'), { ...schedule, type: 'delivery' }), true);
await check('team lists schedules', getDocs(monthQuery(team())), false);
await check('friend lists schedules', getDocs(monthQuery(friend())), false);
await check('team updates schedule', setDoc(doc(team(), 'visit_schedules/ok'), { title: '수정된 점검' }, { merge: true }), false);
await check('other deletes schedule', deleteDoc(doc(other(), 'visit_schedules/ok')), true);
await check('team deletes schedule', deleteDoc(doc(team(), 'visit_schedules/ok')), false);

const sayPreset = () => ({ type: 'say', text: '잠시만요', textSource: 'preset', endAfter: false, status: 'pending', createdAt: serverTimestamp() });
const sayCustom = () => ({ type: 'say', text: '직접 입력한 말', textSource: 'custom', endAfter: false, status: 'pending', createdAt: serverTimestamp() });
const takeover = () => ({ type: 'takeover', status: 'pending', createdAt: serverTimestamp() });
const endCommand = () => ({ type: 'end', status: 'pending', createdAt: serverTimestamp() });

async function setCurrent(sessionId) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'live/current'), { sessionId });
  });
}

await testEnv.withSecurityRulesDisabled(async (context) => {
  const db = context.firestore();
  await setDoc(doc(db, 'live/current'), { sessionId: 's1' });
  await setDoc(doc(db, 'sessions/s1'), { status: 'ai_handling', sessionId: 's1' });
  await setDoc(doc(db, 'sessions/s1/messages/0002'), { seq: 2, speaker: 'visitor', text: '도시가스 안전점검 나왔습니다' });
  await setDoc(doc(db, 'sessions/awaiting'), { status: 'awaiting_user', sessionId: 'awaiting' });
  await setDoc(doc(db, 'sessions/handling'), { status: 'user_handling', sessionId: 'handling' });
  await setDoc(doc(db, 'sessions/s_20261202_233237_y5b5'), { status: 'ended', sessionId: 's_20261202_233237_y5b5', endReason: 'user_ended' });
  await setDoc(doc(db, 'sessions/handling/commands/bd65a1a9-8c0c-4c97-9c2e-73473ad978b7'), {
    type: 'say',
    text: '잠시만요',
    textSource: 'preset',
    endAfter: false,
    status: 'done',
    error: null,
    errorCode: null,
    createdAt: Timestamp.fromDate(new Date('2026-12-02T14:33:17.647Z')),
    processedAt: Timestamp.fromDate(new Date('2026-12-02T14:33:20.555Z')),
  });
});
await check('guest reads live', getDoc(doc(guest(), 'live/current')), true);
await check('other reads live', getDoc(doc(other(), 'live/current')), true);
await check('team reads live', getDoc(doc(team(), 'live/current')), false);
await check('friend reads live', getDoc(doc(friend(), 'live/current')), false);
await check('team writes live', setDoc(doc(team(), 'live/current'), { sessionId: 's2' }), true);
await check('team reads session', getDoc(doc(team(), 'sessions/s1')), false);
await check('friend reads session', getDoc(doc(friend(), 'sessions/s1')), false);
await check('other reads session', getDoc(doc(other(), 'sessions/s1')), true);
await check('team writes session', setDoc(doc(team(), 'sessions/s1'), { status: 'user_handling' }), true);
await check('team reads message', getDoc(doc(team(), 'sessions/s1/messages/0002')), false);
await check('friend reads message', getDoc(doc(friend(), 'sessions/s1/messages/0002')), false);
await check('other reads message', getDoc(doc(other(), 'sessions/s1/messages/0002')), true);
await check('team writes message', setDoc(doc(team(), 'sessions/s1/messages/0005'), { seq: 5, speaker: 'user', text: '잠시만요' }), true);
await check('team reads pi command result', getDoc(doc(team(), 'sessions/handling/commands/bd65a1a9-8c0c-4c97-9c2e-73473ad978b7')), false);

await setCurrent('s1');
await check('team creates takeover during ai_handling', setDoc(doc(team(), 'sessions/s1/commands/take-ai'), takeover()), false);
await check('team rejects takeover without server time', setDoc(doc(team(), 'sessions/s1/commands/take-clock'), { type: 'takeover', status: 'pending', createdAt: Timestamp.now() }), true);
await check('team rejects say during ai_handling', setDoc(doc(team(), 'sessions/s1/commands/say-ai'), sayPreset()), true);
await check('team rejects end during ai_handling', setDoc(doc(team(), 'sessions/s1/commands/end-ai'), endCommand()), true);

await setCurrent('awaiting');
await check('team creates takeover during awaiting_user', setDoc(doc(team(), 'sessions/awaiting/commands/take-wait'), takeover()), false);
await check('team rejects say during awaiting_user', setDoc(doc(team(), 'sessions/awaiting/commands/say-wait'), sayPreset()), true);
await check('team rejects end during awaiting_user', setDoc(doc(team(), 'sessions/awaiting/commands/end-wait'), endCommand()), true);

await setCurrent('handling');
await check('guest creates command', setDoc(doc(guest(), 'sessions/handling/commands/guest'), endCommand()), true);
await check('other creates command', setDoc(doc(other(), 'sessions/handling/commands/other'), endCommand()), true);
await check('unverified team creates command', setDoc(doc(team(false), 'sessions/handling/commands/unverified'), endCommand()), true);
await check('friend creates end while handling', setDoc(doc(friend(), 'sessions/handling/commands/friend-end'), endCommand()), false);
await check('team creates preset say while handling', setDoc(doc(team(), 'sessions/handling/commands/say-preset'), sayPreset()), false);
await check('team creates custom say while handling', setDoc(doc(team(), 'sessions/handling/commands/say-custom'), sayCustom()), false);
await check('team creates end while handling', setDoc(doc(team(), 'sessions/handling/commands/end'), endCommand()), false);
await check('team rejects say without server time', setDoc(doc(team(), 'sessions/handling/commands/say-clock'), { ...sayPreset(), createdAt: Timestamp.fromDate(new Date('2026-12-02T14:33:17.647Z')) }), true);
await check('team rejects say without pending', setDoc(doc(team(), 'sessions/handling/commands/say-done'), { ...sayPreset(), status: 'done' }), true);
await check('team rejects say with processedAt', setDoc(doc(team(), 'sessions/handling/commands/say-processed'), { ...sayPreset(), processedAt: serverTimestamp() }), true);
await check('team rejects say with error', setDoc(doc(team(), 'sessions/handling/commands/say-error'), { ...sayPreset(), error: null, errorCode: null }), true);
await check('team rejects ending say', setDoc(doc(team(), 'sessions/handling/commands/ending'), { ...sayPreset(), endAfter: true }), true);
await check('team rejects takeover while handling', setDoc(doc(team(), 'sessions/handling/commands/take-again'), takeover()), true);
await check('team rejects command for previous ai session', setDoc(doc(team(), 'sessions/s1/commands/take-stale'), takeover()), true);
await check('team rejects command for ended session', setDoc(doc(team(), 'sessions/s_20261202_233237_y5b5/commands/say-ended'), sayPreset()), true);
await check('team updates command result', setDoc(doc(team(), 'sessions/handling/commands/say-preset'), { status: 'done', processedAt: serverTimestamp() }, { merge: true }), true);

await setCurrent('s_next');
await check('team rejects say after session changes', setDoc(doc(team(), 'sessions/handling/commands/say-after'), sayPreset()), true);
await check('team rejects end after session changes', setDoc(doc(team(), 'sessions/handling/commands/end-after'), endCommand()), true);

await check('team reads visit', getDoc(doc(team(), 'visits/sample')), false);
await check('friend reads visit', getDoc(doc(friend(), 'visits/sample')), false);
await check('guest reads visit', getDoc(doc(guest(), 'visits/sample')), true);
await check('other reads visit', getDoc(doc(other(), 'visits/sample')), true);
await check('guest writes visit', setDoc(doc(guest(), 'visits/sample'), { result: '변경' }, { merge: true }), true);
await check('team reads delivery', getDoc(doc(team(), 'delivery_events/sample')), false);
await check('friend reads delivery', getDoc(doc(friend(), 'delivery_events/sample')), false);
await check('guest reads delivery', getDoc(doc(guest(), 'delivery_events/sample')), true);
await check('other reads delivery', getDoc(doc(other(), 'delivery_events/sample')), true);
await check('guest writes delivery', setDoc(doc(guest(), 'delivery_events/sample'), { status: 'changed' }, { merge: true }), true);

await testEnv.cleanup();
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('rules checks passed');
