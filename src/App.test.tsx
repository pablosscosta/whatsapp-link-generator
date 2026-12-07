import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QRCode from 'qrcode';
import { App } from './App';

const EXPECTED_LINK =
  'https://wa.me/5511900000000?text=Ol%C3%A1!%20Quero%20ser%20atendido%20pela%20Ana.';
const INVITE = 'Fale comigo:';
const EXPECTED_SHARE_TEXT = `${INVITE}\n\n${EXPECTED_LINK}`;

async function generateLink(
  phone: string,
  message = 'Olá! Quero ser atendido pela Ana.',
  user = userEvent.setup(),
) {
  render(<App />);
  await user.type(screen.getByLabelText('Número do WhatsApp'), phone);
  if (message) {
    await user.type(screen.getByLabelText('Mensagem pronta'), message);
  }
  await user.click(screen.getByRole('button', { name: 'Gerar link' }));
  return user;
}

function mockWebShare({ canShareFiles }: { canShareFiles: boolean }) {
  const share = vi.fn<(data: ShareData) => Promise<void>>().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  Object.defineProperty(navigator, 'canShare', {
    value: () => canShareFiles,
    configurable: true,
  });
  return share;
}

describe('App', () => {
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
  });

  it('shows who the client will talk to, the message and the QR code', async () => {
    await generateLink('(11) 90000-0000');

    const result = screen.getByRole('region', { name: 'Seu link está pronto' });
    expect(within(result).getByText('+55 (11) 90000-0000')).toBeInTheDocument();
    expect(within(result).getByText('Olá! Quero ser atendido pela Ana.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir no WhatsApp' })).toHaveAttribute(
      'href',
      EXPECTED_LINK,
    );
    expect(await screen.findByRole('img', { name: 'QR code do link' })).toHaveAttribute(
      'src',
      expect.stringMatching(/^data:image\/svg\+xml/),
    );
  });

  it('replaces the placeholder with the result', async () => {
    await generateLink('(11) 90000-0000');

    expect(screen.queryByText('O link e o QR code aparecem aqui.')).not.toBeInTheDocument();
  });

  it('starts with the result placeholder', () => {
    render(<App />);

    expect(screen.getByText('O link e o QR code aparecem aqui.')).toBeInTheDocument();
  });

  it('shows an error and no link for an invalid number', async () => {
    await generateLink('(20) 90000-0000');

    expect(screen.getByRole('alert')).toHaveTextContent('DDD inválido.');
    expect(screen.getByLabelText('Número do WhatsApp')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.queryByRole('heading', { name: 'Seu link está pronto' })).not.toBeInTheDocument();
  });

  it('asks for the number when it is empty', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Gerar link' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Informe o número do WhatsApp.');
  });

  it('hides the previous result when the form is edited', async () => {
    const user = await generateLink('(11) 90000-0000');
    expect(screen.getByRole('heading', { name: 'Seu link está pronto' })).toBeInTheDocument();

    await user.type(screen.getByLabelText('Mensagem pronta'), ' Obrigado!');

    expect(screen.queryByRole('heading', { name: 'Seu link está pronto' })).not.toBeInTheDocument();
  });

  it('formats the number while it is typed', async () => {
    const user = userEvent.setup();
    render(<App />);
    const phone = screen.getByLabelText('Número do WhatsApp');

    await user.type(phone, '11900000000');

    expect(phone).toHaveValue('(11) 90000-0000');
  });

  it('formats a pasted number with the country code', async () => {
    const user = userEvent.setup();
    render(<App />);
    const phone = screen.getByLabelText('Número do WhatsApp');

    await user.click(phone);
    await user.paste('+5511900000000');

    expect(phone).toHaveValue('+55 (11) 90000-0000');
  });

  // user-event keeps its own caret, so these tests edit the input directly: set the raw value and
  // the caret the browser would have, then fire the input event React listens to.
  function editPhone(raw: string, caret: number, inputType = 'insertText') {
    const phone = screen.getByLabelText<HTMLInputElement>('Número do WhatsApp');
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(phone, raw);
    phone.setSelectionRange(caret, caret);
    fireEvent.input(phone, { inputType });
    return phone;
  }

  it('keeps the caret after a digit typed in the middle', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Número do WhatsApp'), '113000000');

    // "9" typed after "(11) 3" in "(11) 3000-000".
    const phone = editPhone('(11) 39000-000', 7);

    expect(phone).toHaveValue('(11) 3900-0000');
    expect(phone.selectionStart).toBe(7);
  });

  it('deletes the next digit when Delete is pressed before a separator', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText('Número do WhatsApp'), '1190000000');

    // Delete with the caret right before "-" in "(11) 9000-0000" removed only the "-".
    const phone = editPhone('(11) 90000000', 9, 'deleteContentForward');

    expect(phone).toHaveValue('(11) 9000-000');
    expect(phone.selectionStart).toBe(9);
  });

  it('keeps an extra digit visible instead of taking it as a country code', async () => {
    const user = userEvent.setup();
    render(<App />);
    const phone = screen.getByLabelText('Número do WhatsApp');

    await user.type(phone, '119000000001');

    expect(phone).toHaveValue('(11) 90000-00001');
  });

  it('points out an extra digit when the link is generated', async () => {
    await generateLink('119000000001');

    expect(screen.getByRole('alert')).toHaveTextContent('O número deve ter DDD + 8 ou 9 dígitos.');
  });

  it('copies the invite with the link', async () => {
    const user = await generateLink('(11) 90000-0000');

    await user.type(screen.getByLabelText('Texto do convite'), INVITE);
    await user.click(screen.getByRole('button', { name: 'Copiar convite' }));

    expect(screen.getByRole('button', { name: 'Copiado!' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Convite copiado!');
    await expect(navigator.clipboard.readText()).resolves.toBe(EXPECTED_SHARE_TEXT);
  });

  it('stops confirming the copy once the invite is edited', async () => {
    const user = await generateLink('(11) 90000-0000');
    const invite = screen.getByLabelText('Texto do convite');
    await user.type(invite, INVITE);
    await user.click(screen.getByRole('button', { name: 'Copiar convite' }));

    await user.type(invite, '!');

    expect(screen.getByRole('button', { name: 'Copiar convite' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('copies only the link when there is no invite', async () => {
    const user = await generateLink('(11) 90000-0000');

    await user.click(screen.getByRole('button', { name: 'Copiar link' }));

    expect(screen.getByRole('status')).toHaveTextContent('Link copiado!');
    await expect(navigator.clipboard.readText()).resolves.toBe(EXPECTED_LINK);
  });

  it('restores the copy button after two seconds', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({
      advanceTimers: (ms) => {
        vi.advanceTimersByTime(ms);
      },
    });
    await generateLink('(11) 90000-0000', 'Oi', user);
    await user.click(screen.getByRole('button', { name: 'Copiar link' }));
    // Waiting for the confirmation lets React run the effect that starts the 2-second timer,
    // so the clock is only advanced after the timer exists.
    await screen.findByRole('button', { name: 'Copiado!' });

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(screen.getByRole('button', { name: 'Copiar link' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('moves the focus to the result', async () => {
    await generateLink('(11) 90000-0000');

    expect(screen.getByRole('heading', { name: 'Seu link está pronto' })).toHaveFocus();
  });

  it('scrolls to the result when it is not fully visible', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 900,
      bottom: 1500,
    } as DOMRect);
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');

    await generateLink('(11) 90000-0000');

    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start' });
  });

  it('does not scroll when the result is already visible', async () => {
    const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView');

    await generateLink('(11) 90000-0000');

    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('tells the user when copying fails', async () => {
    const user = await generateLink('(11) 90000-0000');
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await user.type(screen.getByLabelText('Texto do convite'), INVITE);
    await user.click(screen.getByRole('button', { name: 'Copiar convite' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível copiar');
    expect(screen.getByRole('textbox', { name: 'Texto para copiar' })).toHaveValue(
      EXPECTED_SHARE_TEXT,
    );
  });

  it('says the chat opens empty when there is no message', async () => {
    await generateLink('11900000000', '');

    expect(screen.getByText('Nenhuma: a conversa abre sem texto.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Abrir no WhatsApp' })).toHaveAttribute(
      'href',
      'https://wa.me/5511900000000',
    );
  });

  it('counts the message characters', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('Mensagem pronta'), 'Oi');

    expect(screen.getByText('2/500')).toBeInTheDocument();
    expect(screen.getByLabelText('Mensagem pronta')).toHaveAccessibleDescription(
      'Opcional. O cliente recebe esse texto já escrito e só precisa tocar em enviar. 2/500 caracteres',
    );
  });

  it('tells the user when the QR code cannot be generated', async () => {
    vi.spyOn(QRCode, 'toString').mockRejectedValue(new Error('too big'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await generateLink('(11) 90000-0000');

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível gerar o QR code');
  });

  it('offers the QR code as PNG and SVG downloads', async () => {
    await generateLink('(11) 90000-0000');

    const png = await screen.findByRole('link', { name: 'Baixar PNG' });
    expect(png).toHaveAttribute('download', 'qrcode-whatsapp.png');
    expect(png).toHaveAttribute('href', expect.stringMatching(/^data:image\/png;base64,/));
    expect(screen.getByRole('link', { name: 'Baixar SVG' })).toHaveAttribute(
      'download',
      'qrcode-whatsapp.svg',
    );
  });

  it('shares the QR code image with the invite and the link when the device supports it', async () => {
    const share = mockWebShare({ canShareFiles: true });
    const user = await generateLink('(11) 90000-0000');
    await screen.findByRole('img', { name: 'QR code do link' });

    await user.type(screen.getByLabelText('Texto do convite'), INVITE);
    await user.click(screen.getByRole('button', { name: 'Compartilhar' }));

    expect(share).toHaveBeenCalledWith({
      files: [expect.objectContaining({ name: 'qrcode-whatsapp.png', type: 'image/png' })],
      text: EXPECTED_SHARE_TEXT,
    });
  });

  it('shares only the text when the device cannot share images', async () => {
    const share = mockWebShare({ canShareFiles: false });
    const user = await generateLink('(11) 90000-0000');
    await screen.findByRole('img', { name: 'QR code do link' });

    await user.type(screen.getByLabelText('Texto do convite'), INVITE);
    await user.click(screen.getByRole('button', { name: 'Compartilhar' }));

    expect(share).toHaveBeenCalledWith({ text: EXPECTED_SHARE_TEXT });
  });

  it('hides the share button when the browser cannot share', async () => {
    await generateLink('(11) 90000-0000');

    expect(screen.queryByRole('button', { name: 'Compartilhar' })).not.toBeInTheDocument();
  });

  it('shows no error when the user closes the share sheet', async () => {
    const share = mockWebShare({ canShareFiles: true });
    share.mockRejectedValue(new DOMException('Share canceled', 'AbortError'));
    const user = await generateLink('(11) 90000-0000');

    await user.click(screen.getByRole('button', { name: 'Compartilhar' }));

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('tells the user when sharing fails', async () => {
    const share = mockWebShare({ canShareFiles: true });
    share.mockRejectedValue(new Error('Share failed'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const user = await generateLink('(11) 90000-0000');

    await user.click(screen.getByRole('button', { name: 'Compartilhar' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível compartilhar. Copie o link ou baixe o QR code.',
    );
  });

  it('starts with an empty invite that shows an example', async () => {
    await generateLink('(11) 90000-0000');

    const invite = screen.getByLabelText('Texto do convite');
    expect(invite).toHaveValue('');
    expect(invite).toHaveAttribute(
      'placeholder',
      'Ex.: Clique no link abaixo e fale comigo pelo WhatsApp.',
    );
  });

  it('shares only the link when there is no invite', async () => {
    const share = mockWebShare({ canShareFiles: false });
    const user = await generateLink('(11) 90000-0000');

    await user.click(screen.getByRole('button', { name: 'Compartilhar' }));

    expect(share).toHaveBeenCalledWith({ text: EXPECTED_LINK });
  });

  it('goes back to copying only the link when the invite is erased', async () => {
    const user = await generateLink('(11) 90000-0000');
    const invite = screen.getByLabelText('Texto do convite');

    await user.type(invite, INVITE);
    await user.clear(invite);
    await user.click(screen.getByRole('button', { name: 'Copiar link' }));

    await expect(navigator.clipboard.readText()).resolves.toBe(EXPECTED_LINK);
  });

  it('keeps the result while the invite is edited', async () => {
    const user = await generateLink('(11) 90000-0000');

    await user.type(screen.getByLabelText('Texto do convite'), '!');

    expect(screen.getByRole('heading', { name: 'Seu link está pronto' })).toBeInTheDocument();
  });

  it('credits the author and links to the source code', () => {
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Gerador de link para WhatsApp' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Pablo Costa' })).toHaveAttribute(
      'href',
      'https://portfolio-pablosscosta.netlify.app/',
    );
    expect(screen.getByRole('link', { name: 'Código no GitHub' })).toHaveAttribute(
      'href',
      'https://github.com/pablosscosta/whatsapp-link-generator',
    );
  });
});
