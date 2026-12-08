export type VideoAspect = '16:9' | '4:3';

export function aspectRatioValue(aspect: VideoAspect) {
  return aspect === '4:3' ? 4 / 3 : 16 / 9;
}

export function testPatternSize(aspect: VideoAspect) {
  return aspect === '4:3' ? { width: 640, height: 480 } : { width: 640, height: 360 };
}

export function aspectFromSize(width: number, height: number): VideoAspect {
  if (!width || !height) return '16:9';
  return width / height < 1.5 ? '4:3' : '16:9';
}
