export const SWITCHING_COPY = '직접 응대로 전환 중…';
export const ENDING_COPY = '응대 종료 중…';
export const ENDED_COPY = '응대가 종료됐어요';
export const END_BUTTON = '응대 종료';
export const END_ERROR = '응대를 종료하지 못했어요. 다시 시도해 주세요.';
export const VISIT_LINK = '방문 기록 보기';
export const TAKEOVER_BUTTON = '직접 대응하기';
export const NUGO_HANDLING = '누고가 응대 중이에요';
export const DIRECT_HANDLING = '직접 응대 중';
export const SEND_BUTTON = '이 문구 보내기';
export const SENDING_COPY = '보내는 중…';
export const SENT_COPY = '송출 완료';
export const MORE_PHRASES = '문구 더 보기';
export const SEND_FAIL_COPY = '보내지 못했어요';
export const HINT_PRESET = '문구를 누르면 누고가 바로 읽어요.';
export const HINT_EDIT = '기존 문구를 바꿔 이번 응대에만 보내요.';
export const HINT_CUSTOM = '직접 쓴 문장을 누고가 읽어줘요.';
export const TAB_PRESET = '빠른 문구';
export const TAB_EDIT = '문구 수정';
export const TAB_CUSTOM = '직접 입력';

export type PhraseSendStatus = 'idle' | 'sending' | 'done' | 'failed';

export function liveSaySource(original: string | null, current: string): 'preset' | 'custom' {
  if (!original) return 'custom';
  return original.trim() === current.trim() ? 'preset' : 'custom';
}

export function shouldBlockPhraseResend(status: PhraseSendStatus) {
  return status === 'sending';
}

export type PhraseFlightPhase = 'idle' | 'waiting' | 'pending' | 'done' | 'failed';

export function phraseFlightPhase(
  flight: { commandId?: string; settled?: 'done' | 'failed' } | undefined,
  commandStatus: 'pending' | 'done' | 'failed' | undefined,
): PhraseFlightPhase {
  if (!flight) return 'idle';
  if (flight.settled) return flight.settled;
  if (!flight.commandId || !commandStatus) return 'waiting';
  if (commandStatus === 'pending') return 'pending';
  return commandStatus;
}

export function phraseSendBlocked(phase: PhraseFlightPhase) {
  return phase === 'waiting' || phase === 'pending';
}

export function phraseStatusCopy(status: PhraseSendStatus) {
  if (status === 'sending') return SENDING_COPY;
  if (status === 'failed') return SEND_FAIL_COPY;
  return null;
}
