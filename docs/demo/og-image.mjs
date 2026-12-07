// Renders public/og-image.png: the card that messaging apps and social networks show when someone
// shares the generator's address. It is drawn as HTML and captured by Playwright, so the text uses
// the same look as the app. See README.md in this folder.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright';
import QRCode from 'qrcode';

const ROOT = resolve(import.meta.dirname, '../..');
const OUTPUT = join(ROOT, 'public/og-image.png');
// The size Open Graph cards are designed for (1.91:1).
const SIZE = { width: 1200, height: 630 };
const SITE_URL = 'https://pablosscosta.github.io/whatsapp-link-generator/';
const SITE_LABEL = 'pablosscosta.github.io/whatsapp-link-generator';

// The app's dark theme tokens (src/index.css).
const COLORS = {
  bg: '#0f172a',
  surface: '#1e293b',
  text: '#f1f5f9',
  muted: '#94a3b8',
  primary: '#2dd4bf',
};

await main();

async function main() {
  const html = await cardHtml();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: SIZE, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: 'load' });
    await page.screenshot({ path: OUTPUT, type: 'png' });
    console.log(`Saved ${OUTPUT}`);
  } finally {
    await browser.close();
  }
}

// The QR code points to the generator itself: scanning the card opens the tool.
async function cardHtml() {
  const icon = readFileSync(join(ROOT, 'public/favicon.svg'), 'utf8');
  const qr = await QRCode.toString(SITE_URL, {
    type: 'svg',
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: COLORS.bg, light: '#ffffff' },
  });

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <style>
      * { box-sizing: border-box; margin: 0; }
      body {
        width: ${String(SIZE.width)}px;
        height: ${String(SIZE.height)}px;
        display: flex;
        align-items: center;
        gap: 64px;
        padding: 72px 80px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        color: ${COLORS.text};
        background: ${COLORS.bg};
        border-bottom: 12px solid ${COLORS.primary};
      }
      .text { flex: 1; }
      .icon svg { width: 96px; height: 96px; display: block; }
      h1 { margin-top: 36px; font-size: 64px; line-height: 1.1; letter-spacing: -0.02em; }
      p { margin-top: 24px; font-size: 30px; line-height: 1.4; color: ${COLORS.muted}; }
      .site { margin-top: 40px; font-size: 24px; color: ${COLORS.primary}; }
      .qr {
        flex-shrink: 0;
        padding: 20px;
        border-radius: 24px;
        background: ${COLORS.surface};
      }
      .qr svg { width: 300px; height: 300px; display: block; border-radius: 12px; }
    </style>
  </head>
  <body>
    <div class="text">
      <div class="icon">${icon}</div>
      <h1>Gerador de link para WhatsApp</h1>
      <p>Link e QR code que abrem a conversa com o número certo e uma mensagem pronta.</p>
      <div class="site">${SITE_LABEL}</div>
    </div>
    <div class="qr">${qr}</div>
  </body>
</html>`;
}
