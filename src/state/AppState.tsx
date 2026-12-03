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
import type { AppBanner, DeliveryEvent } from '@/types/delivery';
import type { FamilyMember, User, Visit } from '@/types/domain';

export type OpenedEntry = { collection: 'visits' | 'delivery_events'; id: string };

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
  previewDeliveryBanner: () => void;
  simulateRegisteredMail: (isHome: boolean) => Promise<Visit>;
}

const DEMO_BANNER_ID = 'demo:delivery';
const DEMO_SESSION_KEY = 'nugo-demo-delivery-banner';
let demoBannerTimer: ReturnType<typeof setTimeout> | null = null;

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

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User>(initialUser);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [deliveryEvents, setDeliveryEvents] = useState<DeliveryEvent[]>([]);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [openedEntry, setOpenedEntry] = useState<OpenedEntry | null>(null);
  const [settingsReady, setSettingsReady] = useState(false);
  const [visitsReady, setVisitsReady] = useState(false);
  const [deliveryReady, setDeliveryReady] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [settingsAttempt, setSettingsAttempt] = useState(0);
  const [voiceGender, setVoiceGenderState] = useState<VoiceGender | null>(null);
  const [voiceReady, setVoiceReady] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [visitsError, setVisitsError] = useState<string | null>(null);
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [banner, setBanner] = useState<AppBanner | null>(null);
  const [demoDelivery, setDemoDelivery] = useState<DeliveryEvent | null>(null);
  const [galleryToastVisible, setGalleryToastVisible] = useState(false);
  const pendingHome = useRef<boolean | null>(null);
  const galleryToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingName = useRef<string | null>(null);
  const pendingVoice = useRef<VoiceGender | null>(null);
  const authAccountRef = useRef<TeamAccount | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authAccount, setAuthAccount] = useState<TeamAccount | null>(null);
  const confirmedVoice = useRef<VoiceGender | null>(null);
  const voiceRequest = useRef(0);
  const announcedIds = useRef(new Set<string>());
  const bannerQueue = useRef<AppBanner[]>([]);
  const deliveryEventsRef = useRef<DeliveryEvent[]>([]);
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
    announcedIds.current.clear();
    bannerQueue.current = [];
    deliveryEventsRef.current = [];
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
    setDemoDelivery(null);
    setGalleryToastVisible(false);
  }, []);

  const showBanner = useCallback((next: AppBanner) => {
    if (announcedIds.current.has(next.id)) return;
    announcedIds.current.add(next.id);
    setBanner((current) => {
      if (!current) return next;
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
    if (!authReady || !teamAccess) return;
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
    if (!authReady || !teamAccess) return;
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
      (visit) => {
        if (visit.type !== 'registered_mail') return;
        showBanner({
          id: `visits:${visit.id}`,
          kind: 'registered_mail',
          title: '등기가 왔어요',
          body: '확인이 필요해요. 눌러서 방문 내용을 확인하세요.',
          target: { collection: 'visits', id: visit.id },
        });
      },
    );
  }, [authReady, showBanner, teamAccess]);

  useEffect(() => {
    if (!authReady || !teamAccess) return;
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
        showBanner({
          id: `delivery_events:${event.eventId}`,
          kind: 'delivery',
          title: '택배가 감지됐어요!',
          body: '눌러서 문 앞 사진을 확인하세요.',
          target: { collection: 'delivery_events', id: event.eventId },
        });
      },
    );
  }, [authReady, showBanner, teamAccess]);

  useEffect(() => {
    if (!teamAccess) return;
    if (!settingsReady || !visitsReady || !deliveryReady) return;
    if (!isDemoQueryEnabled()) return;
    if (typeof sessionStorage !== 'undefined' && sessionStorage.getItem(DEMO_SESSION_KEY) === '1') return;
    if (demoBannerTimer) return;
    sessionStorage.setItem(DEMO_SESSION_KEY, '1');
    const delay = 20_000 + Math.floor(Math.random() * 20_001);
    demoBannerTimer = setTimeout(() => {
      const alreadyAnnounced = [...announcedIds.current].some(
        (id) => id.startsWith('delivery_events:') || id === DEMO_BANNER_ID,
      );
      if (alreadyAnnounced) return;
      const latest = [...deliveryEventsRef.current].sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
      const target = latest ?? LOCAL_DEMO_DELIVERY;
      if (!latest) setDemoDelivery(LOCAL_DEMO_DELIVERY);
      showBanner({
        id: DEMO_BANNER_ID,
        kind: 'delivery',
        title: '택배가 감지됐어요!',
        body: '눌러서 문 앞 사진을 확인하세요.',
        target: { collection: 'delivery_events', id: target.eventId },
      });
    }, delay);
    return () => {
      if (demoBannerTimer) {
        clearTimeout(demoBannerTimer);
        demoBannerTimer = null;
      }
    };
  }, [deliveryReady, settingsReady, showBanner, teamAccess, visitsReady]);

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
      demoDelivery,
      galleryToastVisible,
      flashGalleryToast,
      setIsHome: (isHome) => {
        let previous = !isHome;
        pendingHome.current = isHome;
        setUser((current) => {
          previous = current.isHome;
          return { ...current, isHome };
        });
        void updateHomeStatus(isHome ? 'home' : 'away').catch(() => {
          if (pendingHome.current === isHome) pendingHome.current = null;
          setUser((current) => ({ ...current, isHome: previous }));
          setSettingsError('상태를 저장하지 못했어요.');
        });
      },
      setName: async (name) => {
        pendingName.current = name;
        setUser((current) => ({ ...current, name }));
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
      previewDeliveryBanner: () => {
        const next: AppBanner = {
          id: `preview:${Date.now()}`,
          kind: 'delivery',
          title: '택배가 감지됐어요!',
          body: '눌러서 문 앞 사진을 확인하세요.',
          target: { collection: 'delivery_events', id: '__preview__' },
        };
        setBanner((current) => {
          if (!current) return next;
          bannerQueue.current.push(next);
          return current;
        });
      },
      simulateRegisteredMail: async (isHome) => {
        const visit = await visitorDevice.simulateRegisteredMail(isHome);
        setVisits((current) => [visit, ...current]);
        return visit;
      },
    }),
    [
      authAccount,
      authReady,
      banner,
      clearProtectedState,
      demoDelivery,
      flashGalleryToast,
      galleryToastVisible,
      deliveryError,
      deliveryEvents,
      deliveryReady,
      dismissBanner,
      familyMembers,
      openedEntry,
      settingsError,
      settingsReady,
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
