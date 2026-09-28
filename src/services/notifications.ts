import { getMessaging, getToken, isSupported } from 'firebase/messaging';
import { Platform } from 'react-native';

import { getFirebaseApp, isFirebaseConfigured } from '@/services/firebase';

export type PushState = 'unsupported' | 'not-configured' | 'denied' | 'ready';

export async function getPushState(): Promise<PushState> {
  if (Platform.OS !== 'web' || !(await isSupported())) return 'unsupported';
  if (!isFirebaseConfigured || !process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY) {
    return 'not-configured';
  }
  if (Notification.permission === 'denied') return 'denied';
  if (Notification.permission === 'granted') return 'ready';
  return 'not-configured';
}

export async function requestPushToken(): Promise<string> {
  if (Platform.OS !== 'web' || !(await isSupported())) {
    throw new Error('이 브라우저는 FCM Web Push를 지원하지 않습니다.');
  }
  if (!isFirebaseConfigured || !process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY) {
    throw new Error('Firebase 또는 VAPID 환경변수가 설정되지 않았습니다.');
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new Error('알림 권한이 허용되지 않았습니다.');

  const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
  const token = await getToken(getMessaging(getFirebaseApp()), {
    vapidKey: process.env.EXPO_PUBLIC_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration: registration,
  });
  if (!token) throw new Error('FCM 토큰을 발급받지 못했습니다.');
  return token;
}

// Message dispatch intentionally belongs to a trusted backend using Firebase Admin SDK.
// Never send FCM messages with server credentials from this client.
