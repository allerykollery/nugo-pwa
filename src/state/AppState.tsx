import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import { isVisibleDeliveryEvent, subscribeDeliveryEvents } from '@/services/deliveryEvents';
import {
  deriveLiveSession,
  fetchLivePointer,
  subscribeLivePointer,
  type LiveCommandRequest,
  type LiveCommandStatus,
  type LiveCommandType,
  type LivePointer,
  type LiveSession,
} from '@/services/liveSession';
import {
  DEFAULT_RECIPIENT_NAME,
  subscribeSettings,
  updateHomeStatus,
  updateRecipientName,
  updateVoiceGender,
  type VoiceGender,
} from '@/services/settings';
import { isTeamAccount, signInTeam, signOutTeam, subscribeTeamAuth, type TeamAccount } from '@/services/teamAuth';
import { visitorDevice } from '@/services/visitorDevice';
import { subscribeVisits } from '@/services/visits';
import { isLocalPreviewHost, liveAssistDemoSession } from '@/lib/liveAssistDemo';
import {
  considerDeliveryCandidate,
  considerDirectResponse,
  considerDoorbell,
  considerVisitEnd,
  createNotificationMemory,
  findVisitIdBySession,
  liveSessionInProgress,
  markDoorbellOpened,
  nugoRequestedDirectResponse,
  persistNotificationMemory,
  resolveNotificationClick,
  type ClickResolution,
  type NotificationMemory,
  type VisitNotification,
} from '@/lib/visitNotifications';
import type { DeliveryEvent } from '@/types/delivery';
import type { FamilyMember, User, Visit } from '@/types/domain';

export type OpenedEntry = { collection: 'visits' | 'delivery_events'; id: string };
export type AppBanner = VisitNotification;

interface AppStateValue {
  user: User;
  visits: Visit[];
  deliveryEvents: DeliveryEvent[];
  familyMembers: FamilyMember[];
  settingsReady: boolean;
  visitsReady: boolean;
  deliveryReady: boolean;
  settingsError: string | null;
  voiceGender: VoiceGender | null;
  voiceReady: boolean;
  voiceError: string | null;
  setVoiceGender: (voiceGender: VoiceGender) => void;
  authReady: boolean;
  authEmail: string | null;
  isTeam: boolean;
  signInForTeam: () => Promise<TeamAccount | null>;
  signOutForTeam: () => Promise<void>;
  retrySettings: () => void;
  visitsError: string | null;
  deliveryError: string | null;
  banner: AppBanner | null;
  preparingMessage: string | null;
  demoDelivery: DeliveryEvent | null;
  galleryToastVisible: boolean;
  flashGalleryToast: () => void;
  setIsHome: (isHome: boolean) => void;
  setName: (name: string) => Promise<void>;
  setPushToken: (token: string) => void;
  addFamilyMember: (relationship: string, name: string) => void;
  updateFamilyMember: (id: string, relationship: string) => void;
  removeFamilyMember: (id: string) => void;
  openedVisitId: string | null;
  openedEntry: OpenedEntry | null;
  openVisit: (id: string) => void;
  openDelivery: (id: string) => void;
  closeVisit: () => void;
  dismissBanner: (id?: string) => void;
  resolveBannerClick: (banner: AppBanner) => Promise<ClickResolution>;
  previewDeliveryBanner: () => void;
  simulateRegisteredMail: (isHome: boolean) => Promise<Visit>;
  enableNotifyDemo: () => void;
  notifyDemoActive: boolean;
  simulateLivePointer: (pointer: LivePointer) => void;
  simulateLiveSession: (session: LiveSession | null) => void;
  sendDemoCommand: (command: LiveCommandRequest) => Promise<void>;
  resolveDemoCommand: (type: LiveCommandType, status: LiveCommandStatus, sessionStatus?: string) => void;
  armDemoSayFailure: () => void;
  demoSession: LiveSession | null;
  simulateVisitSaved: (visit: Visit) => void;
  simulateDeliveryCandidate: (event: DeliveryEvent) => void;
  simulateReconnect: () => void;
  rememberDoorbell: (sessionId: string) => void;
}

const DEMO_SESSION_KEY = 'nugo-demo-delivery-banner';
const NOTIFY_DEMO_KEY = 'nugo-notify-demo';

function isNotifyDemoStored() {
  if (typeof sessionStorage === 'undefined') return false;
  return sessionStorage.getItem(NOTIFY_DEMO_KEY) === '1';
}

function shouldStartLocalPreview() {
  return isNotifyDemoStored() || isLocalPreviewHost();
}

let demoBannerTimer: ReturnType<typeof setTimeout> | null = null;
const notifyMemory: NotificationMemory = createNotificationMemory();

const LOCAL_DEMO_DELIVERY: DeliveryEvent = {
  eventId: 'demo-local-delivery',
  startedAt: new Date().toISOString(),
  endedAt: null,
  afterPhotoLocalPath: null,
  afterPhotoGsUrl: null,
  newObjectCandidate: true,
  status: 'possible_new_object',
  uploadedToStorage: false,
  uploadCompletedAt: null,
};

function isDemoQueryEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.get('demo') === '1') return true;
    const hash = url.hash;
    if (hash.includes('demo=')) {
      const query = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : hash.replace(/^#/, '');
      return new URLSearchParams(query).get('demo') === '1';
    }
  } catch {
    return window.location.href.includes('demo=1');
  }
  return false;
}

const initialUser: User = {
  id: 'current',
  name: DEFAULT_RECIPIENT_NAME,
  isHome: true,
  pushToken: null,
};

const emptyPointer: LivePointer = {
  sessionId: null,
  status: '',
  interventionRequested: false,
  doorbellPressedAt: null,
  visitType: null,
};

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User>(initialUser);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [deliveryEvents, setDeliveryEvents] = useState<DeliveryEvent[]>([]);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [openedEntry, setOpenedEntry] = useState<OpenedEntry | null>(null);
  const [settingsReady, setSettingsReady] = useState(shouldStartLocalPreview);
  const [visitsReady, setVisitsReady] = useState(shouldStartLocalPreview);
  const [deliveryReady, setDeliveryReady] = useState(shouldStartLocalPreview);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsAttempt, setSettingsAttempt] = useState(0);
  const [voiceGender, setVoiceGenderState] = useState<VoiceGender | null>(null);
  const [voiceReady, setVoiceReady] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [visitsError, setVisitsError] = useState<string | null>(null);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [banner, setBanner] = useState<AppBanner | null>(null);
  const [preparingMessage, setPreparingMessage] = useState<string | null>(null);
  const [demoDelivery, setDemoDelivery] = useState<DeliveryEvent | null>(null);
  const [demoSession, setDemoSession] = useState<LiveSession | null>(() =>
    isLocalPreviewHost() ? liveAssistDemoSession('ai_handling') : null,
  );
  const [galleryToastVisible, setGalleryToastVisible] = useState(false);
  const pendingHome = useRef<boolean | null>(null);
  const galleryToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingName = useRef<string | null>(null);
  const pendingVoice = useRef<VoiceGender | null>(null);
  const authAccountRef = useRef<TeamAccount | null>(null);
  const [authReady, setAuthReady] = useState(shouldStartLocalPreview);
  const [authAccount, setAuthAccount] = useState<TeamAccount | null>(null);
  const confirmedVoice = useRef<VoiceGender | null>(null);
  const voiceRequest = useRef(0);
  const bannerQueue = useRef<AppBanner[]>([]);
  const deliveryEventsRef = useRef<DeliveryEvent[]>([]);
  const visitsRef = useRef<Visit[]>([]);
  const userRef = useRef(user);
  const livePointerRef = useRef<LivePointer>(emptyPointer);
  const visitWaiters = useRef<{ sessionId: string; resolve: (visit: Visit | null) => void }[]>([]);
  const fetchPointer = useRef(fetchLivePointer);
  const skipRemote = useRef(shouldStartLocalPreview());
  const demoFailSay = useRef(false);
  const armDemoSayFailure = useCallback(() => {
    demoFailSay.current = true;
  }, []);
  const [notifyDemoActive, setNotifyDemoActive] = useState(shouldStartLocalPreview);
  const teamAccess = isTeamAccount(authAccount);

  const clearProtectedState = useCallback(() => {
    if (galleryToastTimer.current) {
      clearTimeout(galleryToastTimer.current);
      galleryToastTimer.current = null;
    }
    if (demoBannerTimer) {
      clearTimeout(demoBannerTimer);
      demoBannerTimer = null;
    }
    pendingHome.current = null;
    pendingName.current = null;
    pendingVoice.current = null;
    confirmedVoice.current = null;
    voiceRequest.current += 1;
    bannerQueue.current = [];
    deliveryEventsRef.current = [];
    visitsRef.current = [];
    livePointerRef.current = emptyPointer;
    setUser({ ...initialUser });
    setVisits([]);
    setDeliveryEvents([]);
    setFamilyMembers([]);
    setOpenedEntry(null);
    setSettingsReady(false);
    setVisitsReady(false);
    setDeliveryReady(false);
    setSettingsError(null);
    setVoiceGenderState(null);
    setVoiceReady(false);
    setVoiceError(null);
    setVisitsError(null);
    setDeliveryError(null);
    setBanner(null);
    setPreparingMessage(null);
    setDemoDelivery(null);
    setDemoSession(null);
    setGalleryToastVisible(false);
  }, []);

  const showBanner = useCallback((next: AppBanner | null) => {
    if (!next) return;
    setBanner((current) => {
      if (!current) return next;
      if (bannerQueue.current.some((item) => item.id === next.id) || current.id === next.id) return current;
      bannerQueue.current.push(next);
      return current;
    });
  }, []);

  const dismissBanner = useCallback((id?: string) => {
    setBanner((current) => {
      if (id && current && current.id !== id) return current;
      return bannerQueue.current.shift() ?? null;
    });
  }, []);

  const flashGalleryToast = useCallback(() => {
    if (galleryToastTimer.current) clearTimeout(galleryToastTimer.current);
    setGalleryToastVisible(true);
    galleryToastTimer.current = setTimeout(() => setGalleryToastVisible(false), 1800);
  }, []);

  const handleLivePointer = useCallback(
    (pointer: LivePointer) => {
      livePointerRef.current = pointer;
      showBanner(considerDoorbell(notifyMemory, pointer.sessionId));
      showBanner(
        considerDirectResponse({
          memory: notifyMemory,
          sessionId: pointer.sessionId,
          isHome: userRef.current.isHome,
          inProgress: liveSessionInProgress(pointer.status),
          nugoRequestedDirect: nugoRequestedDirectResponse(pointer.status, pointer.interventionRequested),
          visitType: pointer.visitType,
        }),
      );
    },
    [showBanner],
  );

  const handleVisitAdded = useCallback(
    (visit: Visit) => {
      showBanner(
        considerVisitEnd({
          memory: notifyMemory,
          visitId: visit.id,
          type: visit.type,
          sessionId: visit.sessionId,
        }),
      );
      const pending = visitWaiters.current.filter((item) => item.sessionId === visit.sessionId);
      if (pending.length && visit.sessionId) {
        visitWaiters.current = visitWaiters.current.filter((item) => item.sessionId !== visit.sessionId);
        pending.forEach((item) => item.resolve(visit));
      }
    },
    [showBanner],
  );

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  useEffect(() => {
    visitsRef.current = visits;
  }, [visits]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onToast = () => flashGalleryToast();
    window.addEventListener('nugo-gallery-toast', onToast);
    window.addEventListener('nugo-show-gallery-toast', onToast);
    return () => {
      window.removeEventListener('nugo-gallery-toast', onToast);
      window.removeEventListener('nugo-show-gallery-toast', onToast);
    };
  }, [flashGalleryToast]);

  useEffect(() => {
    deliveryEventsRef.current = deliveryEvents;
  }, [deliveryEvents]);

  useEffect(() => {
    return subscribeTeamAuth((account) => {
      if (!isTeamAccount(account)) clearProtectedState();
      authAccountRef.current = account;
      setAuthAccount(account);
      setAuthReady(true);
    });
  }, [clearProtectedState]);

  useEffect(() => {
    if (!authReady || !teamAccess || skipRemote.current) return;
    return subscribeSettings(
      (settings) => {
        const remoteHome = settings.homeStatus === 'home';
        if (pendingHome.current === remoteHome) pendingHome.current = null;
        if (pendingName.current === settings.recipientName) pendingName.current = null;
        const remoteVoice = settings.voiceGender;
        confirmedVoice.current = remoteVoice;
        const pending = pendingVoice.current;
        if (pending === null || pending === remoteVoice) {
          if (pending === remoteVoice) setVoiceError(null);
          pendingVoice.current = null;
          setVoiceGenderState(remoteVoice);
        } else {
          setVoiceGenderState(pending);
        }
        setUser((current) => ({
          ...current,
          name: pendingName.current ?? settings.recipientName,
          isHome: pendingHome.current ?? remoteHome,
        }));
        setVoiceReady(true);
        setSettingsReady(true);
        setSettingsError(null);
      },
      () => {
        setSettingsReady(true);
        setVoiceReady(false);
        setVoiceGenderState(null);
        setVoiceError('음성 설정을 불러오지 못했어요.');
        setSettingsError('상태를 불러오지 못했어요.');
      },
      () => {
        setSettingsReady(true);
        setVoiceReady(false);
        setVoiceGenderState(null);
        setVoiceError('음성 설정을 확인하지 못했어요.');
        setSettingsError(null);
      },
    );
  }, [authReady, settingsAttempt, teamAccess]);

  useEffect(() => {
    if (!authReady || !teamAccess || skipRemote.current) return;
    return subscribeVisits(
      (nextVisits) => {
        setVisits(nextVisits);
        setVisitsReady(true);
        setVisitsError(null);
      },
      () => {
        setVisitsReady(true);
        setVisitsError('방문 기록을 불러오지 못했어요.');
      },
      handleVisitAdded,
    );
  }, [authReady, handleVisitAdded, teamAccess]);

  useEffect(() => {
    if (!authReady || !teamAccess || skipRemote.current) return;
    return subscribeDeliveryEvents(
      (events) => {
        const visible = events.filter(isVisibleDeliveryEvent);
        deliveryEventsRef.current = visible;
        setDeliveryEvents(visible);
        setDeliveryReady(true);
        setDeliveryError(null);
      },
      () => {
        setDeliveryReady(true);
        setDeliveryError('배달 감지를 불러오지 못했어요.');
      },
      (event) => {
        showBanner(considerDeliveryCandidate({ memory: notifyMemory, eventId: event.eventId }));
      },
    );
  }, [authReady, showBanner, teamAccess]);

  useEffect(() => {
    if (!authReady || !teamAccess || skipRemote.current) return;
    return subscribeLivePointer(handleLivePointer, () => undefined);
  }, [authReady, handleLivePointer, teamAccess]);

  useEffect(() => {
    if (!teamAccess) return;
    if (!settingsReady || !visitsReady || !deliveryReady) return;
    if (!isDemoQueryEnabled()) return;
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DEMO_SESSION_KEY) === '1') return;
    if (demoBannerTimer) return;
    sessionStorage.setItem(DEMO_SESSION_KEY, '1');
    const delay = 20_000 + Math.floor(Math.random() * 20_001);
    demoBannerTimer = setTimeout(() => {
      const alreadyAnnounced = notifyMemory.endShown.has(`delivery_events:${LOCAL_DEMO_DELIVERY.eventId}`) ||
        [...notifyMemory.endShown].some((id) => id.startsWith('delivery_events:')) ||
        bannerQueue.current.some((item) => item.kind === 'delivery_candidate');
      if (alreadyAnnounced) return;
      const latest = [...deliveryEventsRef.current].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
      const target = latest ?? LOCAL_DEMO_DELIVERY;
      if (!latest) setDemoDelivery(LOCAL_DEMO_DELIVERY);
      showBanner(considerDeliveryCandidate({ memory: notifyMemory, eventId: target.eventId }));
    }, delay);
    return () => {
      if (demoBannerTimer) {
        clearTimeout(demoBannerTimer);
        demoBannerTimer = null;
      }
    };
  }, [deliveryReady, settingsReady, showBanner, teamAccess, visitsReady]);

  const enableNotifyDemo = useCallback(() => {
    skipRemote.current = true;
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(NOTIFY_DEMO_KEY, '1');
    setNotifyDemoActive(true);
    setAuthReady(true);
    setVisitsReady(true);
    setDeliveryReady(true);
    setSettingsReady(true);
  }, []);

  useEffect(() => {
    if (!isLocalPreviewHost() || typeof sessionStorage === 'undefined') return;
    skipRemote.current = true;
    sessionStorage.setItem(NOTIFY_DEMO_KEY, '1');
  }, []);

  const waitForVisit = useCallback((sessionId: string, timeoutMs = 12_000) => {
    const existing = findVisitIdBySession(visitsRef.current, sessionId);
    if (existing) return Promise.resolve(visitsRef.current.find((item) => item.id === existing) ?? null);
    return new Promise<Visit | null>((resolve) => {
      const timer = setTimeout(() => {
        visitWaiters.current = visitWaiters.current.filter((item) => item.resolve !== finish);
        resolve(null);
      }, timeoutMs);
      const finish = (visit: Visit | null) => {
        clearTimeout(timer);
        resolve(visit);
      };
      visitWaiters.current.push({ sessionId, resolve: finish });
    });
  }, []);

  const resolveBannerClick = useCallback(
    async (item: AppBanner): Promise<ClickResolution> => {
      if (item.kind === 'doorbell' || item.kind === 'direct_response') {
        markDoorbellOpened(notifyMemory, item.sessionId);
      }
      if (item.target.collection === 'delivery_events') {
        return { action: 'delivery', eventId: item.target.id };
      }
      if (item.target.collection === 'visits') {
        return { action: 'visit', visitId: item.target.id };
      }

      const sessionId = item.sessionId ?? item.target.id;
      const latest = skipRemote.current ? livePointerRef.current : await fetchPointer.current();
      const matchingVisitId = findVisitIdBySession(visitsRef.current, sessionId);
      const resolved = resolveNotificationClick({
        notification: item,
        activeSessionId: latest.sessionId,
        activeStatus: latest.sessionId === sessionId ? latest.status : latest.sessionId ? 'other' : latest.status || 'ended',
        matchingVisitId,
      });
      if (resolved.action !== 'preparing') return resolved;

      setPreparingMessage('방문 기록을 준비 중이에요');
      const saved = await waitForVisit(sessionId);
      setPreparingMessage(null);
      if (saved) return { action: 'visit', visitId: saved.id };
      return resolved;
    },
    [waitForVisit],
  );

  const value = useMemo<AppStateValue>(
    () => ({
      user,
      visits,
      deliveryEvents,
      familyMembers,
      settingsReady,
      visitsReady,
      deliveryReady,
      settingsError,
      voiceGender,
      voiceReady,
      voiceError,
      authReady,
      authEmail: authAccount?.email ?? null,
      isTeam: teamAccess,
      signInForTeam: async () => {
        try {
          const account = await signInTeam();
          if (!isTeamAccount(account)) clearProtectedState();
          authAccountRef.current = account;
          setAuthAccount(account);
          setAuthReady(true);
          return account;
        } catch (error) {
          const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
          if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return null;
          console.error('[team-auth]', code, error instanceof Error ? error.message : error);
          throw error;
        }
      },
      signOutForTeam: signOutTeam,
      setVoiceGender: (next) => {
        void (async () => {
          let account = authAccountRef.current;
          if (!account) {
            try {
              account = await signInTeam();
              authAccountRef.current = account;
              setAuthAccount(account);
              setAuthReady(true);
            } catch (error) {
              const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
              if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
                setVoiceError('로그인이 취소되었어요.');
                return;
              }
              console.error('[settings:voice:auth]', code, error instanceof Error ? error.message : error);
              setVoiceError('로그인하지 못했어요.');
              return;
            }
          }
          if (!isTeamAccount(account)) {
            setVoiceError('이 계정은 음성을 바꿀 수 없어요.');
            return;
          }
          const request = voiceRequest.current + 1;
          voiceRequest.current = request;
          pendingVoice.current = next;
          setVoiceGenderState(next);
          setVoiceError(null);
          try {
            await updateVoiceGender(next);
          } catch (error) {
            const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
            const message = error instanceof Error ? error.message : '';
            console.error('[settings:voice]', code, message);
            if (voiceRequest.current !== request) return;
            pendingVoice.current = null;
            setVoiceGenderState(confirmedVoice.current);
            setVoiceError('음성을 저장하지 못했어요.');
          }
        })();
      },
      retrySettings: () => {
        voiceRequest.current += 1;
        pendingVoice.current = null;
        setVoiceReady(false);
        setVoiceGenderState(null);
        setVoiceError(null);
        setSettingsAttempt((current) => current + 1);
      },
      visitsError,
      deliveryError,
      banner,
      preparingMessage,
      demoDelivery,
      demoSession,
      galleryToastVisible,
      flashGalleryToast,
      setIsHome: (isHome) => {
        let previous = !isHome;
        pendingHome.current = isHome;
        setUser((current) => {
          previous = current.isHome;
          return { ...current, isHome };
        });
        if (skipRemote.current) return;
        void updateHomeStatus(isHome ? 'home' : 'away').catch(() => {
          if (pendingHome.current === isHome) pendingHome.current = null;
          setUser((current) => ({ ...current, isHome: previous }));
          setSettingsError('상태를 저장하지 못했어요.');
        });
      },
      setName: async (name) => {
        pendingName.current = name;
        setUser((current) => ({ ...current, name }));
        if (skipRemote.current) return;
        try {
          await updateRecipientName(name);
          setSettingsError(null);
        } catch {
          if (pendingName.current === name) pendingName.current = null;
          setSettingsError('이름을 저장하지 못했어요.');
          throw new Error('이름을 저장하지 못했어요.');
        }
      },
      setPushToken: (pushToken) => setUser((current) => ({ ...current, pushToken })),
      addFamilyMember: (relationship, name) => {
        const member: FamilyMember = {
          id: `family-${Date.now()}`,
          relationship: relationship.trim(),
          name: name.trim(),
        };
        setFamilyMembers((current) => [...current, member]);
      },
      updateFamilyMember: (id, relationship) => {
        setFamilyMembers((current) =>
          current.map((member) =>
            member.id === id ? { ...member, relationship: relationship.trim() } : member,
          ),
        );
      },
      removeFamilyMember: (id) => {
        setFamilyMembers((current) => current.filter((member) => member.id !== id));
      },
      openedVisitId: openedEntry?.collection === 'visits' ? openedEntry.id : null,
      openedEntry,
      openVisit: (id) => setOpenedEntry({ collection: 'visits', id }),
      openDelivery: (id) => setOpenedEntry({ collection: 'delivery_events', id }),
      closeVisit: () => setOpenedEntry(null),
      dismissBanner,
      resolveBannerClick,
      previewDeliveryBanner: () => {
        showBanner(considerDeliveryCandidate({ memory: notifyMemory, eventId: `preview:${Date.now()}` }));
      },
      enableNotifyDemo,
      notifyDemoActive,
      simulateRegisteredMail: async (isHome) => {
        const visit = await visitorDevice.simulateRegisteredMail(isHome);
        setVisits((current) => [visit, ...current]);
        handleVisitAdded(visit);
        return visit;
      },
      simulateLivePointer: (pointer) => {
        skipRemote.current = true;
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(NOTIFY_DEMO_KEY, '1');
        setNotifyDemoActive(true);
        setAuthReady(true);
        setVisitsReady(true);
        setDeliveryReady(true);
        setSettingsReady(true);
        handleLivePointer(pointer);
        if (pointer.sessionId) {
          setDemoSession((current) =>
            deriveLiveSession(pointer.sessionId!, pointer.status || 'ai_handling', current?.id === pointer.sessionId ? current.messages : [], current?.id === pointer.sessionId ? current.commands : []),
          );
        } else if (pointer.status === 'ended' || pointer.status === 'closed') {
          setDemoSession((current) => (current ? deriveLiveSession(current.id, 'ended', current.messages, current.commands) : current));
        }
      },
      simulateLiveSession: (session) => {
        skipRemote.current = true;
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(NOTIFY_DEMO_KEY, '1');
        setNotifyDemoActive(true);
        setDemoSession(session);
      },
      sendDemoCommand: async (command) => {
        const failed = command.type === 'say' && demoFailSay.current;
        if (command.type === 'say') demoFailSay.current = false;
        const commandId = `demo-${Date.now()}`;
        setDemoSession((current) => {
          if (!current) return current;
          const nextCommand = {
            id: commandId,
            type: command.type,
            status: 'pending' as const,
            text: command.type === 'say' ? command.text : null,
          };
          return deriveLiveSession(current.id, current.status, current.messages, [...current.commands, nextCommand]);
        });
        if (typeof window === 'undefined') return;
        window.setTimeout(() => {
          setDemoSession((current) => {
            if (!current) return current;
            const commands = [...current.commands];
            const index = [...commands].reverse().findIndex((item) => item.type === command.type);
            if (index >= 0) {
              commands[commands.length - 1 - index] = {
                ...commands[commands.length - 1 - index],
                status: failed ? 'failed' : 'done',
              };
            }
            const messages =
              command.type === 'say' && !failed
                ? [...current.messages, { id: commandId, seq: current.messages.length + 1, role: 'user' as const, text: command.text }]
                : current.messages;
            const sessionStatus =
              command.type === 'end' && !failed ? 'ended' : command.type === 'takeover' && !failed ? 'user_handling' : current.status;
            return deriveLiveSession(current.id, sessionStatus, messages, commands);
          });
        }, command.type === 'say' ? 700 : 800);
      },
      armDemoSayFailure,
      resolveDemoCommand: (type, status, sessionStatus) => {
        setDemoSession((current) => {
          if (!current) return current;
          const commands = [...current.commands];
          const index = [...commands].reverse().findIndex((item) => item.type === type);
          if (index >= 0) commands[commands.length - 1 - index] = { ...commands[commands.length - 1 - index], status };
          return deriveLiveSession(current.id, sessionStatus ?? current.status, current.messages, commands);
        });
      },
      simulateVisitSaved: (visit) => {
        skipRemote.current = true;
        if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(NOTIFY_DEMO_KEY, '1');
        setNotifyDemoActive(true);
        setVisits((current) => [visit, ...current.filter((item) => item.id !== visit.id)]);
        handleVisitAdded(visit);
      },
      simulateDeliveryCandidate: (event) => {
        skipRemote.current = true;
        setDeliveryEvents((current) => [event, ...current.filter((item) => item.eventId !== event.eventId)]);
        setDemoDelivery(event);
        showBanner(considerDeliveryCandidate({ memory: notifyMemory, eventId: event.eventId }));
      },
      simulateReconnect: () => {
        persistNotificationMemory(notifyMemory);
        handleLivePointer(livePointerRef.current);
      },
      rememberDoorbell: (sessionId) => {
        notifyMemory.doorbellShown.add(sessionId);
        persistNotificationMemory(notifyMemory);
      },
    }),
    [
      authAccount,
      authReady,
      banner,
      clearProtectedState,
      demoDelivery,
      demoSession,
      enableNotifyDemo,
      notifyDemoActive,
      armDemoSayFailure,
      flashGalleryToast,
      galleryToastVisible,
      deliveryError,
      deliveryEvents,
      deliveryReady,
      dismissBanner,
      familyMembers,
      handleLivePointer,
      handleVisitAdded,
      openedEntry,
      preparingMessage,
      resolveBannerClick,
      settingsError,
      settingsReady,
      showBanner,
      teamAccess,
      voiceError,
      voiceGender,
      voiceReady,
      user,
      visits,
      visitsError,
      visitsReady,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error('useAppState must be used within AppStateProvider');
  return context;
}
