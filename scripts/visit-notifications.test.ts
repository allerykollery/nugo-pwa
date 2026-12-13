import { Timestamp } from 'firebase/firestore';

import {
  considerDeliveryCandidate,
  considerDirectResponse,
  considerDoorbell,
  considerVisitEnd,
  createNotificationMemory,
  DELIVERY_CANDIDATE_TITLE,
  DIRECT_BODY,
  DIRECT_TITLES,
  directResponseTitle,
  DOORBELL_BODY,
  DOORBELL_TITLE,
  findVisitIdBySession,
  liveSessionInProgress,
  markDoorbellOpened,
  nugoRequestedDirectResponse,
  PREPARING_COPY,
  resolveNotificationClick,
  VISIT_END_TITLES,
} from '../src/lib/visitNotifications';
import { visitTitles } from '../src/lib/visits';
import { mapDeliveryEvent } from '../src/services/deliveryEvents';
import { mapVisitDocument } from '../src/services/visits';

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

const createdAt = Timestamp.fromDate(new Date('2026-12-02T03:00:00Z'));

function memory() {
  return createNotificationMemory();
}

const doorbell = considerDoorbell(memory(), 's_demo');
assert(doorbell?.title === DOORBELL_TITLE, 'doorbell title');
assert(doorbell?.body === DOORBELL_BODY, 'doorbell body');
assert(!doorbell?.title.includes('🔔') && !doorbell?.body.includes('🔔'), 'no emoji');

const once = memory();
assert(considerDoorbell(once, 's1')?.id === 'doorbell:s1', 'first doorbell');
assert(considerDoorbell(once, 's1') === null, 'doorbell once per session');
assert(considerDoorbell(once, 's2')?.id === 'doorbell:s2', 'new session doorbell');

const occupancy = memory();
considerDoorbell(occupancy, 'away-session');
assert(considerDoorbell(occupancy, 'away-session') === null, 'occupancy does not change doorbell uniqueness');

const reconnect = memory();
considerDoorbell(reconnect, 's-reconnect');
assert(considerDoorbell(reconnect, 's-reconnect') === null, 'reconnect does not reshown doorbell');

if (typeof sessionStorage === 'undefined') {
  const store: Record<string, string> = {};
  (globalThis as { sessionStorage: Storage }).sessionStorage = {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      for (const key of Object.keys(store)) delete store[key];
    },
    key: (index: number) => Object.keys(store)[index] ?? null,
    get length() {
      return Object.keys(store).length;
    },
  } as Storage;
}
const persisted = createNotificationMemory();
considerDoorbell(persisted, 's-persist');
const restored = createNotificationMemory();
assert(considerDoorbell(restored, 's-persist') === null, 'sessionStorage restore suppresses doorbell');
assert(
  considerDirectResponse({
    memory: restored,
    sessionId: 's-persist',
    isHome: true,
    inProgress: true,
    nugoRequestedDirect: true,
  }) !== null,
  'restored doorbell still allows unread direct response',
);

const directMem = memory();
considerDoorbell(directMem, 's-direct');
const direct = considerDirectResponse({
  memory: directMem,
  sessionId: 's-direct',
  isHome: true,
  inProgress: true,
  nugoRequestedDirect: true,
});
assert(direct?.title === DIRECT_TITLES.unconfirmed, 'direct title without type is unconfirmed');
assert(direct?.body === DIRECT_BODY, 'direct body');
assert(!direct?.title.includes('🔔') && !direct?.body.includes('🔔'), 'direct no emoji');
assert(
  considerDirectResponse({
    memory: directMem,
    sessionId: 's-direct',
    isHome: true,
    inProgress: true,
    nugoRequestedDirect: true,
  }) === null,
  'direct once',
);

const opened = memory();
considerDoorbell(opened, 's-opened');
markDoorbellOpened(opened, 's-opened');
assert(
  considerDirectResponse({
    memory: opened,
    sessionId: 's-opened',
    isHome: true,
    inProgress: true,
    nugoRequestedDirect: true,
  }) === null,
  'no direct if doorbell opened',
);

assert(
  considerDirectResponse({
    memory: memory(),
    sessionId: 's-away',
    isHome: false,
    inProgress: true,
    nugoRequestedDirect: true,
  }) === null,
  'no direct when away',
);

const noBell = memory();
assert(
  considerDirectResponse({
    memory: noBell,
    sessionId: 's-none',
    isHome: true,
    inProgress: true,
    nugoRequestedDirect: true,
  }) === null,
  'direct requires doorbell first',
);

const endedDirect = memory();
considerDoorbell(endedDirect, 's-ended');
assert(
  considerDirectResponse({
    memory: endedDirect,
    sessionId: 's-ended',
    isHome: true,
    inProgress: false,
    nugoRequestedDirect: true,
  }) === null,
  'no direct after visit ended',
);

const liveClick = resolveNotificationClick({
  notification: considerDoorbell(memory(), 's-live')!,
  activeSessionId: 's-live',
  activeStatus: 'ai_handling',
  matchingVisitId: null,
});
assert(liveClick.action === 'live' && liveClick.action === 'live', 'in-progress click goes live');
if (liveClick.action === 'live') assert(liveClick.sessionId === 's-live', 'live session id');

const cameraOnWrongSession = resolveNotificationClick({
  notification: considerDoorbell(memory(), 's-old')!,
  activeSessionId: 's-new',
  activeStatus: 'ai_handling',
  matchingVisitId: 'visit-old',
});
assert(cameraOnWrongSession.action === 'visit', 'do not use camera-on / other session');

const lateClick = resolveNotificationClick({
  notification: considerDoorbell(memory(), 's-late')!,
  activeSessionId: null,
  activeStatus: 'ended',
  matchingVisitId: 'visit-late',
});
assert(lateClick.action === 'visit', 'late click opens record');

const preparing = resolveNotificationClick({
  notification: considerDoorbell(memory(), 's-prep')!,
  activeSessionId: null,
  activeStatus: 'ended',
  matchingVisitId: null,
});
assert(preparing.action === 'preparing', 'wait when record still saving');
assert(PREPARING_COPY === '방문 기록을 준비 중이에요', 'preparing copy');

const doorbellVisit = memory();
considerDoorbell(doorbellVisit, 's-with-bell');
assert(
  considerVisitEnd({ memory: doorbellVisit, visitId: 'v1', type: 'delivery', sessionId: 's-with-bell' }) === null,
  'no end popup after doorbell',
);

const parcel = considerVisitEnd({ memory: memory(), visitId: 'parcel-1', type: 'delivery' });
assert(parcel?.title === '택배', 'confirmed parcel popup');
assert(parcel?.title === VISIT_END_TITLES.delivery, 'parcel uses history type mapping');

assert(considerVisitEnd({ memory: memory(), visitId: 'food-1', type: 'delivery_food' })?.title === '음식 배달이 왔어요', 'food');
assert(considerVisitEnd({ memory: memory(), visitId: 'guest-1', type: 'guest' })?.title === '일반 방문', 'guest');
assert(considerVisitEnd({ memory: memory(), visitId: 'mail-1', type: 'registered_mail' })?.title === '등기 우편', 'mail');
assert(considerVisitEnd({ memory: memory(), visitId: 'insp-1', type: 'inspection' })?.title === '점검', 'inspection');
assert(considerVisitEnd({ memory: memory(), visitId: 'install-1', type: 'installation' })?.title === '설치', 'installation');
assert(considerVisitEnd({ memory: memory(), visitId: 'repair-1', type: 'repair' })?.title === '수리', 'repair');
assert(considerVisitEnd({ memory: memory(), visitId: 'unc-1', type: 'unconfirmed' })?.title === '유형 확인 필요', 'unconfirmed');
assert(considerVisitEnd({ memory: memory(), visitId: 'unknown-1', type: 'unknown' })?.title === '방문 유형을 확인해 주세요', 'unknown end title stays');

assert(visitTitles.delivery === '택배', 'history card parcel label');
assert(visitTitles.installation === '설치', 'history card installation label');
assert(visitTitles.repair === '수리', 'history card repair label');
assert(visitTitles.inspection === '점검', 'history card inspection label');
assert(visitTitles.registered_mail === '등기 우편', 'history card mail label');
assert(visitTitles.guest === '일반 방문', 'history card guest label');
assert(visitTitles.unconfirmed === '유형 확인 필요', 'history card unconfirmed label');
assert(visitTitles.delivery_food === '음식 배달', 'history card food label stays');
assert(visitTitles.unknown === '이상 상황', 'history card unknown label stays');

const candidate = considerDeliveryCandidate({ memory: memory(), eventId: 'obj-1' });
assert(candidate?.title === DELIVERY_CANDIDATE_TITLE, 'possible_new_object title');
const candMem = memory();
considerDeliveryCandidate({ memory: candMem, eventId: 'obj-1' });
assert(considerDeliveryCandidate({ memory: candMem, eventId: 'obj-1' }) === null, 'candidate once');

assert(liveSessionInProgress('ai_handling') === true, 'ai in progress');
assert(liveSessionInProgress('awaiting_user') === true, 'awaiting in progress');
assert(liveSessionInProgress('user_handling') === true, 'user in progress');
assert(liveSessionInProgress('ended') === false, 'ended not in progress');
assert(nugoRequestedDirectResponse('awaiting_user', false) === true, 'awaiting_user is direct request');
assert(nugoRequestedDirectResponse('ai_handling', true) === true, 'interventionRequested');
assert(nugoRequestedDirectResponse('ai_handling', false) === false, 'ai only is not direct request');

const typed = memory();
considerDoorbell(typed, 's-type');
assert(considerDirectResponse({
  memory: typed,
  sessionId: 's-type',
  isHome: true,
  inProgress: true,
  nugoRequestedDirect: true,
  visitType: 'delivery',
})?.title === '택배', 'parcel live type');
const food = memory();
considerDoorbell(food, 's-food');
assert(considerDirectResponse({
  memory: food,
  sessionId: 's-food',
  isHome: true,
  inProgress: true,
  nugoRequestedDirect: true,
  visitType: 'delivery_food',
})?.title === '음식 배달이 왔어요', 'food live type');
const guest = memory();
considerDoorbell(guest, 's-guest');
assert(considerDirectResponse({
  memory: guest,
  sessionId: 's-guest',
  isHome: true,
  inProgress: true,
  nugoRequestedDirect: true,
  visitType: 'guest',
})?.title === '일반 방문', 'guest live type');
const mail = memory();
considerDoorbell(mail, 's-mail');
assert(considerDirectResponse({
  memory: mail,
  sessionId: 's-mail',
  isHome: true,
  inProgress: true,
  nugoRequestedDirect: true,
  visitType: 'registered_mail',
})?.title === '등기 우편', 'mail live type');
const insp = memory();
considerDoorbell(insp, 's-insp');
assert(considerDirectResponse({
  memory: insp,
  sessionId: 's-insp',
  isHome: true,
  inProgress: true,
  nugoRequestedDirect: true,
  visitType: 'inspection',
})?.title === '점검', 'inspection live type');
const repair = memory();
considerDoorbell(repair, 's-repair');
assert(considerDirectResponse({
  memory: repair,
  sessionId: 's-repair',
  isHome: true,
  inProgress: true,
  nugoRequestedDirect: true,
  visitType: 'repair',
})?.title === '수리', 'repair live type');
assert(directResponseTitle('installation') === '설치', 'installation live type');
assert(directResponseTitle(null) === '유형 확인 필요', 'empty type');
assert(directResponseTitle('unconfirmed') === '유형 확인 필요', 'unconfirmed type');
assert(directResponseTitle('unknown') === '방문 목적을 확인해 주세요', 'unknown direct title stays');
assert(DIRECT_BODY === '직접 응대가 필요해요. 눌러서 연결하세요.', 'direct body copy');

const skipped = memory();
considerDoorbell(skipped, 's-skip');
assert(
  considerDirectResponse({
    memory: skipped,
    sessionId: 's-skip',
    isHome: true,
    inProgress: true,
    nugoRequestedDirect: false,
    visitType: 'inspection',
  }) === null,
  'direct only when NUGO requested',
);

const directClickLive = resolveNotificationClick({
  notification: considerDirectResponse({
    memory: (() => {
      const item = memory();
      considerDoorbell(item, 's-click');
      return item;
    })(),
    sessionId: 's-click',
    isHome: true,
    inProgress: true,
    nugoRequestedDirect: true,
    visitType: 'guest',
  })!,
  activeSessionId: 's-click',
  activeStatus: 'awaiting_user',
  matchingVisitId: null,
});
assert(directClickLive.action === 'live', 'direct click in progress goes live');

const directClickEnded = resolveNotificationClick({
  notification: considerDirectResponse({
    memory: (() => {
      const item = memory();
      considerDoorbell(item, 's-click-end');
      return item;
    })(),
    sessionId: 's-click-end',
    isHome: true,
    inProgress: true,
    nugoRequestedDirect: true,
    visitType: 'guest',
  })!,
  activeSessionId: null,
  activeStatus: 'ended',
  matchingVisitId: 'visit-direct',
});
assert(directClickEnded.action === 'visit', 'direct click after end opens record');

const mappedParcel = mapVisitDocument('p1', { type: 'parcel', createdAt });
assert(mappedParcel?.type === 'delivery', 'parcel maps like history cards');
const mappedInstall = mapVisitDocument('r1', { type: 'installation', createdAt });
assert(mappedInstall?.type === 'installation', 'installation stays installation');
assert(visitTitles[mappedInstall!.type] === '설치', 'installation card label');
const mappedRepairOnly = mapVisitDocument('r2', { type: 'repair', createdAt });
assert(mappedRepairOnly?.type === 'repair', 'repair stays repair');
const mappedCombined = mapVisitDocument('r3', { type: 'repair_and_installation', createdAt });
assert(mappedCombined?.type === 'unconfirmed', 'repair_and_installation without a purpose stays unconfirmed');
assert(visitTitles[mappedCombined!.type] === '유형 확인 필요', 'combined card label');
const mappedFood = mapVisitDocument('food', { type: 'food_delivery', createdAt });
assert(mappedFood?.type === 'delivery_food' && visitTitles[mappedFood.type] === '음식 배달', 'food display stays');
const mappedUnknown = mapVisitDocument('odd', { type: 'unknown', createdAt });
assert(mappedUnknown?.type === 'unknown' && visitTitles[mappedUnknown.type] === '이상 상황', 'unknown display stays');
const mappedSession = mapVisitDocument('v-s', { type: 'guest', sessionId: 's_abc', createdAt });
assert(mappedSession?.sessionId === 's_abc', 'sessionId preserved');
assert(findVisitIdBySession([mappedSession!], 's_abc') === 'v-s', 'find by session');

const delivery = mapDeliveryEvent('20261202_134933_894914', {
  started_at: '2026-12-02T13:49:33',
  status: 'possible_new_object',
  new_object_candidate: true,
});
assert(delivery?.status === 'possible_new_object', 'candidate event');

console.log('visit notification checks passed');
