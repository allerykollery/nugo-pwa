export type ReportMonthId = '2026-11' | '2026-10' | '2026-09';

export interface VisitTypeMetric {
  label: string;
  value: number;
}

export interface MonthlyReportData {
  id: ReportMonthId;
  monthLabel: string;
  shortMonthLabel: string;
  totalVisits: number;
  visitTypes: VisitTypeMetric[];
  previousMonthLabel: string;
  previousParcels: number;
  parcels: number;
  registeredReceived: number;
  registeredTotal: number;
  inspectionVisits: number;
  unconfirmedVisits: number;
  busiestWeekday: string;
  busiestTime: string;
  busiestDateNumber: string;
  busiestDateLabel: string;
  busiestDoorbells: number;
  awayVisits: number;
  handledAwayVisits: number;
  totalResponses: number;
  soloResponses: number;
  interventionResponses: number;
  savedMinutes: number;
  responseMinutes: number;
  averageStaySeconds: number;
  longStayVisits: number;
}

export interface ReportMonthOption {
  id: ReportMonthId;
  label: string;
}

export const reportMonthOptions: ReportMonthOption[] = [
  { id: '2026-11', label: '2026년 11월' },
  { id: '2026-10', label: '2026년 10월' },
  { id: '2026-09', label: '2026년 9월' },
];

const reports: Partial<Record<ReportMonthId, MonthlyReportData>> = {
  '2026-11': {
    id: '2026-11',
    monthLabel: '2026년 11월',
    shortMonthLabel: '11월',
    totalVisits: 23,
    visitTypes: [
      { label: '택배', value: 13 },
      { label: '일반 방문', value: 5 },
      { label: '등기', value: 3 },
      { label: '점검', value: 1 },
      { label: '기타', value: 1 },
    ],
    previousMonthLabel: '10월',
    previousParcels: 9,
    parcels: 13,
    registeredReceived: 2,
    registeredTotal: 3,
    inspectionVisits: 1,
    unconfirmedVisits: 2,
    busiestWeekday: '수요일',
    busiestTime: '오후 2–4시',
    busiestDateNumber: '11.12',
    busiestDateLabel: '11월 12일 목요일',
    busiestDoorbells: 5,
    awayVisits: 7,
    handledAwayVisits: 4,
    totalResponses: 20,
    soloResponses: 16,
    interventionResponses: 4,
    savedMinutes: 32,
    responseMinutes: 18,
    averageStaySeconds: 40,
    longStayVisits: 1,
  },
  '2026-10': {
    id: '2026-10',
    monthLabel: '2026년 10월',
    shortMonthLabel: '10월',
    totalVisits: 18,
    visitTypes: [
      { label: '택배', value: 9 },
      { label: '일반 방문', value: 4 },
      { label: '등기', value: 2 },
      { label: '점검', value: 2 },
      { label: '기타', value: 1 },
    ],
    previousMonthLabel: '9월',
    previousParcels: 7,
    parcels: 9,
    registeredReceived: 1,
    registeredTotal: 2,
    inspectionVisits: 2,
    unconfirmedVisits: 1,
    busiestWeekday: '금요일',
    busiestTime: '오전 10–12시',
    busiestDateNumber: '10.23',
    busiestDateLabel: '10월 23일 금요일',
    busiestDoorbells: 4,
    awayVisits: 5,
    handledAwayVisits: 3,
    totalResponses: 15,
    soloResponses: 11,
    interventionResponses: 4,
    savedMinutes: 22,
    responseMinutes: 14,
    averageStaySeconds: 35,
    longStayVisits: 0,
  },
};

export function getMonthlyReport(id: ReportMonthId) {
  return reports[id] ?? null;
}
