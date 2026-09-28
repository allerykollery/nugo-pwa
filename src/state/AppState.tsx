import { createContext, type PropsWithChildren, useContext, useMemo, useState } from 'react';

import { mockUser, mockVisits } from '@/data/mockData';
import { visitorDevice } from '@/services/visitorDevice';
import type { User, Visit } from '@/types/domain';

interface AppStateValue {
  user: User;
  visits: Visit[];
  setIsHome: (isHome: boolean) => void;
  setName: (name: string) => void;
  setPushToken: (token: string) => void;
  simulateRegisteredMail: (isHome: boolean) => Promise<Visit>;
}

const AppStateContext = createContext<AppStateValue | null>(null);

export function AppStateProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<User>(mockUser);
  const [visits, setVisits] = useState<Visit[]>(mockVisits);

  const value = useMemo<AppStateValue>(
    () => ({
      user,
      visits,
      setIsHome: (isHome) => setUser((current) => ({ ...current, isHome })),
      setName: (name) => setUser((current) => ({ ...current, name })),
      setPushToken: (pushToken) => setUser((current) => ({ ...current, pushToken })),
      simulateRegisteredMail: async (isHome) => {
        const visit = await visitorDevice.simulateRegisteredMail(isHome);
        setVisits((current) => [visit, ...current]);
        return visit;
      },
    }),
    [user, visits],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState() {
  const context = useContext(AppStateContext);
  if (!context) throw new Error('useAppState must be used within AppStateProvider');
  return context;
}
