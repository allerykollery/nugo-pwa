import { doc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from 'firebase/firestore';

import { getFirebaseDb } from '@/services/firebase';

export const DEFAULT_RECIPIENT_NAME = '이주아';
export type HomeStatus = 'home' | 'away';

export interface CurrentSettings {
  homeStatus: HomeStatus;
  recipientName: string;
}

function readSettings(data: Record<string, unknown> | undefined): CurrentSettings {
  const homeStatus: HomeStatus = data?.homeStatus === 'away' ? 'away' : 'home';
  const recipientName = typeof data?.recipientName === 'string' ? data.recipientName.trim() : '';
  return {
    homeStatus,
    recipientName: recipientName || DEFAULT_RECIPIENT_NAME,
  };
}

export function subscribeSettings(
  onData: (settings: CurrentSettings) => void,
  onError: () => void,
): Unsubscribe {
  return onSnapshot(
    doc(getFirebaseDb(), 'settings', 'current'),
    (snapshot) => {
      onData(readSettings(snapshot.exists() ? (snapshot.data() as Record<string, unknown>) : undefined));
    },
    () => onError(),
  );
}

export function updateHomeStatus(homeStatus: HomeStatus) {
  return setDoc(
    doc(getFirebaseDb(), 'settings', 'current'),
    { homeStatus, updatedAt: serverTimestamp() },
    { merge: true },
  );
}

export function updateRecipientName(recipientName: string) {
  return setDoc(
    doc(getFirebaseDb(), 'settings', 'current'),
    { recipientName, updatedAt: serverTimestamp() },
    { merge: true },
  );
}
