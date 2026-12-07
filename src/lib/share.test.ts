import { buildShareText, getShareData } from './share';

const URL = 'https://wa.me/5511900000000?text=Ol%C3%A1';

describe('buildShareText', () => {
  it('puts the invite above the link, separated by a blank line', () => {
    expect(buildShareText('Fale comigo:', URL)).toBe(`Fale comigo:\n\n${URL}`);
  });

  it('trims the invite', () => {
    expect(buildShareText('  Fale comigo:\n', URL)).toBe(`Fale comigo:\n\n${URL}`);
  });

  it('keeps line breaks inside the invite', () => {
    expect(buildShareText('Oi!\nFale comigo:', URL)).toBe(`Oi!\nFale comigo:\n\n${URL}`);
  });

  it.each(['', '   ', '\n'])('leaves only the link when the invite is blank (%j)', (invite) => {
    expect(buildShareText(invite, URL)).toBe(URL);
  });
});

describe('getShareData', () => {
  const image = new File(['png'], 'qrcode-whatsapp.png', { type: 'image/png' });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
  });

  function mockNavigator({ canShareFiles }: { canShareFiles: boolean }) {
    Object.defineProperty(navigator, 'share', { value: vi.fn(), configurable: true });
    Object.defineProperty(navigator, 'canShare', {
      value: () => canShareFiles,
      configurable: true,
    });
  }

  it('returns null when the browser cannot share', () => {
    expect(getShareData('text', image)).toBeNull();
  });

  it('sends the image with the text when the device can share files', () => {
    mockNavigator({ canShareFiles: true });

    expect(getShareData('text', image)).toEqual({ files: [image], text: 'text' });
  });

  it('sends only the text when the device cannot share files', () => {
    mockNavigator({ canShareFiles: false });

    expect(getShareData('text', image)).toEqual({ text: 'text' });
  });

  it('sends only the text while there is no image', () => {
    mockNavigator({ canShareFiles: true });

    expect(getShareData('text', null)).toEqual({ text: 'text' });
  });
});
