import { doc, getDoc, setDoc } from 'firebase/firestore';

import { mockUser } from '@/data/mockData';
import { getFirebaseDb, isFirebaseConfigured } from '@/services/firebase';
import type { User } from '@/types/domain';

export interface UsersRepository {
  get(id: string): Promise<User>;
  update(user: User): Promise<void>;
}

class MockUsersRepository implements UsersRepository {
  async get() {
    return { ...mockUser };
  }

  async update(_user: User) {
    // The app state owns mock persistence during this prototype stage.
  }
}

class FirestoreUsersRepository implements UsersRepository {
  async get(id: string) {
    const snapshot = await getDoc(doc(getFirebaseDb(), 'users', id));
    if (!snapshot.exists()) throw new Error('사용자 정보를 찾을 수 없습니다.');
    return snapshot.data() as User;
  }

  async update(user: User) {
    await setDoc(doc(getFirebaseDb(), 'users', user.id), user, { merge: true });
  }
}

export const usersRepository: UsersRepository = isFirebaseConfigured
  ? new FirestoreUsersRepository()
  : new MockUsersRepository();
