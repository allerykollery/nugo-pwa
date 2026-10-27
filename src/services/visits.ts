import {
  collection,
  onSnapshot,
  orderBy,
  query,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';

import { getFirebaseDb } from '@/services/firebase';
import type { Visit, VisitRiskLevel, VisitStatus, VisitType } from '@/types/domain';

const visitTypes = new Set<VisitType>(['registered_mail', 'delivery', 'delivery_food', 'guest', 'unknown']);

function toIso(value: unknown) {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  ) {
    const date = (value as { toDate: () => Date }).toDate();
    if (date instanceof Date && !Number.isNaN(date.getTime())) return date.toISOString();
  }
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) return new Date(value).toISOString();
  return null;
}

export function mapVisitDocument(id: string, data: Record<string, unknown>): Visit | null {
  const createdAt = toIso(data.createdAt);
  if (!createdAt) return null;

  const rawType = typeof data.type === 'string' ? data.type : 'unknown';
  const type: VisitType = visitTypes.has(rawType as VisitType) ? (rawType as VisitType) : 'unknown';
  const purposeText = typeof data.purposeText === 'string' ? data.purposeText : '';
  const result = typeof data.result === 'string' ? data.result : '';
  const aiResponse =
    typeof data.aiResponse === 'string' && data.aiResponse.trim().length > 0
      ? data.aiResponse
      : 'AI 응답 기록 없음';
  const mediaUrl = typeof data.mediaUrl === 'string' && data.mediaUrl.length > 0 ? data.mediaUrl : null;
  const mediaType = data.mediaType === 'video' ? 'video' : 'photo';

  let status: VisitStatus = 'action_required';
  let riskLevel: VisitRiskLevel = 'normal';
  if (data.status === 'ai_completed') status = 'completed';
  if (data.status === 'needs_check') riskLevel = 'unusual';

  return {
    id,
    type,
    visitorTranscript: purposeText,
    recipientName: null,
    recipientMatched: data.recipientMatched === true,
    aiResponse,
    summary: result,
    requiresAction: data.status !== 'ai_completed',
    createdAt,
    status,
    riskLevel,
    ...(typeof data.userWasHome === 'boolean' ? { userWasHome: data.userWasHome } : {}),
    media: {
      type: mediaType,
      uri: mediaUrl,
      capturedAt: createdAt,
      ...(typeof data.durationSeconds === 'number' ? { durationSeconds: data.durationSeconds } : {}),
    },
  };
}

export function subscribeVisits(
  onData: (visits: Visit[]) => void,
  onError: () => void,
  onAdded?: (visit: Visit) => void,
): Unsubscribe {
  const knownIds = new Set<string>();
  const startedAt = Date.now();

  return onSnapshot(
    query(collection(getFirebaseDb(), 'visits'), orderBy('createdAt', 'desc')),
    (snapshot) => {
      const visits = snapshot.docs.flatMap((item) => {
        const visit = mapVisitDocument(item.id, item.data() as Record<string, unknown>);
        return visit ? [visit] : [];
      });
      onData(visits);

      const withinGrace = Date.now() - startedAt < 2500;
      for (const change of snapshot.docChanges()) {
        if (change.type !== 'added' || knownIds.has(change.doc.id)) continue;
        knownIds.add(change.doc.id);
        if (withinGrace) continue;
        const visit = mapVisitDocument(change.doc.id, change.doc.data() as Record<string, unknown>);
        if (visit) onAdded?.(visit);
      }
    },
    () => onError(),
  );
}
