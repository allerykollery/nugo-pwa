import type { Visit, VisitType } from '@/types/domain';

export const visitTitles: Record<VisitType, string> = {
  registered_mail: '등기 방문',
  delivery: '택배 방문',
  delivery_food: '음식 배달',
  guest: '일반 방문',
  unknown: '이상 상황',
};

export const visitEmoji: Record<VisitType, string> = {
  registered_mail: '✉️',
  delivery: '📦',
  delivery_food: '🍱',
  guest: '👋',
  unknown: '🛡️',
};

export const visitTypeLabels = visitTitles;

export type BadgeTone = 'warning' | 'success' | 'danger';

export function historyBadge(visit: Visit): { label: string; tone: BadgeTone } {
  if (visit.riskLevel !== 'normal') return { label: '확인 필요', tone: 'danger' };
  if (visit.status === 'declined') return { label: '재배달 안내', tone: 'success' };
  if (visit.status === 'completed') return { label: 'AI 응대 완료', tone: 'success' };
  return { label: '직접 대응 필요', tone: 'warning' };
}

export function homeBadge(visit: Visit): { label: string; tone: BadgeTone } {
  if (visit.type === 'registered_mail' && visit.requiresAction && visit.riskLevel === 'normal') {
    return { label: '수취인 확인 필요', tone: 'warning' };
  }
  return historyBadge(visit);
}

export function mediaLabel(visit: Visit) {
  if (visit.media.type === 'video') return `영상 ${visit.media.durationSeconds ?? 0}초`;
  return '사진 1장';
}

export function formatClock(value: string) {
  return new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(value));
}

export function formatDayLabel(value: string) {
  const start = (target: Date) => {
    const copy = new Date(target);
    copy.setHours(0, 0, 0, 0);
    return copy.getTime();
  };
  const diff = Math.round((start(new Date()) - start(new Date(value))) / 86_400_000);
  if (diff === 0) return '오늘';
  if (diff === 1) return '어제';
  const date = new Date(value);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

export function formatVisitTime(value: string, includeDate = false) {
  return includeDate ? `${formatDayLabel(value)} ${formatClock(value)}` : formatClock(value);
}

export function sortVisits(visits: Visit[]) {
  return [...visits].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function groupVisits(visits: Visit[]) {
  const groups: { label: string; visits: Visit[] }[] = [];
  for (const visit of sortVisits(visits)) {
    const label = formatDayLabel(visit.createdAt);
    const current = groups.at(-1);
    if (current?.label === label) current.visits.push(visit);
    else groups.push({ label, visits: [visit] });
  }
  return groups;
}
