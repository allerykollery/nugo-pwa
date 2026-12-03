import { Timestamp } from 'firebase/firestore';

import { parseSeoulSlot, seoulClockToHm, seoulHm } from '../src/lib/seoulTime';
import { mapSchedule, scheduleTypeLabels, type ScheduleType } from '../src/services/schedules';

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const startAt = Timestamp.fromDate(new Date('2026-12-24T00:00:00Z'));
const endAt = Timestamp.fromDate(new Date('2026-12-24T01:00:00Z'));
const types: ScheduleType[] = ['parcel', 'repair', 'inspection', 'installation', 'other'];

for (const type of types) {
  const schedule = mapSchedule(type, { title: `${scheduleTypeLabels[type]} 일정`, type, startAt, endAt });
  assert(schedule?.type === type, `${type} schedule should remain readable`);
  assert(scheduleTypeLabels[type].length > 0, `${type} schedule should have a label`);
}

assert(scheduleTypeLabels.parcel === '택배', 'parcel should display as 택배');

const midnight = seoulClockToHm({ period: 'am', hour: 12, minute: 0 });
const noon = seoulClockToHm({ period: 'pm', hour: 12, minute: 0 });
assert(midnight === '00:00', `오전 12시는 00:00이어야 합니다: ${midnight}`);
assert(noon === '12:00', `오후 12시는 12:00이어야 합니다: ${noon}`);

const midnightDate = parseSeoulSlot('2026-12-24', midnight);
const noonDate = parseSeoulSlot('2026-12-24', noon);
assert(midnightDate?.toISOString() === '2026-12-23T15:00:00.000Z', `자정 변환 오류: ${midnightDate?.toISOString()}`);
assert(noonDate?.toISOString() === '2026-12-24T03:00:00.000Z', `정오 변환 오류: ${noonDate?.toISOString()}`);
assert(seoulHm(midnightDate!) === '00:00', '자정 저장값을 서울 시간으로 다시 읽을 수 있어야 합니다');
assert(seoulHm(noonDate!) === '12:00', '정오 저장값을 서울 시간으로 다시 읽을 수 있어야 합니다');

console.log('schedule checks passed');
