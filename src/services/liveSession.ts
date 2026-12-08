import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';

import { mapVisitType } from '@/services/visits';
import { getFirebaseDb } from '@/services/firebase';
import type { VisitType } from '@/types/domain';

export type LiveRole = 'visitor' | 'nugo' | 'user';
export type LiveCommandType = 'takeover' | 'say' | 'end';
export type LiveCommandStatus = 'pending' | 'done' | 'failed';
export type LivePhase = 'ai' | 'switching' | 'direct' | 'ending' | 'ended';

export interface LiveMessage {
  id: string;
  seq: number;
  role: LiveRole;
  text: string;
}

export interface LiveCommandView {
  id: string;
  type: LiveCommandType;
  status: LiveCommandStatus;
  text: string | null;
}

export interface LiveSession {
  id: string;
  status: string;
  phase: LivePhase;
  inputEnabled: boolean;
  messages: LiveMessage[];
  commands: LiveCommandView[];
  speakingRole: LiveRole | null;
}

export interface LivePointer {
  sessionId: string | null;
  status: string;
  interventionRequested: boolean;
  doorbellPressedAt: string | null;
  visitType: VisitType | null;
}

const roles = new Set<LiveRole>(['visitor', 'nugo', 'user']);
const commandTypes = new Set<LiveCommandType>(['takeover', 'say', 'end']);

function toIso(value: unknown) {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as { toDate?: unknown }).toDate === 'function'
  ) {
    const date = (value as { toDate: () => Date }).toDate();
    if (date instanceof Date && !Number.isNaN(date.getTime())) return date.toISOString();
  }
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) return new Date(value).toISOString();
  return null;
}

export function mapLiveMessage(id: string, data: Record<string, unknown>): LiveMessage | null {
  const speaker = data.speaker;
  if (typeof speaker !== 'string' || !roles.has(speaker as LiveRole)) return null;
  if (typeof data.text !== 'string' || !data.text.trim()) return null;
  const seq = typeof data.seq === 'number' ? data.seq : Number.MAX_SAFE_INTEGER;
  return { id, seq, role: speaker as LiveRole, text: data.text };
}

export function mapLiveCommand(id: string, data: Record<string, unknown>): LiveCommandView | null {
  if (typeof data.type !== 'string' || !commandTypes.has(data.type as LiveCommandType)) return null;
  const status: LiveCommandStatus = data.status === 'done' ? 'done' : data.status === 'failed' || data.status === 'error' ? 'failed' : 'pending';
  return {
    id,
    type: data.type as LiveCommandType,
    status,
    text: typeof data.text === 'string' ? data.text : null,
  };
}

export function mapSpeakingRole(data: Record<string, unknown> | null | undefined): LiveRole | null {
  if (!data) return null;
  const value = data.speaking ?? data.currentSpeaker ?? data.turnSpeaker ?? data.turn;
  if (value === 'visitor' || value === 'nugo' || value === 'user') return value;
  return null;
}

export function deriveLiveSession(
  id: string,
  status: string,
  messages: LiveMessage[],
  commands: LiveCommandView[],
  speakingRole: LiveRole | null = null,
): LiveSession | null {
  const latest = (type: LiveCommandType) => [...commands].reverse().find((item) => item.type === type);
  const takeover = latest('takeover');
  const end = latest('end');
  const sorted = [...messages].sort((left, right) => left.seq - right.seq || left.id.localeCompare(right.id));
  if (status === 'ended' || status === 'closed' || end?.status === 'done') {
    return {
      id,
      status: status || 'ended',
      phase: 'ended',
      inputEnabled: false,
      messages: sorted,
      commands,
      speakingRole: null,
    };
  }
  const inputEnabled = status === 'user_handling' && end?.status !== 'pending';
  let phase: LivePhase = 'ai';
  if (end?.status === 'pending') phase = 'ending';
  else if (status === 'user_handling') phase = 'direct';
  else if (takeover && takeover.status !== 'failed') phase = 'switching';
  return {
    id,
    status,
    phase,
    inputEnabled,
    messages: sorted,
    commands,
    speakingRole,
  };
}

export function subscribeLiveSession(
  onData: (session: LiveSession | null) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  let activeId: string | null = null;
  let status = '';
  let messages: LiveMessage[] = [];
  let commands: LiveCommandView[] = [];
  let speakingRole: LiveRole | null = null;
  let sessionReady = false;
  let sessionUnsub: Unsubscribe = () => undefined;
  let messagesUnsub: Unsubscribe = () => undefined;
  let commandsUnsub: Unsubscribe = () => undefined;

  const emit = () => {
    if (!activeId || !sessionReady) {
      onData(null);
      return;
    }
    onData(deriveLiveSession(activeId, status, messages, commands, speakingRole));
  };

  const stopChildren = () => {
    sessionUnsub();
    messagesUnsub();
    commandsUnsub();
    sessionUnsub = () => undefined;
    messagesUnsub = () => undefined;
    commandsUnsub = () => undefined;
  };

  const listen = (sessionId: string) => {
    stopChildren();
    activeId = sessionId;
    status = '';
    messages = [];
    commands = [];
    speakingRole = null;
    sessionReady = false;
    const db = getFirebaseDb();
    sessionUnsub = onSnapshot(
      doc(db, 'sessions', sessionId),
      (snapshot) => {
        const data = (snapshot.data() as Record<string, unknown> | undefined) ?? {};
        const value = data.status;
        status = typeof value === 'string' ? value : '';
        speakingRole = mapSpeakingRole(data);
        sessionReady = true;
        emit();
      },
      onError,
    );
    messagesUnsub = onSnapshot(
      query(collection(db, 'sessions', sessionId, 'messages'), orderBy('seq', 'asc')),
      (snapshot) => {
        messages = snapshot.docs.flatMap((item) => {
          const message = mapLiveMessage(item.id, item.data() as Record<string, unknown>);
          return message ? [message] : [];
        });
        emit();
      },
      onError,
    );
    commandsUnsub = onSnapshot(
      query(collection(db, 'sessions', sessionId, 'commands'), orderBy('createdAt', 'asc')),
      (snapshot) => {
        commands = snapshot.docs.flatMap((item) => {
          const command = mapLiveCommand(item.id, item.data() as Record<string, unknown>);
          return command ? [command] : [];
        });
        emit();
      },
      onError,
    );
  };

  const root = onSnapshot(
    doc(getFirebaseDb(), 'live', 'current'),
    (snapshot) => {
      const value = snapshot.data()?.sessionId;
      const sessionId = typeof value === 'string' ? value.trim() : '';
      if (!sessionId) {
        if (activeId && sessionReady) {
          const lastId = activeId;
          const lastStatus = status;
          const lastMessages = messages;
          const lastCommands = commands;
          stopChildren();
          activeId = null;
          sessionReady = false;
          onData(deriveLiveSession(lastId, lastStatus === 'ended' || lastStatus === 'closed' ? lastStatus : 'ended', lastMessages, lastCommands, null));
          return;
        }
        stopChildren();
        activeId = null;
        onData(null);
        return;
      }
      if (sessionId !== activeId) listen(sessionId);
    },
    onError,
  );

  return () => {
    stopChildren();
    root();
  };
}

export type LiveCommandRequest =
  | { type: 'takeover' }
  | { type: 'end' }
  | { type: 'say'; text: string; textSource: 'preset' | 'custom' };

export function liveCommandFields(command: LiveCommandRequest) {
  if (command.type === 'say') {
    return {
      type: 'say' as const,
      text: command.text,
      textSource: command.textSource,
      endAfter: false as const,
      status: 'pending' as const,
    };
  }
  return { type: command.type, status: 'pending' as const };
}

export async function sendLiveCommand(sessionId: string, command: LiveCommandRequest) {
  const ref = await addDoc(collection(getFirebaseDb(), 'sessions', sessionId, 'commands'), {
    ...liveCommandFields(command),
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

function pointerFromDocs(
  sessionId: string | null,
  liveData: Record<string, unknown>,
  sessionData: Record<string, unknown> | null,
): LivePointer {
  const status = typeof sessionData?.status === 'string' ? sessionData.status : '';
  const typeValue = sessionData?.type ?? liveData.type ?? sessionData?.visitType ?? liveData.visitType;
  const visitType = typeValue == null || typeValue === '' ? null : mapVisitType(typeValue);
  return {
    sessionId,
    status,
    interventionRequested: sessionData?.interventionRequested === true,
    doorbellPressedAt:
      toIso(liveData.doorbellPressedAt) ??
      toIso(liveData.pressedAt) ??
      toIso(sessionData?.doorbellPressedAt) ??
      toIso(sessionData?.pressedAt),
    visitType,
  };
}

export function subscribeLivePointer(
  onData: (pointer: LivePointer) => void,
  onError: (error: unknown) => void,
): Unsubscribe {
  let sessionId: string | null = null;
  let liveData: Record<string, unknown> = {};
  let sessionData: Record<string, unknown> | null = null;
  let sessionUnsub: Unsubscribe = () => undefined;

  const emit = () => onData(pointerFromDocs(sessionId, liveData, sessionData));

  const listenSession = (id: string) => {
    sessionUnsub();
    sessionUnsub = onSnapshot(
      doc(getFirebaseDb(), 'sessions', id),
      (snapshot) => {
        sessionData = (snapshot.data() as Record<string, unknown> | undefined) ?? null;
        emit();
      },
      onError,
    );
  };

  const root = onSnapshot(
    doc(getFirebaseDb(), 'live', 'current'),
    (snapshot) => {
      liveData = (snapshot.data() as Record<string, unknown> | undefined) ?? {};
      const next = typeof liveData.sessionId === 'string' ? liveData.sessionId.trim() : '';
      if (!next) {
        sessionUnsub();
        sessionUnsub = () => undefined;
        sessionId = null;
        sessionData = null;
        emit();
        return;
      }
      if (next !== sessionId) {
        sessionId = next;
        sessionData = null;
        listenSession(next);
      }
      emit();
    },
    onError,
  );

  return () => {
    sessionUnsub();
    root();
  };
}

export async function fetchLivePointer(): Promise<LivePointer> {
  const liveSnap = await getDoc(doc(getFirebaseDb(), 'live', 'current'));
  const liveData = (liveSnap.data() as Record<string, unknown> | undefined) ?? {};
  const sessionId = typeof liveData.sessionId === 'string' ? liveData.sessionId.trim() : '';
  if (!sessionId) return pointerFromDocs(null, liveData, null);
  const sessionSnap = await getDoc(doc(getFirebaseDb(), 'sessions', sessionId));
  const sessionData = (sessionSnap.data() as Record<string, unknown> | undefined) ?? null;
  return pointerFromDocs(sessionId, liveData, sessionData);
}

export async function fetchSessionPointer(sessionId: string): Promise<LivePointer> {
  const liveSnap = await getDoc(doc(getFirebaseDb(), 'live', 'current'));
  const liveData = (liveSnap.data() as Record<string, unknown> | undefined) ?? {};
  const sessionSnap = await getDoc(doc(getFirebaseDb(), 'sessions', sessionId));
  const sessionData = (sessionSnap.data() as Record<string, unknown> | undefined) ?? null;
  const liveSessionId = typeof liveData.sessionId === 'string' ? liveData.sessionId.trim() : '';
  return pointerFromDocs(liveSessionId || sessionId, liveData, sessionData);
}
