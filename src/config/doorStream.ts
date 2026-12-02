const LOCAL_PAGE = 'http://192.168.45.36:8889/cam';
const LOCAL_WHEP = 'http://192.168.45.36:8889/cam/whep';

export const doorStreamConfig = {
  pageUrl: process.env.EXPO_PUBLIC_DOOR_PAGE_URL || LOCAL_PAGE,
  whepUrl: process.env.EXPO_PUBLIC_DOOR_WHEP_URL || LOCAL_WHEP,
};
