import { Timestamp } from 'firebase/firestore';

import {
  END_BUTTON,
  ENDED_COPY,
  ENDING_COPY,
  HINT_CUSTOM,
  HINT_EDIT,
  HINT_PRESET,
  NUGO_HANDLING,
  SEND_BUTTON,
  SEND_FAIL_COPY,
  SENDING_COPY,
  SENT_COPY,
  SWITCHING_COPY,
  liveSaySource,
  phraseStatusCopy,
  shouldBlockPhraseResend,
} from '../src/lib/liveAssistCopy';
import { LIVE_ASSIST_DEMO_SESSION_ID, liveAssistDemoSession } from '../src/lib/liveAssistDemo';
import { aspectRatioValue, testPatternSize } from '../src/lib/videoAspect';
import { SPEAKER_NUGO, SPEAKER_USER, SPEAKER_VISITOR, speakerName } from '../src/lib/speakers';
import { displayNugoReply } from '../src/lib/visitCopy';
import { formatClock, formatDayLabel, formatVisitTime, visitTitles } from '../src/lib/visits';
import { seoulToday, seoulYmd } from '../src/lib/seoulTime';
import { mapDeliveryEvent } from '../src/services/deliveryEvents';
import { deriveLiveSession, liveCommandFields, mapLiveCommand, mapLiveMessage, mapSpeakingRole } from '../src/services/liveSession';
import { mapVisitDocument, mapVisitType } from '../src/services/visits';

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

const piMessages = [
  mapLiveMessage('0001', { text: '누구세요?', seq: 1, speaker: 'nugo', source: 'tts_fixed' }),
  mapLiveMessage('0002', { text: '도시가스 안전점검 나왔습니다', seq: 2, speaker: 'visitor', source: 'stt' }),
  mapLiveMessage('0003', { text: '아, 잠시만 기다려 주세요.', seq: 3, speaker: 'nugo', source: 'tts_fixed' }),
  mapLiveMessage('0004', { text: '네 기다릴게요', seq: 4, speaker: 'visitor', source: 'stt' }),
  mapLiveMessage('0005', { text: '잠시만요', seq: 5, speaker: 'user', source: 'user_preset', commandId: 'bd65a1a9-8c0c-4c97-9c2e-73473ad978b7' }),
].filter((item) => item !== null);
assert(piMessages.map((item) => `${item.seq}:${item.role}`).join(',') === '1:nugo,2:visitor,3:nugo,4:visitor,5:user', 'speaker order');
assert(piMessages.filter((item) => item.role === 'visitor').length === 2, 'visitor bubbles');
assert(piMessages.filter((item) => item.role === 'user').length === 1, 'user bubble');
assert(mapLiveMessage('role-only', { seq: 1, role: 'visitor', text: '안녕' }) === null, 'role is not speaker');

const resumed = deriveLiveSession('s_20261202_233237_y5b5', 'user_handling', piMessages, [
  mapLiveCommand('5d61a3b3-2412-4585-80c1-022840ce9a20', { type: 'takeover', status: 'done', error: null, errorCode: null })!,
]);
assert(resumed?.inputEnabled === true, 'refresh keeps input');
assert(resumed?.messages.some((item) => item.role === 'visitor' && item.text === '도시가스 안전점검 나왔습니다') === true, 'visitor remains');
assert(resumed?.messages.some((item) => item.role === 'user' && item.text === '잠시만요') === true, 'user remains');
const endedSample = deriveLiveSession('s_20261202_233237_y5b5', 'ended', piMessages, [
  mapLiveCommand('27fbb595-6540-439a-908f-44748c582a26', { type: 'end', status: 'done' })!,
]);
assert(endedSample?.phase === 'ended', 'ended sample keeps session for end copy');
assert(endedSample?.inputEnabled === false, 'ended input off');
assert(JSON.stringify(liveCommandFields({ type: 'takeover' })) === JSON.stringify({ type: 'takeover', status: 'pending' }), 'takeover payload');
assert(JSON.stringify(liveCommandFields({ type: 'end' })) === JSON.stringify({ type: 'end', status: 'pending' }), 'end payload');
assert(SWITCHING_COPY === '직접 응대로 전환 중…', 'switching copy');
assert(ENDING_COPY === '응대 종료 중…', 'ending copy');
assert(ENDED_COPY === '응대가 종료됐어요', 'ended copy');
assert(END_BUTTON === '응대 종료', 'end button');
assert(NUGO_HANDLING === '누고가 응대 중이에요', 'nugo handling copy');
assert(SENDING_COPY === '보내는 중…', 'sending copy');
assert(SENT_COPY === '송출 완료', 'sent copy');
assert(SEND_FAIL_COPY === '보내지 못했어요', 'send fail copy');
assert(SEND_BUTTON === '이 문구 보내기', 'send button');
assert(HINT_PRESET.includes('바로 읽어요'), 'preset hint');
assert(HINT_EDIT.includes('이번 응대에만'), 'edit hint');
assert(HINT_CUSTOM.includes('읽어줘요'), 'custom hint');
assert(liveSaySource('잠시만요', '잠시만요') === 'preset', 'unedited preset path');
assert(liveSaySource('잠시만요', '조금만 기다려 주세요') === 'custom', 'edited custom path');
assert(liveSaySource(null, '직접 입력') === 'custom', 'typed custom path');
assert(shouldBlockPhraseResend('sending') === true, 'block while sending');
assert(shouldBlockPhraseResend('done') === false, 'allow resend after success');
assert(shouldBlockPhraseResend('failed') === false, 'retry after failure');
assert(phraseStatusCopy('sending') === SENDING_COPY, 'sending copy under cards');
assert(phraseStatusCopy('done') === null, 'no sent copy under cards');
assert(speakerName('visitor') === SPEAKER_VISITOR, 'visitor label');
assert(speakerName('nugo') === SPEAKER_NUGO, 'nugo label');
assert(speakerName('user') === SPEAKER_USER, 'user label');
assert(mapSpeakingRole({ speaking: 'visitor' }) === 'visitor', 'speaking visitor');
assert(mapSpeakingRole({ currentSpeaker: 'nugo' }) === 'nugo', 'speaking nugo');
assert(mapSpeakingRole({ turn: true }) === null, 'ignore non-role turn');
assert(mapSpeakingRole({}) === null, 'missing speaking');
assert(mapVisitType('parcel') === 'delivery', 'live type parcel');
assert(mapVisitType('food_delivery') === 'delivery_food', 'live type food');
assert(mapVisitType('general') === 'guest', 'live type general');
assert(mapVisitType('') === 'unknown', 'empty type');
assert(mapVisitType(undefined) === 'unknown', 'missing type');
assert(
  JSON.stringify(liveCommandFields({ type: 'say', text: '잠시만요', textSource: 'preset' })) ===
    JSON.stringify({ type: 'say', text: '잠시만요', textSource: 'preset', endAfter: false, status: 'pending' }),
  'preset say payload',
);
assert(
  JSON.stringify(liveCommandFields({ type: 'say', text: '직접 입력', textSource: 'custom' })) ===
    JSON.stringify({ type: 'say', text: '직접 입력', textSource: 'custom', endAfter: false, status: 'pending' }),
  'custom say payload',
);

const visit = mapVisitDocument('godOufaHciv387Fgy2uT', {
  userResponded: true,
  transcript: [
    { text: '누구세요?', speaker: 'nugo' },
    { text: '도시가스 안전점검 나왔습니다', speaker: 'visitor' },
    { text: '아, 잠시만 기다려 주세요.', speaker: 'nugo' },
    { text: '네 기다릴게요', speaker: 'visitor' },
    { text: '잠시만요', speaker: 'user' },
  ],
  handledBy: 'user',
  recipientMatched: false,
  durationSec: 52.4,
  requiresAction: true,
  createdAt: '2026-12-02T14:33:29.951000+00:00',
  summary: '도시가스 안전점검 나왔습니다 / 사용자 직접 응대',
  type: 'inspection',
  voiceGender: 'male',
  category: 'reservation_service',
  retryCount: 0,
  interventionRequested: true,
  sessionId: 's_20261202_233237_y5b5',
  purposeText: '도시가스 안전점검 나왔습니다',
  homeStatus: 'home',
});
assert(visit?.type === 'inspection', 'sample inspection');
assert(visitTitles[visit!.type] === '점검 방문', 'sample label');
assert(visit?.visitorTranscript === '도시가스 안전점검 나왔습니다', 'sample visitor');
assert(visit?.aiResponse === '누구세요?\n아, 잠시만 기다려 주세요.', 'sample nugo speech');
assert(visit?.userWasHome === true, 'sample home');
assert(visit?.media.uri === null, 'sample has no photo');
assert(visit?.media.durationSeconds === 52.4, 'sample duration');
assert(visit?.summary === '도시가스 안전점검 나왔습니다 / 사용자 직접 응대', 'sample summary');

const messages = [
  mapLiveMessage('b', { seq: 2, speaker: 'nugo', text: '안내' }),
  mapLiveMessage('a', { seq: 1, speaker: 'visitor', text: '안녕' }),
  mapLiveMessage('c', { seq: 3, speaker: 'user', text: '네' }),
].filter((item) => item !== null);
const waiting = deriveLiveSession('s', 'ai_handling', messages, [mapLiveCommand('t', { type: 'takeover' })!]);
assert(waiting?.phase === 'switching', 'takeover pending');
assert(waiting?.inputEnabled === false, 'input locked');
assert(waiting?.messages.map((item) => item.seq).join(',') === '1,2,3', 'seq order');
const direct = deriveLiveSession('s', 'user_handling', messages, []);
assert(direct?.inputEnabled === true, 'input enabled from session status');
assert(direct?.messages.some((item) => item.role === 'visitor') === true, 'visitor remains');
const ended = deriveLiveSession('s', 'user_handling', messages, [
  mapLiveCommand('t', { type: 'takeover', status: 'done' })!,
  mapLiveCommand('e', { type: 'end', status: 'done' })!,
]);
assert(ended?.phase === 'ended', 'ended session shows ended phase');
assert(ended?.inputEnabled === false, 'ended session locks input');
const switchingCopy = deriveLiveSession('s', 'awaiting_user', messages, [mapLiveCommand('t', { type: 'takeover', status: 'pending' })!]);
assert(switchingCopy?.phase === 'switching', 'pending takeover is switching');
assert(switchingCopy?.inputEnabled === false, 'response locked until user_handling');
const waitingUser = deriveLiveSession('s', 'awaiting_user', messages, []);
assert(waitingUser?.inputEnabled === false, 'awaiting_user is not user_handling');
const preview = liveAssistDemoSession('ai_handling');
assert(preview.id === LIVE_ASSIST_DEMO_SESSION_ID, 'preview session id');
assert(preview.phase === 'ai', 'preview starts as nugo handling');
assert(preview.messages.some((item) => item.text.includes('도시가스')) === true, 'preview visitor line');
assert(preview.messages.length >= 8, 'preview has a long thread');
assert(preview.speakingRole === null, 'live speaking starts empty');
assert(aspectRatioValue('16:9') === 16 / 9, '16:9 ratio');
assert(aspectRatioValue('4:3') === 4 / 3, '4:3 ratio');
assert(testPatternSize('16:9').width / testPatternSize('16:9').height === 16 / 9, '16:9 test source');
assert(testPatternSize('4:3').width / testPatternSize('4:3').height === 4 / 3, '4:3 test source');
assert(JSON.stringify(liveCommandFields({ type: 'end' })).includes('"status":"pending"'), 'end command is pending');

const inspectionAt = '2026-12-02T14:33:29.951Z';
assert(formatClock(inspectionAt) === '23:33', `clock ${formatClock(inspectionAt)}`);
assert(formatVisitTime(inspectionAt, true).endsWith('23:33'), formatVisitTime(inspectionAt, true));
assert(seoulYmd(new Date(inspectionAt)) === '2026-12-02', 'inspection seoul date');
assert(formatDayLabel(inspectionAt) === (seoulToday() === '2026-12-02' ? '오늘' : '12월 2일'), formatDayLabel(inspectionAt));
const seoulMidnight = '2026-12-02T15:00:00.000Z';
assert(formatClock(seoulMidnight) === '00:00', `midnight ${formatClock(seoulMidnight)}`);
assert(seoulYmd(new Date(seoulMidnight)) === '2026-12-03', 'seoul midnight date');
assert(formatDayLabel(seoulMidnight) === (seoulToday() === '2026-12-03' ? '오늘' : '12월 3일'), formatDayLabel(seoulMidnight));
const delivery = mapDeliveryEvent('20261202_134933_894914', {
  started_at: '2026-12-02T13:49:33',
  status: 'possible_new_object',
  new_object_candidate: true,
});
assert(delivery?.startedAt === '2026-12-02T13:49:33.000Z', delivery?.startedAt ?? 'missing delivery');
assert(formatClock(delivery!.startedAt) === '22:49', `delivery clock ${formatClock(delivery!.startedAt)}`);

console.log('visit and live mapping checks passed');
