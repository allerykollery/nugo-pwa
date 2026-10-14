import type { User, Visit } from '@/types/domain';

function atOffset(dayOffset: number, hours: number, minutes: number) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hours, minutes, 0, 0);
  return date.toISOString();
}

export const mockUser: User = {
  id: 'user-yoonseo',
  name: '이주아',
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
    createdAt: atOffset(0, 14, 32),
    status: 'action_required',
    riskLevel: 'normal',
    userWasHome: true,
    media: {
      type: 'photo',
      uri: null,
      capturedAt: atOffset(0, 14, 32),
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
    createdAt: atOffset(0, 12, 18),
    status: 'completed',
    riskLevel: 'normal',
    userWasHome: false,
    media: {
      type: 'photo',
      uri: null,
      capturedAt: atOffset(0, 12, 18),
    },
  },
  {
    id: 'visit-registered-away',
    type: 'registered_mail',
    visitorTranscript: '등기입니다.',
    recipientName: null,
    recipientMatched: false,
    aiResponse: '현재 수령이 어려우니 재배달 부탁드립니다.',
    summary: '외출 중이라 재배달을 요청했습니다.',
    requiresAction: false,
    createdAt: atOffset(-1, 16, 5),
    status: 'declined',
    riskLevel: 'normal',
    userWasHome: false,
    media: {
      type: 'photo',
      uri: null,
      capturedAt: atOffset(-1, 16, 5),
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
    createdAt: atOffset(-2, 18, 5),
    status: 'action_required',
    riskLevel: 'unusual',
    userWasHome: false,
    media: {
      type: 'video',
      uri: null,
      capturedAt: atOffset(-2, 18, 5),
      durationSeconds: 18,
    },
  },
];
