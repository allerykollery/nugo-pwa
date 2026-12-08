import {
  deriveLiveSession,
  mapLiveMessage,
  type LiveCommandRequest,
  type LiveCommandView,
  type LiveSession,
} from '@/services/liveSession';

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
    mapLiveMessage('4', { seq: 4, speaker: 'visitor', text: '네, 천천히요.' })!,
    mapLiveMessage('5', { seq: 5, speaker: 'nugo', text: '지금 확인 중이에요.' })!,
    mapLiveMessage('6', { seq: 6, speaker: 'visitor', text: '계량기 위치만 보면 됩니다.' })!,
    mapLiveMessage('7', { seq: 7, speaker: 'nugo', text: '현관 옆에 있어요.' })!,
    mapLiveMessage('8', { seq: 8, speaker: 'visitor', text: '알겠습니다.' })!,
    mapLiveMessage('9', { seq: 9, speaker: 'nugo', text: '조금만 더 기다려 주세요.' })!,
    mapLiveMessage('10', { seq: 10, speaker: 'visitor', text: '네' })!,
  ];
}

export function liveAssistDemoSession(
  status: string,
  commands: LiveCommandView[] = [],
): LiveSession {
  return deriveLiveSession(LIVE_ASSIST_DEMO_SESSION_ID, status, liveAssistDemoMessages(), commands)!;
}

export function pendingDemoSession(
  session: LiveSession,
  command: LiveCommandRequest,
  commandId: string,
): LiveSession {
  const nextCommand: LiveCommandView = {
    id: commandId,
    type: command.type,
    status: 'pending',
    text: command.type === 'say' ? command.text : null,
  };
  return deriveLiveSession(session.id, session.status, session.messages, [...session.commands, nextCommand], session.speakingRole)!;
}

export function completeDemoCommand(
  session: LiveSession,
  command: LiveCommandRequest,
  commandId: string,
  failed: boolean,
): LiveSession {
  const commands = session.commands.map((item) =>
    item.id === commandId ? { ...item, status: failed ? ('failed' as const) : ('done' as const) } : item,
  );
  const messages =
    command.type === 'say' && !failed
      ? [...session.messages, { id: commandId, seq: session.messages.length + 1, role: 'user' as const, text: command.text }]
      : session.messages;
  const sessionStatus =
    command.type === 'end' && !failed ? 'ended' : command.type === 'takeover' && !failed ? 'user_handling' : session.status;
  return deriveLiveSession(session.id, sessionStatus, messages, commands, failed ? null : session.speakingRole)!;
}
