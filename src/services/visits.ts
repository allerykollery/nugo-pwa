import {
  collection,
  getDocs,
  orderBy,
  query,
  setDoc,
  doc,
} from 'firebase/firestore';

import { mockVisits } from '@/data/mockData';
import { getFirebaseDb, isFirebaseConfigured } from '@/services/firebase';
import type { Visit } from '@/types/domain';

export interface VisitsRepository {
  list(): Promise<Visit[]>;
  save(visit: Visit): Promise<void>;
}

class MockVisitsRepository implements VisitsRepository {
  async list() {
    return [...mockVisits];
  }

  async save(_visit: Visit) {
    // The app state owns mock persistence during this prototype stage.
  }
}

class FirestoreVisitsRepository implements VisitsRepository {
  async list() {
    const snapshot = await getDocs(
      query(collection(getFirebaseDb(), 'visits'), orderBy('createdAt', 'desc')),
    );
    return snapshot.docs.map((item) => item.data() as Visit);
  }

  async save(visit: Visit) {
    await setDoc(doc(getFirebaseDb(), 'visits', visit.id), visit);
  }
}

export const visitsRepository: VisitsRepository = isFirebaseConfigured
  ? new FirestoreVisitsRepository()
  : new MockVisitsRepository();
