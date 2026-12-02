import { Timestamp } from 'firebase/firestore';

import { displayNugoReply } from '../src/lib/visitCopy';
import { visitTitles } from '../src/lib/visits';
import { deriveLiveSession, mapLiveCommand, mapLiveMessage } from '../src/services/liveSession';
import { mapVisitDocument } from '../src/services/visits';

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const createdAt = Timestamp.fromDate(new Date('2026-12-02T03:00:00Z'));

const legacy = mapVisitDocument('old', {
  type: 'registered_mail',
  purposeText: '등기입니다',
  result: '부재',
  aiResponse: '',
  mediaUrl: 'gs://nugo/old.jpg',
  status: 'needs_check',
  userWasHome: false,
  createdAt,
});
assert(legacy?.type === 'registered_mail', 'legacy type');
assert(legacy?.summary === '부재', 'legacy summary');
assert(legacy?.media.uri === 'gs://nugo/old.jpg', 'legacy media');
assert(legacy?.userWasHome === false, 'legacy presence');
assert(legacy?.riskLevel === 'unusual', 'legacy risk');

const inspection = mapVisitDocument('inspect', {
  type: 'inspection',
  summary: '계량기 확인',
  homeStatus: 'away',
  photoStoragePath: null,
  durationSec: 12,
  transcript: [
    { role: 'visitor', text: '점검 왔습니다' },
    { role: 'nugo', text: '잠시만 기다려 주세요' },
  ],
  createdAt,
});
assert(inspection?.type === 'inspection', 'inspection type');
assert(visitTitles[inspection!.type] === '점검 방문', 'inspection label');
assert(inspection?.media.uri === null, 'null photo');
assert(inspection?.userWasHome === false, 'away');
assert(inspection?.media.durationSeconds === 12, 'duration');
assert(inspection?.visitorTranscript === '점검 왔습니다', 'visitor speech');
assert(inspection?.aiResponse === '잠시만 기다려 주세요', 'nugo speech');
assert(inspection?.summary === '계량기 확인', 'summary');

const emptySpeech = mapVisitDocument('empty', {
  type: 'inspection',
  photoStoragePath: null,
  transcript: [],
  createdAt,
});
assert(emptySpeech?.media.uri === null, 'empty photo');
assert(displayNugoReply(emptySpeech!) === '방문 대화 기록이 없어요.', 'empty speech');

const prefersLegacy = mapVisitDocument('both', {
  type: 'parcel',
  purposeText: '기존 목적',
  result: '기존 결과',
  summary: '새 요약',
  aiResponse: '기존 응답',
  mediaUrl: 'gs://nugo/keep.jpg',
  photoStoragePath: 'gs://nugo/new.jpg',
  userWasHome: true,
  homeStatus: 'away',
  durationSeconds: 4,
  durationSec: 9,
  createdAt,
});
assert(prefersLegacy?.type === 'delivery', 'parcel maps to delivery');
assert(prefersLegacy?.visitorTranscript === '기존 목적', 'purposeText wins');
assert(prefersLegacy?.summary === '기존 결과', 'result wins');
assert(prefersLegacy?.aiResponse === '기존 응답', 'aiResponse wins');
assert(prefersLegacy?.media.uri === 'gs://nugo/keep.jpg', 'mediaUrl wins');
assert(prefersLegacy?.userWasHome === true, 'boolean presence wins');
assert(prefersLegacy?.media.durationSeconds === 4, 'durationSeconds wins');

const unclear = mapVisitDocument('unclear', { type: 'risk_unknown', createdAt });
assert(unclear?.type === 'unconfirmed', 'unclear type');
assert(visitTitles[unclear!.type] === '유형 확인 필요', 'unclear label');
assert(unclear?.status === 'action_required', 'unclear status');
assert(unclear?.riskLevel !== 'threat', 'unclear is not threat');

const messages = [
  mapLiveMessage('b', { seq: 2, role: 'nugo', text: '안내' }),
  mapLiveMessage('a', { seq: 1, role: 'visitor', text: '안녕' }),
  mapLiveMessage('c', { seq: 3, role: 'user', text: '네' }),
].filter((item) => item !== null);
const waiting = deriveLiveSession('s', 'ai_handling', messages, [mapLiveCommand('t', { type: 'takeover' })!]);
assert(waiting?.phase === 'switching', 'takeover pending');
assert(waiting?.inputEnabled === false, 'input locked');
assert(waiting?.messages.map((item) => item.seq).join(',') === '1,2,3', 'seq order');
const direct = deriveLiveSession('s', 'user_handling', messages, [mapLiveCommand('t', { type: 'takeover', status: 'done' })!]);
assert(direct?.inputEnabled === true, 'input enabled');
assert(direct?.messages.some((item) => item.role === 'visitor') === true, 'visitor remains');
const ended = deriveLiveSession('s', 'user_handling', messages, [
  mapLiveCommand('t', { type: 'takeover', status: 'done' })!,
  mapLiveCommand('e', { type: 'end', status: 'done' })!,
]);
assert(ended === null, 'ended session clears chat');

console.log('visit and live mapping checks passed');
