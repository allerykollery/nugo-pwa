const SEOUL = 'Asia/Seoul';

function pad(value: number) {
  return String(value).padStart(2, '0');
}

export function seoulYmd(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SEOUL,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((part) => part.type === 'year')?.value ?? '1970';
  const month = parts.find((part) => part.type === 'month')?.value ?? '01';
  const day = parts.find((part) => part.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function seoulHm(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SEOUL,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const hour = parts.find((part) => part.type === 'hour')?.value ?? '00';
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '00';
  return `${hour}:${minute}`;
}

export function seoulToday() {
  return seoulYmd(new Date());
}

export function seoulWeekdayIndex(year: number, month: number, day: number) {
  const instant = seoulWallToDate(year, month, day, 12, 0);
  const weekday = new Intl.DateTimeFormat('en-US', { timeZone: SEOUL, weekday: 'short' }).format(instant);
  return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekday);
}

export function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function seoulWallToDate(year: number, month: number, day: number, hour: number, minute: number) {
  return new Date(Date.UTC(year, month - 1, day, hour - 9, minute, 0));
}

export type SeoulPeriod = 'am' | 'pm';

export interface SeoulClock {
  period: SeoulPeriod;
  hour: number;
  minute: number;
}

export function seoulHmToClock(time: string): SeoulClock {
  const clock = /^(\d{2}):(\d{2})$/.exec(time);
  const hour24 = clock ? Number(clock[1]) : 9;
  const minute = clock ? Number(clock[2]) : 0;
  return {
    period: hour24 >= 12 ? 'pm' : 'am',
    hour: hour24 % 12 === 0 ? 12 : hour24 % 12,
    minute,
  };
}

export function seoulClockToHm(clock: SeoulClock) {
  const hour = (clock.hour % 12) + (clock.period === 'pm' ? 12 : 0);
  return `${pad(hour)}:${pad(clock.minute)}`;
}

export function parseSeoulSlot(date: string, time: string) {
  const day = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const clock = /^(\d{2}):(\d{2})$/.exec(time);
  if (!day || !clock) return null;
  const year = Number(day[1]);
  const month = Number(day[2]);
  const dateNumber = Number(day[3]);
  const hour = Number(clock[1]);
  const minute = Number(clock[2]);
  if (month < 1 || month > 12 || hour > 23 || minute > 59) return null;
  if (dateNumber < 1 || dateNumber > daysInMonth(year, month)) return null;
  const result = seoulWallToDate(year, month, dateNumber, hour, minute);
  if (seoulYmd(result) !== date || seoulHm(result) !== time) return null;
  return result;
}

export function formatKoreanDay(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  if (!year || !month || !day) return date;
  return `${year}년 ${month}월 ${day}일`;
}

export function monthKey(year: number, month: number) {
  return `${year}-${pad(month)}`;
}
