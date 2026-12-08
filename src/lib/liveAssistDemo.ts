import { deriveLiveSession, mapLiveMessage, type LiveCommandView, type LiveSession } from '@/services/liveSession';

export const LIVE_ASSIST_DEMO_SESSION_ID = 's_demo_live';

export function isLocalPreviewHost() {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

export function liveAssistDemoMessages() {
  return [
    mapLiveMessage('1', { seq: 1, speaker: 'nugo', text: '누구세요?' })!,
    mapLiveMessage('2', { seq: 2, speaker: 'visitor', text: '도시가스 안전점검 나왔습니다' })!,
    mapLiveMessage('3', { seq: 3, speaker: 'nugo', text: '아, 잠시만 기다려 주세요.' })!,
  ];
}

export function liveAssistDemoSession(
  status: string,
  commands: LiveCommandView[] = [],
): LiveSession {
  return deriveLiveSession(LIVE_ASSIST_DEMO_SESSION_ID, status, liveAssistDemoMessages(), commands)!;
}
