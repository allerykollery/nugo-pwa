import { formatDayLabel } from '@/lib/visits';
import type { DeliveryEvent } from '@/types/delivery';
import type { Visit } from '@/types/domain';

export type HistoryItem =
  | { key: string; createdAt: string; kind: 'visit'; visit: Visit }
  | { key: string; createdAt: string; kind: 'delivery'; delivery: DeliveryEvent };

export function mergeHistoryItems(visits: Visit[], deliveries: DeliveryEvent[]): HistoryItem[] {
  const items: HistoryItem[] = [
    ...visits.map((visit) => ({
      key: `visits:${visit.id}`,
      createdAt: visit.createdAt,
      kind: 'visit' as const,
      visit,
    })),
    ...deliveries.map((delivery) => ({
      key: `delivery_events:${delivery.eventId}`,
      createdAt: delivery.startedAt,
      kind: 'delivery' as const,
      delivery,
    })),
  ];
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function groupHistoryItems(items: HistoryItem[]) {
  const groups: { label: string; items: HistoryItem[] }[] = [];
  for (const item of items) {
    const label = formatDayLabel(item.createdAt);
    const current = groups.at(-1);
    if (current?.label === label) current.items.push(item);
    else groups.push({ label, items: [item] });
  }
  return groups;
}
