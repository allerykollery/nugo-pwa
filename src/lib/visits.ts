import type { Visit, VisitStatus, VisitType } from '@/types/domain';

export const visitTypeLabels: Record<VisitType, string> = {
  registered_mail: '등기',
  delivery: '택배',
  delivery_food: '배달 음식',
  guest: '일반 방문',
  unknown: '이상 감지',
};

export const visitStatusLabels: Record<VisitStatus, string> = {
  completed: '대응 완료',
  action_required: '직접 대응 필요',
  declined: '재방문 요청',
};

export function formatVisitTime(value: string, includeDate = false) {
  return new Intl.DateTimeFormat('ko-KR', {
    month: includeDate ? 'short' : undefined,
    day: includeDate ? 'numeric' : undefined,
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

export function sortVisits(visits: Visit[]) {
  return [...visits].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
