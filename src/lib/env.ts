// Small device checks. Feature detection where possible; the iOS check exists
// only to decide whether to show the "Tambahkan ke Layar Utama" hint.

export function isIOS(nav: Navigator = navigator): boolean {
  const ua = nav.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  // iPadOS reports itself as a Mac; touch support gives it away.
  return /Macintosh/i.test(ua) && (nav.maxTouchPoints ?? 0) > 1;
}

/** True when running as an installed home-screen web app. */
export function isStandalone(win: Window = window): boolean {
  const nav = win.navigator as Navigator & { standalone?: boolean };
  return nav.standalone === true || win.matchMedia?.('(display-mode: standalone)').matches === true;
}
