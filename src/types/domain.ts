export type VisitType =
  | 'registered_mail'
  | 'delivery'
  | 'delivery_food'
  | 'guest'
  | 'inspection'
  | 'installation'
  | 'repair'
  | 'unconfirmed'
  | 'unknown';

export type VisitStatus = 'completed' | 'action_required' | 'declined';
export type VisitRiskLevel = 'normal' | 'unusual' | 'threat';
export type VisitMediaType = 'photo' | 'video';

export interface VisitMedia {
  type: VisitMediaType;
  uri: string | null;
  capturedAt: string;
  durationSeconds?: number;
}

export interface User {
  id: string;
  name: string;
  isHome: boolean;
  pushToken: string | null;
}

export interface FamilyMember {
  id: string;
  relationship: string;
  name: string;
}

export interface Visit {
  id: string;
  type: VisitType;
  visitorTranscript: string;
  recipientName: string | null;
  recipientMatched: boolean;
  aiResponse: string;
  speechRecorded?: boolean;
  summary: string;
  requiresAction: boolean;
  createdAt: string;
  status: VisitStatus;
  riskLevel: VisitRiskLevel;
  userWasHome?: boolean;
  sessionId?: string;
  interventionRequested?: boolean;
  media: VisitMedia;
}

export interface VisitorDetectedEvent {
  eventId: string;
  deviceId: string;
  capturedAt: string;
  visitorTranscript: string;
  recipientName?: string;
  imageUrl?: string;
  videoUrl?: string;
}

export interface VisitorDeviceGateway {
  simulateRegisteredMail(isHome: boolean): Promise<Visit>;
}
