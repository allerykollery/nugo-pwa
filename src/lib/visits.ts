import { seoulHm, seoulToday, seoulYmd } from '@/lib/seoulTime';
import type { Visit, VisitType } from '@/types/domain';

export const visitTitles: Record<VisitType, string> = {
  registered_mail: '등기 우편',
  delivery: '택배',
  delivery_food: '음식 배달',
  guest: '일반 방문',
  inspection: '점검',
  installation: '설치',
  repair: '수리',
  unconfirmed: '유형 확인 필요',
  unknown: '이상 상황',
};

export const visitEmoji: Record<VisitType, string> = {
  registered_mail: '📮',
  delivery: '📦',
  delivery_food: '🍱',
  guest: '👋',
  inspection: '🔧',
  installation: '🔧',
  repair: '🔧',
  unconfirmed: '❔',
  unknown: '🚨',
};

export const visitTypeLabels = visitTitles;

export type BadgeTone = 'warning' | 'success' | 'danger';

export function historyBadge(visit: Visit): { label: string; tone: BadgeTone } {
  if (visit.riskLevel !== 'normal') return { label: '확인 필요', tone: 'danger' };
  if (visit.status === 'declined') return { label: '재배달 안내', tone: 'success' };
  if (visit.status === 'completed') return { label: '자동응대완료', tone: 'success' };
  return { label: '직접 대응 필요', tone: 'warning' };
}

export function homeBadge(visit: Visit) {
  return historyBadge(visit);
}

export function presenceCopy(wasHome: boolean) {
  return wasHome ? '집에 있었어요' : '외출 중이었어요';
}

export function mediaLabel(visit: Visit) {
  if (visit.media.type === 'video') {
    return typeof visit.media.durationSeconds === 'number' ? `영상 ${visit.media.durationSeconds}초` : '영상';
  }
  return '사진 1장';
}

export function formatClock(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const clock = seoulHm(date);
  return clock === '24:00' ? '00:00' : clock;
}

export function formatDayLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const day = seoulYmd(date);
  if (day === seoulToday()) return '오늘';
  const [, month, dateNumber] = day.split('-');
  return `${Number(month)}월 ${Number(dateNumber)}일`;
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
