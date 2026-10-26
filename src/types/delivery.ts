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

export type AppBannerKind = 'delivery' | 'registered_mail';

export interface AppBanner {
  id: string;
  kind: AppBannerKind;
  title: string;
  body: string;
  target: { collection: 'visits' | 'delivery_events'; id: string };
}
