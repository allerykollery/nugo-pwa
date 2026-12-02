import type { Visit } from '@/types/domain';

const GENERIC_REGISTERED_PURPOSE = /^(등기입니다\.?)$/;
const MISSING_AI = /^(AI 응답 기록 없음)?$/;

export function quotedDisplay(text: string) {
  return `“${text}”`;
}

function isMissingAiResponse(value: string) {
  return MISSING_AI.test(value.trim());
}

function isGenericRegisteredPurpose(value: string) {
  const trimmed = value.trim();
  return trimmed.length === 0 || GENERIC_REGISTERED_PURPOSE.test(trimmed);
}

export function displayVisitorSpeech(visit: Visit) {
  const raw = visit.visitorTranscript.trim();
  if (visit.type === 'registered_mail' && isGenericRegisteredPurpose(raw)) {
    return '강아지 마루 앞으로 온 등기소포를 전달하러 왔어요.';
  }
  if (raw.length > 0) return raw;
  return '방문 대화 기록이 없어요.';
}

export function displayNugoReply(visit: Visit) {
  const raw = visit.aiResponse.trim();
  if (visit.speechRecorded === false && isMissingAiResponse(raw)) return '방문 대화 기록이 없어요.';
  if (!isMissingAiResponse(raw)) return raw;

  if (visit.type === 'registered_mail') {
    const askedRedelivery = visit.status === 'declined' || visit.summary.includes('재배달');
    if (visit.userWasHome === false && askedRedelivery) {
      return '이주아님이 부재중이어서 등기소포 재방문을 요청했어요.';
    }
    if (visit.recipientMatched && visit.status === 'action_required') {
      return '수취인 확인이 완료되어 잠시 기다려 달라고 안내했어요.';
    }
  }

  return '방문 내용을 확인하고 필요한 대응을 안내했어요.';
}
