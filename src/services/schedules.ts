import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  where,
  type Unsubscribe,
} from 'firebase/firestore';

import { daysInMonth, seoulWallToDate, seoulYmd } from '@/lib/seoulTime';
import { getFirebaseDb } from '@/services/firebase';

export const SCHEDULE_TYPES = ['parcel', 'repair', 'inspection', 'installation', 'other'] as const;
export type ScheduleType = (typeof SCHEDULE_TYPES)[number];

export const scheduleTypeLabels: Record<ScheduleType, string> = {
  parcel: '택배',
  repair: '수리',
  inspection: '점검',
  installation: '설치',
  other: '기타',
};

export interface VisitSchedule {
  id: string;
  title: string;
  type: ScheduleType;
  startAt: string;
  endAt: string;
}

export function countSchedulesByDay(items: VisitSchedule[]) {
  const counts = new Map<string, number>();
  for (const item of items) {
    const day = seoulYmd(new Date(item.startAt));
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return counts;
}

function isScheduleType(value: unknown): value is ScheduleType {
  return typeof value === 'string' && SCHEDULE_TYPES.includes(value as ScheduleType);
}

export function mapSchedule(id: string, data: Record<string, unknown>): VisitSchedule | null {
  const start = data.startAt instanceof Timestamp ? data.startAt.toDate() : null;
  const end = data.endAt instanceof Timestamp ? data.endAt.toDate() : null;
  if (!start || !end || !isScheduleType(data.type) || typeof data.title !== 'string' || !data.title.trim()) return null;
  return {
    id,
    title: data.title.trim(),
    type: data.type,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
  };
}

export function subscribeSchedules(
  year: number,
  month: number,
  onData: (items: VisitSchedule[]) => void,
  onError: (message: string) => void,
): Unsubscribe {
  const start = Timestamp.fromDate(seoulWallToDate(year, month, 1, 0, 0));
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  const end = Timestamp.fromDate(seoulWallToDate(nextYear, nextMonth, 1, 0, 0));
  return onSnapshot(
    query(
      collection(getFirebaseDb(), 'visit_schedules'),
      where('startAt', '>=', start),
      where('startAt', '<', end),
      orderBy('startAt', 'asc'),
    ),
    (snapshot) => {
      onData(
        snapshot.docs.flatMap((item) => {
          const schedule = mapSchedule(item.id, item.data() as Record<string, unknown>);
          return schedule ? [schedule] : [];
        }),
      );
    },
    (error) => {
      console.error('[visit_schedules:read]', error.code, error.message);
      onError('일정을 불러오지 못했어요.');
    },
  );
}

export async function saveSchedule(input: {
  id?: string;
  title: string;
  type: ScheduleType;
  start: Date;
  end: Date;
}) {
  const ref = input.id
    ? doc(getFirebaseDb(), 'visit_schedules', input.id)
    : doc(collection(getFirebaseDb(), 'visit_schedules'));
  await setDoc(
    ref,
    {
      title: input.title.trim(),
      type: input.type,
      startAt: Timestamp.fromDate(input.start),
      endAt: Timestamp.fromDate(input.end),
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
  return ref.id;
}

export function removeSchedule(id: string) {
  return deleteDoc(doc(getFirebaseDb(), 'visit_schedules', id));
}

export function monthLength(year: number, month: number) {
  return daysInMonth(year, month);
}
