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

const visitTypes = new Set<VisitType>([
  'registered_mail',
  'delivery',
  'delivery_food',
  'guest',
  'inspection',
  'installation',
  'repair',
  'unconfirmed',
  'unknown',
]);

const v2TypeMap: Record<string, VisitType> = {
  registered_mail: 'registered_mail',
  parcel: 'delivery',
  food_delivery: 'delivery_food',
  inspection: 'inspection',
  repair: 'repair',
  installation: 'installation',
  repair_and_installation: 'unconfirmed',
  unclassified: 'unconfirmed',
  general: 'guest',
  risk_unknown: 'unconfirmed',
  unclear: 'unconfirmed',
};

const confirmationTypes = new Set(['risk_unknown', 'unclear', 'repair_and_installation', 'unclassified']);

function readType(value: unknown): { type: VisitType; needsConfirmation: boolean } {
  if (typeof value !== 'string' || value.length === 0) return { type: 'unknown', needsConfirmation: false };
  if (v2TypeMap[value]) return { type: v2TypeMap[value], needsConfirmation: confirmationTypes.has(value) };
  if (visitTypes.has(value as VisitType)) return { type: value as VisitType, needsConfirmation: false };
  return { type: 'unconfirmed', needsConfirmation: true };
}

export function mapVisitType(value: unknown): VisitType {
  return readType(value).type;
}

type ServicePurpose = 'installation' | 'inspection' | 'repair';

function servicePurposes(text: string): ServicePurpose[] {
  const found: ServicePurpose[] = [];
  if (text.includes('설치')) found.push('installation');
  if (text.includes('점검') || text.includes('확인하러') || text.includes('상태를 확인')) found.push('inspection');
  if (text.includes('수리')) found.push('repair');
  return found;
}

function transcriptLines(data: Record<string, unknown>, roles: readonly string[]) {
  if (!Array.isArray(data.transcript)) return [];
  return data.transcript.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const record = item as Record<string, unknown>;
    const role = record.role ?? record.speaker;
    if (typeof role !== 'string' || !roles.includes(role)) return [];
    const text = readText(record.text).trim();
    return text ? [text] : [];
  });
}

function purposeEvidence(data: Record<string, unknown>) {
  return [
    readText(data.purposeText),
    readText(data.summary),
    readText(data.result),
    readText(data.aiResponse),
    ...transcriptLines(data, ['visitor', 'nugo']),
  ].join('\n');
}

function soleServicePurpose(text: string): ServicePurpose | 'conflict' | null {
  const found = [...new Set(servicePurposes(text))];
  if (found.length > 1) return 'conflict';
  return found[0] ?? null;
}

function resolveDisplayedType(data: Record<string, unknown>): { type: VisitType; needsConfirmation: boolean } {
  const metadata = readType(data.type);
  const purpose = soleServicePurpose(purposeEvidence(data));
  if (purpose === 'conflict') return { type: 'unconfirmed', needsConfirmation: true };
  if (purpose) return { type: purpose, needsConfirmation: false };
  return metadata;
}

function readText(value: unknown) {
  return typeof value === 'string' ? value : '';
}

function nugoSpeech(data: Record<string, unknown>) {
  const existing = readText(data.aiResponse);
  if (existing.trim()) return { text: existing, speechRecorded: undefined };
  if (!('transcript' in data)) return { text: '', speechRecorded: undefined };
  const transcript = data.transcript;
  if (!Array.isArray(transcript)) return { text: '', speechRecorded: false };
  const lines = transcript.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const record = item as Record<string, unknown>;
    const role = record.role ?? record.speaker;
    const text = readText(record.text);
    return role === 'nugo' && text.trim() ? [text.trim()] : [];
  });
  return { text: lines.join('\n'), speechRecorded: lines.length > 0 };
}

function visitorSpeech(data: Record<string, unknown>, fallback: string) {
  if (fallback.trim()) return fallback;
  if (!Array.isArray(data.transcript)) return fallback;
  const lines = data.transcript.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];
    const record = item as Record<string, unknown>;
    const role = record.role ?? record.speaker;
    const text = readText(record.text);
    return role === 'visitor' && text.trim() ? [text.trim()] : [];
  });
  return lines.join('\n');
}

function readMedia(data: Record<string, unknown>) {
  if (typeof data.mediaUrl === 'string' && data.mediaUrl.length > 0) return data.mediaUrl;
  if (typeof data.photoStoragePath === 'string' && data.photoStoragePath.length > 0) return data.photoStoragePath;
  return null;
}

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

  const parsedType = resolveDisplayedType(data);
  const purposeText = visitorSpeech(data, readText(data.purposeText));
  const result = readText(data.result).trim() ? readText(data.result) : readText(data.summary);
  const speech = nugoSpeech(data);
  const mediaUrl = readMedia(data);
  const mediaType = data.mediaType === 'video' ? 'video' : 'photo';
  const duration = typeof data.durationSeconds === 'number' ? data.durationSeconds : typeof data.durationSec === 'number' ? data.durationSec : undefined;
  const sessionId = typeof data.sessionId === 'string' && data.sessionId.trim() ? data.sessionId.trim() : undefined;

  let status: VisitStatus = 'action_required';
  let riskLevel: VisitRiskLevel = parsedType.needsConfirmation ? 'unusual' : 'normal';
  if (data.status === 'ai_completed') status = 'completed';
  else if (data.status === 'needs_check') riskLevel = 'unusual';
  else if (typeof data.requiresAction === 'boolean') status = data.requiresAction ? 'action_required' : 'completed';
  if (parsedType.needsConfirmation) {
    status = 'action_required';
    riskLevel = 'unusual';
  }

  const userWasHome = typeof data.userWasHome === 'boolean'
    ? data.userWasHome
    : data.homeStatus === 'home'
      ? true
      : data.homeStatus === 'away'
        ? false
        : undefined;

  return {
    id,
    type: parsedType.type,
    visitorTranscript: purposeText,
    recipientName: null,
    recipientMatched: data.recipientMatched === true,
    aiResponse: speech.text,
    ...(speech.speechRecorded !== undefined ? { speechRecorded: speech.speechRecorded } : {}),
    summary: result,
    requiresAction: status !== 'completed',
    createdAt,
    status,
    riskLevel,
    ...(userWasHome !== undefined ? { userWasHome } : {}),
    ...(sessionId ? { sessionId } : {}),
    ...(data.interventionRequested === true ? { interventionRequested: true } : {}),
    media: {
      type: mediaType,
      uri: mediaUrl,
      capturedAt: createdAt,
      ...(duration !== undefined ? { durationSeconds: duration } : {}),
    },
  };
}

export function subscribeVisits(
  onData: (visits: Visit[]) => void,
  onError: () => void,
  onAdded?: (visit: Visit) => void,
): Unsubscribe {
  const knownIds = new Set<string>();
  let primed = false;

  return onSnapshot(
    query(collection(getFirebaseDb(), 'visits'), orderBy('createdAt', 'desc')),
    (snapshot) => {
      const visits = snapshot.docs.flatMap((item) => {
        const visit = mapVisitDocument(item.id, item.data() as Record<string, unknown>);
        return visit ? [visit] : [];
      });
      onData(visits);

      if (!primed) {
        for (const visit of visits) knownIds.add(visit.id);
        if (!snapshot.metadata.fromCache) primed = true;
        return;
      }

      for (const change of snapshot.docChanges()) {
        if (change.type !== 'added' || knownIds.has(change.doc.id)) continue;
        knownIds.add(change.doc.id);
        const visit = mapVisitDocument(change.doc.id, change.doc.data() as Record<string, unknown>);
        if (visit) onAdded?.(visit);
      }
    },
    () => onError(),
  );
}
