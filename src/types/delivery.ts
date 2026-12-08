export type DeliveryEventStatus = 'possible_new_object' | 'no_persistent_scene_change';

export interface DeliveryEvent {
  eventId: string;
  startedAt: string;
  endedAt: string | null;
  afterPhotoLocalPath: string | null;
  afterPhotoGsUrl: string | null;
  newObjectCandidate: boolean;
  status: DeliveryEventStatus;
  uploadedToStorage: boolean;
  uploadCompletedAt: string | null;
}

export type { VisitNotification as AppBanner, NotificationKind as AppBannerKind } from '@/lib/visitNotifications';
