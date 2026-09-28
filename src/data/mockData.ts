import type { User, Visit } from '@/types/domain';

export const mockUser: User = {
  id: 'user-yoonseo',
  name: '윤서',
  isHome: true,
  pushToken: null,
};

export const mockVisits: Visit[] = [
  {
    id: 'visit-registered-mail',
    type: 'registered_mail',
    visitorTranscript: '등기입니다. 수취인은 윤서 님입니다.',
    recipientName: '윤서',
    recipientMatched: true,
    aiResponse: '수취인 확인이 완료되었습니다. 잠시만 기다려주세요.',
    summary: '수취인 확인 완료 · 직접 대응 필요',
    requiresAction: true,
    createdAt: '2026-09-28T14:42:00.000Z',
    status: 'action_required',
    riskLevel: 'normal',
    media: {
      type: 'photo',
      uri: null,
      capturedAt: '2026-09-28T14:41:52.000Z',
    },
  },
  {
    id: 'visit-food-delivery',
    type: 'delivery_food',
    visitorTranscript: '주문하신 음식 배달 왔습니다.',
    recipientName: null,
    recipientMatched: false,
    aiResponse: '문 앞에 놓아주세요. 감사합니다.',
    summary: '문 앞 보관 요청 완료',
    requiresAction: false,
    createdAt: '2026-09-27T09:18:00.000Z',
    status: 'completed',
    riskLevel: 'normal',
    media: {
      type: 'photo',
      uri: null,
      capturedAt: '2026-09-27T09:17:48.000Z',
    },
  },
  {
    id: 'visit-unusual',
    type: 'unknown',
    visitorTranscript: '응답 없이 현관 앞에 머물렀습니다.',
    recipientName: null,
    recipientMatched: false,
    aiResponse: '보안을 위해 접근하지 말아주세요. 영상이 기록 중입니다.',
    summary: '장시간 배회 감지 · 영상 기록',
    requiresAction: true,
    createdAt: '2026-09-25T18:05:00.000Z',
    status: 'action_required',
    riskLevel: 'unusual',
    media: {
      type: 'video',
      uri: null,
      capturedAt: '2026-09-25T18:04:32.000Z',
      durationSeconds: 18,
    },
  },
];
