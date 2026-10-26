import { collection, onSnapshot, type Unsubscribe } from 'firebase/firestore';
import { getDownloadURL, ref } from 'firebase/storage';

import { getFirebaseDb, getFirebaseStorage } from '@/services/firebase';
import type { DeliveryEvent, DeliveryEventStatus } from '@/types/delivery';

function asString(value: unknown) {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function fileName(path: string) {
  const parts = path.split(/[/\\]/);
  return parts.at(-1) ?? '';
}

function afterPhotoGsUrl(afterPhoto: string | null, storagePaths: unknown) {
  if (!storagePaths || typeof storagePaths !== 'object') return null;
  const map = storagePaths as Record<string, unknown>;
  const afterName = afterPhoto ? fileName(afterPhoto) : '';
  const named = afterName ? map[afterName] : null;
  if (typeof named === 'string' && named.startsWith('gs://')) return named;
  for (const [key, value] of Object.entries(map)) {
    if (typeof value !== 'string' || !value.startsWith('gs://')) continue;
    if (key.includes('_after.') || value.includes('_after.')) return value;
  }
  return null;
}

function toIso(value: unknown) {
  if (typeof value !== 'string' || Number.isNaN(Date.parse(value))) return null;
  return new Date(value).toISOString();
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
    afterPhotoGsUrl: afterPhotoGsUrl(afterPhotoLocalPath, data.storage_paths),
    newObjectCandidate: data.new_object_candidate === true,
    status,
    uploadedToStorage: data.uploaded_to_storage === true,
    uploadCompletedAt: toIso(data.upload_completed_at),
  };
}

export function subscribeDeliveryEvents(
  onData: (events: DeliveryEvent[]) => void,
  onError: () => void,
  onAdded?: (event: DeliveryEvent) => void,
): Unsubscribe {
  const knownIds = new Set<string>();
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
        snapshot.docs.forEach((item) => knownIds.add(item.id));
        if (!snapshot.metadata.fromCache) primed = true;
        return;
      }

      for (const change of snapshot.docChanges()) {
        if (change.type !== 'added' || knownIds.has(change.doc.id)) continue;
        knownIds.add(change.doc.id);
        const event = mapDeliveryEvent(change.doc.id, change.doc.data() as Record<string, unknown>);
        if (event && isVisibleDeliveryEvent(event)) onAdded?.(event);
      }
    },
    () => onError(),
  );
}

export async function getAfterPhotoDownloadUrl(event: DeliveryEvent) {
  if (!event.uploadedToStorage || !event.afterPhotoGsUrl) return null;
  return getGsDownloadUrl(event.afterPhotoGsUrl);
}

export async function getGsDownloadUrl(gsUrl: string) {
  // Modular SDK: ref(storage, gs://...) is the equivalent of namespaced refFromURL().
  return getDownloadURL(ref(getFirebaseStorage(), gsUrl));
}
