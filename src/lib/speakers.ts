import type { LiveRole } from '@/services/liveSession';

export const SPEAKER_VISITOR = '방문자';
export const SPEAKER_NUGO = '누고';
export const SPEAKER_USER = '사용자';

export function speakerName(role: LiveRole) {
  if (role === 'visitor') return SPEAKER_VISITOR;
  if (role === 'nugo') return SPEAKER_NUGO;
  return SPEAKER_USER;
}
