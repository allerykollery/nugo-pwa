export const FREQUENT_PHRASE_COUNT = 4;

export const DEFAULT_QUICK_PHRASES = [
  '잠시만요',
  '네?',
  '한번만 다시 말씀해 주세요.',
  '지금은 나가기 어렵습니다. 죄송합니다.',
  '죄송하지만 관심 없습니다.',
  '네, 감사합니다.',
  '네, 수고하세요',
  '현관 앞 상황은 지금 카메라로 녹화중 입니다.',
] as const;

const STORAGE_KEY = 'nugo-quick-phrases';

export function readQuickPhrases() {
  if (typeof localStorage === 'undefined') return [...DEFAULT_QUICK_PHRASES];
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '');
    if (!Array.isArray(parsed) || parsed.length !== DEFAULT_QUICK_PHRASES.length) return [...DEFAULT_QUICK_PHRASES];
    if (!parsed.every((item) => typeof item === 'string')) return [...DEFAULT_QUICK_PHRASES];
    return parsed as string[];
  } catch {
    return [...DEFAULT_QUICK_PHRASES];
  }
}

export function writeQuickPhrases(phrases: string[]) {
  if (phrases.length !== DEFAULT_QUICK_PHRASES.length) return;
  if (typeof localStorage === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(phrases.map((item) => item.trim())));
}
