import { createContext, type PropsWithChildren, useContext, useEffect, useMemo, useRef, useState } from 'react';

import { visitorDevice } from '@/services/visitorDevice';
import {
  DEFAULT_RECIPIENT_NAME,
  subscribeSettings,
  updateHomeStatus,
  updateRecipientName,
} from '@/services/settings';
import { subscribeVisits } from '@/services/visits';
import type { FamilyMember, User, Visit } from '@/types/domain';

interface AppStateValue {
  user: User;
  visits: Visit[];
  familyMembers: FamilyMember[];
  settingsReady: boolean;
  visitsReady: boolean;
  settingsError: string | null;
  visitsError: string | null;
  setIsHome: (isHome: boolean) => void;
  setName: (name: string) => Promise<void>;
  setPushToken: (token: string) => void;
  addFamilyMember: (relationship: string, name: string) => void;
  updateFamilyMember: (id: string, relationship: string) => void;
  removeFamilyMember: (id: string) => void;
  openedVisitId: string | null;
  openVisit: (id: string) => void;
  closeVisit: () => void;
  simulateRegisteredMail: (isHome: boolean) => Promise<Visit>;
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
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [openedVisitId, setOpenedVisitId] = useState<string | null>(null);
  const [settingsReady, setSettingsReady] = useState(false);
  const [visitsReady, setVisitsReady] = useState(false);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [visitsError, setVisitsError] = useState<string | null>(null);
  const pendingHome = useRef<boolean | null>(null);
  const pendingName = useRef<string | null>(null);

  useEffect(() => {
    return subscribeSettings(
      (settings) => {
        const remoteHome = settings.homeStatus === 'home';
        if (pendingHome.current === remoteHome) pendingHome.current = null;
        if (pendingName.current === settings.recipientName) pendingName.current = null;
        setUser((current) => ({
          ...current,
          name: pendingName.current ?? settings.recipientName,
          isHome: pendingHome.current ?? remoteHome,
        }));
        setSettingsReady(true);
        setSettingsError(null);
      },
      () => {
        setSettingsReady(true);
        setSettingsError('상태를 불러오지 못했어요.');
      },
    );
  }, []);

  useEffect(() => {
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
    );
  }, []);

  const value = useMemo<AppStateValue>(
    () => ({
      user,
      visits,
      familyMembers,
      settingsReady,
      visitsReady,
      settingsError,
      visitsError,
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
      openedVisitId,
      openVisit: setOpenedVisitId,
      closeVisit: () => setOpenedVisitId(null),
      simulateRegisteredMail: async (isHome) => {
        const visit = await visitorDevice.simulateRegisteredMail(isHome);
        setVisits((current) => [visit, ...current]);
        return visit;
      },
    }),
    [familyMembers, openedVisitId, settingsError, settingsReady, user, visits, visitsError, visitsReady],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error('useAppState must be used within AppStateProvider');
  return context;
}
