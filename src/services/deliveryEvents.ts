import { collection, onSnapshot, type Unsubscribe } from 'firebase/firestore';
import { getBlob, getStorage, ref, type StorageReference } from 'firebase/storage';

import { getFirebaseApp, getFirebaseDb, getFirebaseStorage } from '@/services/firebase';
import type { DeliveryEvent, DeliveryEventStatus } from '@/types/delivery';

function asString(value: unknown) {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function fileName(path: string) {
  const parts = path.split(/[/\\]/);
  return parts.at(-1) ?? '';
}

function isRemoteMediaRef(value: string) {
  return value.startsWith('gs://') || value.startsWith('https://') || value.startsWith('http://');
}

function afterPhotoStorageRef(afterPhoto: string | null, storagePaths: unknown) {
  if (!storagePaths || typeof storagePaths !== 'object') return null;
  const map = storagePaths as Record<string, unknown>;
  const afterName = afterPhoto ? fileName(afterPhoto) : '';
  const named = afterName ? map[afterName] : null;
  if (typeof named === 'string' && isRemoteMediaRef(named)) return named;
  const keyed = map.after_photo ?? map.afterPhoto;
  if (typeof keyed === 'string' && isRemoteMediaRef(keyed)) return keyed;
  for (const [key, value] of Object.entries(map)) {
    if (typeof value !== 'string' || !isRemoteMediaRef(value)) continue;
    if (key.includes('_after.') || key.includes('after_photo') || value.includes('_after.')) return value;
  }
  return null;
}

function toIso(value: unknown) {
  if (typeof value !== 'string') return null;
  const zoned = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value) ? value : `${value}Z`;
  const time = Date.parse(zoned);
  if (Number.isNaN(time)) return null;
  return new Date(time).toISOString();
}

export function isVisibleDeliveryEvent(event: DeliveryEvent) {
  return event.status === 'possible_new_object' && event.newObjectCandidate;
}

export function mapDeliveryEvent(id: string, data: Record<string, unknown>): DeliveryEvent | null {
  const eventId = asString(data.event_id) ?? id;
  const startedAt = toIso(data.started_at);
  if (!startedAt) return null;

  const status: DeliveryEventStatus =
    data.status === 'no_persistent_scene_change' ? 'no_persistent_scene_change' : 'possible_new_object';
  const afterPhotoLocalPath = asString(data.after_photo);

  return {
    eventId,
    startedAt,
    endedAt: toIso(data.ended_at),
    afterPhotoLocalPath,
    afterPhotoGsUrl: afterPhotoStorageRef(afterPhotoLocalPath, data.storage_paths),
    newObjectCandidate: data.new_object_candidate === true,
    status,
    uploadedToStorage: data.uploaded_to_storage === true,
    uploadCompletedAt: toIso(data.upload_completed_at),
  };
}

export function subscribeDeliveryEvents(
  onData: (events: DeliveryEvent[]) => void,
  onError: () => void,
  onNewlyQualifying?: (event: DeliveryEvent) => void,
): Unsubscribe {
  const previouslyQualifying = new Map<string, boolean>();
  let primed = false;

  return onSnapshot(
    collection(getFirebaseDb(), 'delivery_events'),
    (snapshot) => {
      const events = snapshot.docs.flatMap((item) => {
        const event = mapDeliveryEvent(item.id, item.data() as Record<string, unknown>);
        return event ? [event] : [];
      });
      onData(events);

      if (!primed) {
        for (const event of events) {
          previouslyQualifying.set(event.eventId, isVisibleDeliveryEvent(event));
        }
        if (!snapshot.metadata.fromCache) primed = true;
        return;
      }

      for (const change of snapshot.docChanges()) {
        if (change.type === 'removed') {
          const removed = mapDeliveryEvent(change.doc.id, change.doc.data() as Record<string, unknown>);
          if (removed) previouslyQualifying.set(removed.eventId, false);
          continue;
        }
        const event = mapDeliveryEvent(change.doc.id, change.doc.data() as Record<string, unknown>);
        if (!event) continue;
        const nowQualifies = isVisibleDeliveryEvent(event);
        const wasQualifying = previouslyQualifying.get(event.eventId) === true;
        previouslyQualifying.set(event.eventId, nowQualifies);
        if (nowQualifies && !wasQualifying) onNewlyQualifying?.(event);
      }
    },
    () => onError(),
  );
}

function storageRefFromSource(pathOrUrl: string): StorageReference {
  const source = pathOrUrl.trim();
  if (!source) throw new Error('사진 경로가 비어 있어요.');

  if (source.startsWith('gs://')) return ref(getFirebaseStorage(), source);

  if (/^https?:\/\//i.test(source)) {
    const url = new URL(source);
    const firebaseMatch = url.pathname.match(/^\/v0\/b\/([^/]+)\/o\/(.+)$/);
    if (url.hostname === 'firebasestorage.googleapis.com' && firebaseMatch) {
      const [, bucket, encodedPath] = firebaseMatch;
      return ref(getStorage(getFirebaseApp(), `gs://${bucket}`), decodeURIComponent(encodedPath));
    }

    if (url.hostname === 'storage.googleapis.com') {
      const [, bucket, ...pathParts] = url.pathname.split('/');
      if (bucket && pathParts.length > 0) {
        return ref(
          getStorage(getFirebaseApp(), `gs://${bucket}`),
          decodeURIComponent(pathParts.join('/')),
        );
      }
    }

    throw new Error('인증된 Firebase Storage 사진 주소가 아니에요.');
  }

  return ref(getFirebaseStorage(), source.replace(/^\/+/, ''));
}

export async function loadStoragePhotoBlob(pathOrUrl: string) {
  return getBlob(storageRefFromSource(pathOrUrl));
}

export function classifyStorageError(error: unknown): 'missing' | 'permission' | 'error' {
  const code =
    error && typeof error === 'object' && 'code' in error ? String((error as { code: unknown }).code) : '';
  const message = error instanceof Error ? error.message : String(error ?? '');
  const haystack = `${code} ${message}`.toLowerCase();
  if (
    haystack.includes('unauthorized') ||
    haystack.includes('unauthenticated') ||
    haystack.includes('forbidden') ||
    haystack.includes('permission')
  ) {
    return 'permission';
  }
  if (haystack.includes('object-not-found') || haystack.includes('not-found')) return 'missing';
  return 'error';
}
