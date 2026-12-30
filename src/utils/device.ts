export function isMobileDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua)) {
    return true;
  }
  const hasCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return hasCoarsePointer && navigator.maxTouchPoints > 1;
}
