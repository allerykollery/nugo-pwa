const LOCAL_PAGE = 'http://192.168.45.36:8889/cam';
const DEFAULT_WHEP = 'https://kimyoonseo.tailbe9da0.ts.net/cam/whep';
const DEFAULT_VIDEO_ONLY_WHEP = 'https://kimyoonseo.tailbe9da0.ts.net/cam_video/whep';

export const doorStreamConfig = {
  pageUrl: process.env.EXPO_PUBLIC_DOOR_PAGE_URL || LOCAL_PAGE,
  whepUrl: process.env.EXPO_PUBLIC_DOOR_WHEP_URL || DEFAULT_WHEP,
  videoOnlyWhepUrl: process.env.EXPO_PUBLIC_DOOR_VIDEO_WHEP_URL || DEFAULT_VIDEO_ONLY_WHEP,
};
