import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { deleteField, doc, getDoc, setDoc, deleteDoc, collection, query, where, orderBy, getDocs, Timestamp } from 'firebase/firestore';

const TEAM = 'rladbstjrladbstj@naver.com';
const OTHER = 'other@example.com';
const rules = readFileSync(new URL('../firestore.rules', import.meta.url), 'utf8');

const testEnv = await initializeTestEnvironment({
  projectId: 'nugo-rules-test',
  firestore: { rules },
});

const team = (verified = true) => testEnv.authenticatedContext('team', { email: TEAM, email_verified: verified }).firestore();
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

await check('guest reads settings', getDoc(doc(guest(), 'settings/current')), false);
await check('guest updates name', setDoc(doc(guest(), 'settings/current'), { recipientName: '김누고', updatedAt: Timestamp.now() }, { merge: true }), false);
await check('guest updates home', setDoc(doc(guest(), 'settings/current'), { homeStatus: 'away', updatedAt: Timestamp.now() }, { merge: true }), false);
await check('guest sets voice', setDoc(doc(guest(), 'settings/current'), { voiceGender: 'female', updatedAt: Timestamp.now() }, { merge: true }), true);
await check('other sets voice', setDoc(doc(other(), 'settings/current'), { voiceGender: 'female', updatedAt: Timestamp.now() }, { merge: true }), true);
await check('unverified team sets voice', setDoc(doc(team(false), 'settings/current'), { voiceGender: 'female', updatedAt: Timestamp.now() }, { merge: true }), true);
await check('team sets female', setDoc(doc(team(), 'settings/current'), { voiceGender: 'female', updatedAt: Timestamp.now() }, { merge: true }), false);
await check('guest updates name after voice exists', setDoc(doc(guest(), 'settings/current'), { recipientName: '이주아', updatedAt: Timestamp.now() }, { merge: true }), false);
await check('guest updates home after voice exists', setDoc(doc(guest(), 'settings/current'), { homeStatus: 'home', updatedAt: Timestamp.now() }, { merge: true }), false);
await check('guest deletes voice', setDoc(doc(guest(), 'settings/current'), { voiceGender: deleteField() }, { merge: true }), true);
await check('team rejects invalid voice', setDoc(doc(team(), 'settings/current'), { voiceGender: 'other', updatedAt: Timestamp.now() }, { merge: true }), true);
await check('team deletes voice', setDoc(doc(team(), 'settings/current'), { voiceGender: deleteField() }, { merge: true }), false);

await testEnv.withSecurityRulesDisabled(async (context) => {
  const ref = doc(context.firestore(), 'settings/current');
  await deleteDoc(ref);
});
await check('guest creates settings without voice', setDoc(doc(guest(), 'settings/current'), baseSettings), false);
await testEnv.withSecurityRulesDisabled(async (context) => {
  await deleteDoc(doc(context.firestore(), 'settings/current'));
});
await check('guest creates settings with voice', setDoc(doc(guest(), 'settings/current'), { ...baseSettings, voiceGender: 'male' }), true);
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
await check('team lists schedules', getDocs(monthQuery(team())), false);
await check('team updates schedule', setDoc(doc(team(), 'visit_schedules/ok'), { title: '수정된 점검' }, { merge: true }), false);
await check('other deletes schedule', deleteDoc(doc(other(), 'visit_schedules/ok')), true);
await check('team deletes schedule', deleteDoc(doc(team(), 'visit_schedules/ok')), false);

await testEnv.withSecurityRulesDisabled(async (context) => {
  await setDoc(doc(context.firestore(), 'live/current'), { sessionId: 's1' });
  await setDoc(doc(context.firestore(), 'sessions/s1'), { status: 'ai_handling' });
  await setDoc(doc(context.firestore(), 'sessions/s1/messages/m1'), { seq: 1, role: 'visitor', text: '안녕하세요' });
});
await check('guest reads live', getDoc(doc(guest(), 'live/current')), true);
await check('team reads live', getDoc(doc(team(), 'live/current')), false);
await check('team writes live', setDoc(doc(team(), 'live/current'), { sessionId: 's2' }), true);
await check('team reads session', getDoc(doc(team(), 'sessions/s1')), false);
await check('team writes session', setDoc(doc(team(), 'sessions/s1'), { status: 'user_handling' }), true);
await check('team reads message', getDoc(doc(team(), 'sessions/s1/messages/m1')), false);
await check('team writes message', setDoc(doc(team(), 'sessions/s1/messages/m2'), { seq: 2, role: 'user', text: '네' }), true);
await check('guest creates command', setDoc(doc(guest(), 'sessions/s1/commands/guest'), { type: 'end', createdAt: Timestamp.now() }), true);
await check('team creates say', setDoc(doc(team(), 'sessions/s1/commands/say'), { type: 'say', text: '잠시만요', endAfter: false, createdAt: Timestamp.now() }), false);
await check('team creates ending say', setDoc(doc(team(), 'sessions/s1/commands/ending'), { type: 'say', text: '끝', endAfter: true, createdAt: Timestamp.now() }), true);
await check('team creates takeover', setDoc(doc(team(), 'sessions/s1/commands/take'), { type: 'takeover', createdAt: Timestamp.now() }), false);
await check('team creates end', setDoc(doc(team(), 'sessions/s1/commands/end'), { type: 'end', createdAt: Timestamp.now() }), false);
await check('team updates command', setDoc(doc(team(), 'sessions/s1/commands/say'), { status: 'done' }, { merge: true }), true);

await check('guest reads visit', getDoc(doc(guest(), 'visits/sample')), false);
await check('guest writes visit', setDoc(doc(guest(), 'visits/sample'), { result: '변경' }, { merge: true }), true);
await check('guest reads delivery', getDoc(doc(guest(), 'delivery_events/sample')), false);
await check('guest writes delivery', setDoc(doc(guest(), 'delivery_events/sample'), { status: 'changed' }, { merge: true }), true);

await testEnv.cleanup();
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('rules checks passed');
