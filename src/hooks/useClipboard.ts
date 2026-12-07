import { useEffect, useState } from 'react';

const COPIED_FEEDBACK_MS = 2000;

/**
 * Copies text to the clipboard and tracks what was just copied (for two
 * seconds) or whether copying failed (until the next attempt). Keeping the
 * copied text lets the caller confirm only while it is still what is on screen.
 */
export function useClipboard() {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  // "Copiado!" replaces the button label for a moment, then the button resets.
  useEffect(() => {
    if (copiedText === null) return;
    const timer = setTimeout(() => {
      setCopiedText(null);
    }, COPIED_FEEDBACK_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [copiedText]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setFailed(false);
      setCopiedText(text);
    } catch (error) {
      console.error('Failed to copy', error);
      setCopiedText(null);
      setFailed(true);
    }
  }

  return { copy, copiedText, failed };
}
