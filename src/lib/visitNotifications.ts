import type { VisitType } from '@/types/domain';

export const DOORBELL_TITLE = '초인종이 울렸어요';
export const DOORBELL_BODY = '눌러서 현관 상황을 확인하세요.';
export const DIRECT_BODY = '직접 응대가 필요해요. 눌러서 연결하세요.';
export const PREPARING_COPY = '방문 기록을 준비 중이에요';
export const VISIT_END_BODY = '눌러서 방문 내용을 확인하세요.';
export const DELIVERY_CANDIDATE_TITLE = '현관 앞에 새 물체가 감지됐어요';
export const DELIVERY_CANDIDATE_BODY = '눌러서 문 앞 사진을 확인하세요.';

export const DIRECT_TITLES: Record<VisitType, string> = {
  delivery: '택배 방문이 있어요',
  delivery_food: '음식 배달이 왔어요',
  guest: '일반 방문자가 찾아왔어요',
  registered_mail: '등기 방문이 있어요',
  inspection: '점검 방문이 있어요',
  repair: '수리 및 설치 방문이 있어요',
  unconfirmed: '방문 목적을 확인해 주세요',
  unknown: '방문 목적을 확인해 주세요',
};

export function directResponseTitle(type: VisitType | null | undefined) {
  if (!type || type === 'unconfirmed' || type === 'unknown') return DIRECT_TITLES.unconfirmed;
  return DIRECT_TITLES[type];
}

export const VISIT_END_TITLES: Record<VisitType, string> = {
  delivery: '택배가 도착했어요',
  delivery_food: '음식 배달이 왔어요',
  guest: '방문자가 다녀갔어요',
  registered_mail: '등기 방문이 있었어요',
  inspection: '점검 방문이 있었어요',
  repair: '수리 및 설치 방문이 있었어요',
  unconfirmed: '방문 유형을 확인해 주세요',
  unknown: '방문 유형을 확인해 주세요',
};

export type NotificationKind = 'doorbell' | 'direct_response' | 'visit_end' | 'delivery_candidate';

export type NotificationTarget =
  | { collection: 'live_session'; id: string }
  | { collection: 'visits'; id: string }
  | { collection: 'delivery_events'; id: string };

export interface VisitNotification {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  sessionId: string | null;
  target: NotificationTarget;
}

export interface NotificationMemory {
  doorbellShown: Set<string>;
  doorbellOpened: Set<string>;
  directShown: Set<string>;
  endShown: Set<string>;
}

const STORAGE_KEY = 'nugo-visit-notify-v1';

function readStoredSets(): Pick<NotificationMemory, 'doorbellShown' | 'doorbellOpened' | 'directShown' | 'endShown'> | null {
  if (typeof sessionStorage === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const asSet = (value: unknown) =>
      new Set(Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []);
    return {
      doorbellShown: asSet(parsed.doorbellShown),
      doorbellOpened: asSet(parsed.doorbellOpened),
      directShown: asSet(parsed.directShown),
      endShown: asSet(parsed.endShown),
    };
  } catch {
    return null;
  }
}

export function persistNotificationMemory(memory: NotificationMemory) {
  if (typeof sessionStorage === 'undefined') return;
  sessionStorage.setItem(
    STORAGE_KEY,
    JSON.stringify({
      doorbellShown: [...memory.doorbellShown],
      doorbellOpened: [...memory.doorbellOpened],
      directShown: [...memory.directShown],
      endShown: [...memory.endShown],
    }),
  );
}

export function createNotificationMemory(): NotificationMemory {
  return readStoredSets() ?? {
    doorbellShown: new Set<string>(),
    doorbellOpened: new Set<string>(),
    directShown: new Set<string>(),
    endShown: new Set<string>(),
  };
}

export function liveSessionInProgress(status: string | null | undefined) {
  if (!status) return false;
  return status !== 'ended' && status !== 'closed';
}

export function nugoRequestedDirectResponse(status: string | null | undefined, interventionRequested: boolean) {
  return interventionRequested || status === 'awaiting_user';
}

export function doorbellNotification(sessionId: string): VisitNotification {
  return {
    id: `doorbell:${sessionId}`,
    kind: 'doorbell',
    title: DOORBELL_TITLE,
    body: DOORBELL_BODY,
    sessionId,
    target: { collection: 'live_session', id: sessionId },
  };
}

export function considerDoorbell(memory: NotificationMemory, sessionId: string | null): VisitNotification | null {
  if (!sessionId) return null;
  if (memory.doorbellShown.has(sessionId)) return null;
  memory.doorbellShown.add(sessionId);
  persistNotificationMemory(memory);
  return doorbellNotification(sessionId);
}

export function markDoorbellOpened(memory: NotificationMemory, sessionId: string | null) {
  if (!sessionId) return;
  memory.doorbellOpened.add(sessionId);
  persistNotificationMemory(memory);
}

export function considerDirectResponse(input: {
  memory: NotificationMemory;
  sessionId: string | null;
  isHome: boolean;
  inProgress: boolean;
  nugoRequestedDirect: boolean;
  visitType?: VisitType | null;
}): VisitNotification | null {
  const { memory, sessionId, isHome, inProgress, nugoRequestedDirect, visitType } = input;
  if (!sessionId || !isHome || !inProgress || !nugoRequestedDirect) return null;
  if (!memory.doorbellShown.has(sessionId)) return null;
  if (memory.doorbellOpened.has(sessionId)) return null;
  if (memory.directShown.has(sessionId)) return null;
  memory.directShown.add(sessionId);
  persistNotificationMemory(memory);
  return {
    id: `direct:${sessionId}`,
    kind: 'direct_response',
    title: directResponseTitle(visitType),
    body: DIRECT_BODY,
    sessionId,
    target: { collection: 'live_session', id: sessionId },
  };
}

export function considerVisitEnd(input: {
  memory: NotificationMemory;
  visitId: string;
  type: VisitType;
  sessionId?: string | null;
}): VisitNotification | null {
  const { memory, visitId, type, sessionId } = input;
  const endKey = `visits:${visitId}`;
  if (memory.endShown.has(endKey)) return null;
  if (sessionId && memory.doorbellShown.has(sessionId)) return null;
  memory.endShown.add(endKey);
  persistNotificationMemory(memory);
  return {
    id: endKey,
    kind: 'visit_end',
    title: VISIT_END_TITLES[type],
    body: VISIT_END_BODY,
    sessionId: sessionId ?? null,
    target: { collection: 'visits', id: visitId },
  };
}

export function considerDeliveryCandidate(input: {
  memory: NotificationMemory;
  eventId: string;
}): VisitNotification | null {
  const { memory, eventId } = input;
  const endKey = `delivery_events:${eventId}`;
  if (memory.endShown.has(endKey)) return null;
  memory.endShown.add(endKey);
  persistNotificationMemory(memory);
  return {
    id: endKey,
    kind: 'delivery_candidate',
    title: DELIVERY_CANDIDATE_TITLE,
    body: DELIVERY_CANDIDATE_BODY,
    sessionId: null,
    target: { collection: 'delivery_events', id: eventId },
  };
}

export type ClickResolution =
  | { action: 'live'; sessionId: string }
  | { action: 'visit'; visitId: string }
  | { action: 'delivery'; eventId: string }
  | { action: 'preparing'; sessionId: string };

export function resolveNotificationClick(input: {
  notification: VisitNotification;
  activeSessionId: string | null;
  activeStatus: string | null;
  matchingVisitId: string | null;
}): ClickResolution {
  const { notification, activeSessionId, activeStatus, matchingVisitId } = input;
  if (notification.target.collection === 'delivery_events') {
    return { action: 'delivery', eventId: notification.target.id };
  }
  if (notification.target.collection === 'visits') {
    return { action: 'visit', visitId: notification.target.id };
  }

  const sessionId = notification.sessionId ?? notification.target.id;
  const sameActiveSession = activeSessionId === sessionId && liveSessionInProgress(activeStatus);
  if (sameActiveSession) return { action: 'live', sessionId };
  if (matchingVisitId) return { action: 'visit', visitId: matchingVisitId };
  return { action: 'preparing', sessionId };
}

export function findVisitIdBySession(visits: { id: string; sessionId?: string | null }[], sessionId: string) {
  return visits.find((visit) => visit.sessionId === sessionId)?.id ?? null;
}
