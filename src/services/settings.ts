import { doc, onSnapshot, serverTimestamp, setDoc, type Unsubscribe } from 'firebase/firestore';

import { getFirebaseDb } from '@/services/firebase';

export const DEFAULT_RECIPIENT_NAME = '이주아';
export type HomeStatus = 'home' | 'away';
export type VoiceGender = 'female' | 'male';

export interface CurrentSettings {
  homeStatus: HomeStatus;
  recipientName: string;
  voiceGender: VoiceGender;
}

function readVoiceGender(value: unknown): VoiceGender {
  if (value === undefined || value === null || value === '') return 'male';
  if (value === 'female' || value === 'male') return value;
  throw new Error('invalid-voice-gender');
}

function readSettings(data: Record<string, unknown> | undefined): CurrentSettings {
  const homeStatus: HomeStatus = data?.homeStatus === 'away' ? 'away' : 'home';
  const recipientName = typeof data?.recipientName === 'string' ? data.recipientName.trim() : '';
  return {
    homeStatus,
    recipientName: recipientName || DEFAULT_RECIPIENT_NAME,
    voiceGender: readVoiceGender(data?.voiceGender),
  };
}

export function subscribeSettings(
  onData: (settings: CurrentSettings) => void,
  onError: () => void,
  onInvalid?: () => void,
): Unsubscribe {
  return onSnapshot(
    doc(getFirebaseDb(), 'settings', 'current'),
    (snapshot) => {
      try {
        onData(readSettings(snapshot.exists() ? (snapshot.data() as Record<string, unknown>) : undefined));
      } catch {
        (onInvalid ?? onError)();
      }
    },
    (error) => {
      console.error('[settings:read]', error.code, error.message);
      onError();
    },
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

export function updateVoiceGender(voiceGender: VoiceGender) {
  return setDoc(
    doc(getFirebaseDb(), 'settings', 'current'),
    { voiceGender, updatedAt: serverTimestamp() },
    { merge: true },
  );
}
