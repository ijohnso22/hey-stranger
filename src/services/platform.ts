import { Platform } from 'react-native';

export const isWeb = Platform.OS === 'web';
/** True inside an embedded preview frame, where links to the phone/messages apps and downloads are blocked. */
export const inPreviewFrame = (() => {
  if (!isWeb) return false;
  try { return window.self !== window.top; } catch { return true; }
})();
/** True when installed to the Home Screen and opened from its icon. */
export const isStandalone = isWeb && typeof window !== 'undefined' && (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true);
