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
  },
  {
    id: 'visit-delivery',
    type: 'delivery',
    visitorTranscript: '주문하신 택배 왔습니다.',
    recipientName: null,
    recipientMatched: false,
    aiResponse: '문 앞에 놓아주세요. 감사합니다.',
    summary: '문 앞 보관 요청 완료',
    requiresAction: false,
    createdAt: '2026-09-27T09:18:00.000Z',
    status: 'completed',
  },
  {
    id: 'visit-guest',
    type: 'guest',
    visitorTranscript: '안녕하세요. 옆집인데 잠깐 인사드리러 왔어요.',
    recipientName: null,
    recipientMatched: false,
    aiResponse: '방문 기록을 남겼습니다. 사용자에게 알려드릴게요.',
    summary: '방문 메시지 저장',
    requiresAction: false,
    createdAt: '2026-09-25T18:05:00.000Z',
    status: 'completed',
  },
];
