export type VisitType = 'registered_mail' | 'delivery' | 'guest' | 'unknown';

export type VisitStatus = 'completed' | 'action_required' | 'declined';

export interface User {
  id: string;
  name: string;
  isHome: boolean;
  pushToken: string | null;
}

export interface Visit {
  id: string;
  type: VisitType;
  visitorTranscript: string;
  recipientName: string | null;
  recipientMatched: boolean;
  aiResponse: string;
  summary: string;
  requiresAction: boolean;
  createdAt: string;
  status: VisitStatus;
}

export interface VisitorDetectedEvent {
  eventId: string;
  deviceId: string;
  capturedAt: string;
  visitorTranscript: string;
  recipientName?: string;
  imageUrl?: string;
}

export interface VisitorDeviceGateway {
  simulateRegisteredMail(isHome: boolean): Promise<Visit>;
}
