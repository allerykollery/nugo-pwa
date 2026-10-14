import { createContext, type PropsWithChildren, useContext, useMemo, useState } from 'react';

import { mockUser, mockVisits } from '@/data/mockData';
import { visitorDevice } from '@/services/visitorDevice';
import type { FamilyMember, User, Visit } from '@/types/domain';

interface AppStateValue {
  user: User;
  visits: Visit[];
  familyMembers: FamilyMember[];
  setIsHome: (isHome: boolean) => void;
  setName: (name: string) => void;
  setPushToken: (token: string) => void;
  addFamilyMember: (relationship: string, name: string) => void;
  updateFamilyMember: (id: string, relationship: string) => void;
  removeFamilyMember: (id: string) => void;
  openedVisitId: string | null;
  openVisit: (id: string) => void;
  closeVisit: () => void;
  simulateRegisteredMail: (isHome: boolean) => Promise<Visit>;
}

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User>(mockUser);
  const [visits, setVisits] = useState<Visit[]>(mockVisits);
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>([]);
  const [openedVisitId, setOpenedVisitId] = useState<string | null>(null);

  const value = useMemo<AppStateValue>(
    () => ({
      user,
      visits,
      familyMembers,
      setIsHome: (isHome) => setUser((current) => ({ ...current, isHome })),
      setName: (name) => setUser((current) => ({ ...current, name })),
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
    [familyMembers, openedVisitId, user, visits],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error('useAppState must be used within AppStateProvider');
  return context;
}
