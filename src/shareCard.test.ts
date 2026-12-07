import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Guards the share card: crawlers only read the static index.html, so a missing tag or a renamed
// image breaks the preview silently.
const ROOT = resolve(import.meta.dirname, '..');
const SITE_URL = 'https://pablosscosta.github.io/whatsapp-link-generator/';

const html = new DOMParser().parseFromString(
  readFileSync(resolve(ROOT, 'index.html'), 'utf8'),
  'text/html',
);

function meta(property: string): string | null | undefined {
  return html.querySelector(`meta[property="${property}"]`)?.getAttribute('content');
}

describe('share card (Open Graph)', () => {
  it.each(['og:type', 'og:title', 'og:description', 'og:image:alt'])('has %s', (property) => {
    expect(meta(property)).toBeTruthy();
  });

  it('points og:url to the published site', () => {
    expect(meta('og:url')).toBe(SITE_URL);
  });

  it('points og:image to an absolute URL of an image that exists in public/', () => {
    const image = meta('og:image') ?? '';

    expect(image.startsWith(SITE_URL)).toBe(true);
    expect(existsSync(resolve(ROOT, 'public', image.slice(SITE_URL.length)))).toBe(true);
  });

  it('asks for the large image card', () => {
    expect(html.querySelector('meta[name="twitter:card"]')?.getAttribute('content')).toBe(
      'summary_large_image',
    );
  });
});
