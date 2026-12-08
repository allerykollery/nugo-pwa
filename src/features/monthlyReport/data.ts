import { visitTitles } from '@/lib/visits';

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
  repairVisits: number;
  unconfirmedVisits: number;
  busiestWeekday: string;
  busiestTime: string;
  busiestDateNumber: string;
  busiestDateLabel: string;
  busiestVisits: number;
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

type ReportSeed = Omit<
  MonthlyReportData,
  'totalVisits' | 'parcels' | 'registeredTotal' | 'inspectionVisits' | 'repairVisits'
>;

function countType(types: VisitTypeMetric[], label: string) {
  return types.find((item) => item.label === label)?.value ?? 0;
}

function makeReport(seed: ReportSeed): MonthlyReportData {
  return {
    ...seed,
    totalVisits: seed.visitTypes.reduce((sum, item) => sum + item.value, 0),
    parcels: countType(seed.visitTypes, visitTitles.delivery),
    registeredTotal: countType(seed.visitTypes, visitTitles.registered_mail),
    inspectionVisits: countType(seed.visitTypes, visitTitles.inspection),
    repairVisits: countType(seed.visitTypes, visitTitles.repair),
  };
}

const reports: Partial<Record<ReportMonthId, MonthlyReportData>> = {
  '2026-11': makeReport({
    id: '2026-11',
    monthLabel: '2026년 11월',
    shortMonthLabel: '11월',
    visitTypes: [
      { label: visitTitles.delivery, value: 11 },
      { label: visitTitles.guest, value: 4 },
      { label: visitTitles.registered_mail, value: 3 },
      { label: visitTitles.inspection, value: 3 },
      { label: visitTitles.repair, value: 2 },
    ],
    previousMonthLabel: '10월',
    previousParcels: 8,
    registeredReceived: 2,
    unconfirmedVisits: 2,
    busiestWeekday: '수요일',
    busiestTime: '오후 2–4시',
    busiestDateNumber: '11.12',
    busiestDateLabel: '11월 12일 목요일',
    busiestVisits: 5,
    awayVisits: 7,
    handledAwayVisits: 4,
    totalResponses: 20,
    soloResponses: 16,
    interventionResponses: 4,
    savedMinutes: 32,
    responseMinutes: 18,
    averageStaySeconds: 40,
    longStayVisits: 1,
  }),
  '2026-10': makeReport({
    id: '2026-10',
    monthLabel: '2026년 10월',
    shortMonthLabel: '10월',
    visitTypes: [
      { label: visitTitles.delivery, value: 8 },
      { label: visitTitles.guest, value: 4 },
      { label: visitTitles.registered_mail, value: 2 },
      { label: visitTitles.inspection, value: 2 },
      { label: visitTitles.repair, value: 2 },
    ],
    previousMonthLabel: '9월',
    previousParcels: 7,
    registeredReceived: 1,
    unconfirmedVisits: 1,
    busiestWeekday: '금요일',
    busiestTime: '오전 10–12시',
    busiestDateNumber: '10.23',
    busiestDateLabel: '10월 23일 금요일',
    busiestVisits: 4,
    awayVisits: 5,
    handledAwayVisits: 3,
    totalResponses: 15,
    soloResponses: 11,
    interventionResponses: 4,
    savedMinutes: 22,
    responseMinutes: 14,
    averageStaySeconds: 35,
    longStayVisits: 0,
  }),
};

export function getMonthlyReport(id: ReportMonthId) {
  return reports[id] ?? null;
}
