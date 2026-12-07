export const INVITE_MAX_LENGTH = 300;

/**
 * Puts the optional invite above the link, so whoever receives it knows what
 * the link does before tapping it. Receives the final URL, so it works the
 * same for any link. A blank invite leaves only the link.
 */
export function buildShareText(invite: string, url: string): string {
  const text = invite.trim();
  return text === '' ? url : `${text}\n\n${url}`;
}

/**
 * Picks what the share button sends: the QR code image with the text when the
 * device can share files (as phones do), or only the text. Returns null when
 * the browser has no share sheet, so the button is not shown.
 */
export function getShareData(text: string, image: File | null): ShareData | null {
  if (!('share' in navigator)) return null;

  if (image) {
    const withImage: ShareData = { files: [image], text };
    if ('canShare' in navigator && navigator.canShare(withImage)) return withImage;
  }
  return { text };
}
