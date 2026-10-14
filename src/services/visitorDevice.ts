import type { Visit, VisitorDeviceGateway } from '@/types/domain';

class MockVisitorDeviceGateway implements VisitorDeviceGateway {
  async simulateRegisteredMail(isHome: boolean): Promise<Visit> {
    const createdAt = new Date().toISOString();
    const id = `visit-${Date.now()}`;

    if (!isHome) {
      return {
        id,
        type: 'registered_mail',
        visitorTranscript: '등기입니다.',
        recipientName: null,
        recipientMatched: false,
        aiResponse: '현재 수령이 어려우니 재배달 부탁드립니다.',
        summary: '외출 상태 · 재배달 요청',
        requiresAction: false,
        createdAt,
        status: 'declined',
        riskLevel: 'normal',
        userWasHome: false,
        media: {
          type: 'photo',
          uri: null,
          capturedAt: createdAt,
        },
      };
    }

    return {
      id,
      type: 'registered_mail',
      visitorTranscript: '등기입니다. 수취인은 윤서입니다.',
      recipientName: '윤서',
      recipientMatched: true,
      aiResponse: '수취인 확인이 완료되었습니다. 잠시만 기다려주세요.',
      summary: '수취인 확인 완료 · 직접 대응 필요',
      requiresAction: true,
      createdAt,
      status: 'action_required',
      riskLevel: 'normal',
      userWasHome: true,
      media: {
        type: 'photo',
        uri: null,
        capturedAt: createdAt,
      },
    };
  }
}

// Replace only this binding with an HTTP/WebSocket gateway when the Raspberry Pi
// backend is available. UI code depends on VisitorDeviceGateway, not transport details.
export const visitorDevice: VisitorDeviceGateway = new MockVisitorDeviceGateway();
