export type LiveRole = 'visitor' | 'nugo' | 'user';
export type LivePhase = 'ai' | 'direct' | 'ending';

export interface LiveMessage {
  id: string;
  role: LiveRole;
  text: string;
}

export interface LiveSession {
  id: string;
  phase: LivePhase;
  messages: LiveMessage[];
}

export type LiveCommandState = 'idle' | 'sending' | 'confirmed' | 'failed';

export function subscribeLiveSession(onData: (session: LiveSession | null) => void) {
  onData(null);
  return () => undefined;
}

export function liveContractMissing() {
  return new Error('실시간 세션 계약이 아직 없습니다.');
}
