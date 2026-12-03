import { readFileSync } from 'node:fs';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { getBytes, ref, uploadBytes } from 'firebase/storage';

const TEAM = 'rladbstjrladbstj@naver.com';
const FRIEND = 'joowon010905@gmail.com';
const OTHER = 'other@example.com';
const rules = readFileSync(
  process.env.STORAGE_RULES_PATH || new URL('../storage.rules', import.meta.url),
  'utf8',
);

const testEnv = await initializeTestEnvironment({
  projectId: 'nugo-storage-rules-test',
  storage: { rules },
});

const storageFor = (uid, email, verified = true) =>
  testEnv.authenticatedContext(uid, { email, email_verified: verified }).storage();
const team = () => storageFor('team', TEAM);
const friend = () => storageFor('friend', FRIEND);
const other = () => storageFor('other', OTHER);
const unverified = () => storageFor('unverified', TEAM, false);
const guest = () => testEnv.unauthenticatedContext().storage();
const objectPath = 'visits/sample.jpg';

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
  await uploadBytes(ref(context.storage(), objectPath), new Uint8Array([1, 2, 3]));
});

await check('team reads visit photo', getBytes(ref(team(), objectPath)), false);
await check('friend reads visit photo', getBytes(ref(friend(), objectPath)), false);
await check('guest cannot read visit photo', getBytes(ref(guest(), objectPath)), true);
await check('other account cannot read visit photo', getBytes(ref(other(), objectPath)), true);
await check('unverified team account cannot read visit photo', getBytes(ref(unverified(), objectPath)), true);

await check(
  'team client cannot upload',
  uploadBytes(ref(team(), 'delivery_events/new.jpg'), new Uint8Array([4])),
  true,
);
await check(
  'friend client cannot upload',
  uploadBytes(ref(friend(), 'delivery_events/new.jpg'), new Uint8Array([4])),
  true,
);

await testEnv.cleanup();
if (failures.length) {
  console.error(failures.join('\n'));
  process.exit(1);
}
console.log('storage rules checks passed');
