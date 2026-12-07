import { useState } from 'react';
import { useClipboard } from '../hooks/useClipboard';
import type { QrCodeState } from '../hooks/useQrCode';
import { useShare } from '../hooks/useShare';
import { QR_FILE_NAME } from '../lib/qrCode';
import { buildShareText, getShareData, INVITE_MAX_LENGTH } from '../lib/share';
import type { WhatsAppLink } from '../lib/whatsappLink';

type ResultActionsProps = {
  link: WhatsAppLink;
  qrCode: QrCodeState;
};

export function ResultActions({ link, qrCode }: ResultActionsProps) {
  const [invite, setInvite] = useState('');
  const { copy, copiedText, failed: copyFailed } = useClipboard();
  const { share, failed: shareFailed } = useShare();

  // Copy and share send the same text, so the invite field is the single source of truth.
  const shareText = buildShareText(invite, link.url);
  const hasInvite = invite.trim() !== '';
  const copyTarget = hasInvite ? 'convite' : 'link';
  // Editing the invite after copying makes the confirmation stale, so it goes away.
  const copied = copiedText === shareText;
  const shareData = getShareData(
    shareText,
    qrCode.status === 'ready' ? qrCode.images.pngFile : null,
  );

  return (
    <>
      <div className="field invite">
        <label htmlFor="invite">Texto do convite</label>
        <textarea
          id="invite"
          rows={3}
          maxLength={INVITE_MAX_LENGTH}
          placeholder="Ex.: Clique no link abaixo e fale comigo pelo WhatsApp."
          value={invite}
          aria-describedby="invite-hint invite-count"
          onChange={(event) => {
            setInvite(event.target.value);
          }}
        />
        <div className="field-hints">
          <p id="invite-hint" className="hint">
            Opcional. Um texto curto antes do link, para quem recebe saber o que ele faz.
          </p>
          <p id="invite-count" className="hint counter">
            {invite.length}/{INVITE_MAX_LENGTH} <span className="visually-hidden">caracteres</span>
          </p>
        </div>
      </div>

      <div className="actions">
        <button
          type="button"
          className={shareData ? 'button button-primary' : 'button button-primary button-wide'}
          onClick={() => void copy(shareText)}
        >
          {copied ? 'Copiado!' : `Copiar ${copyTarget}`}
        </button>
        {shareData && (
          <button type="button" className="button" onClick={() => void share(shareData)}>
            Compartilhar
          </button>
        )}
        {qrCode.status === 'ready' && (
          <>
            <a className="button" href={qrCode.images.pngUrl} download={`${QR_FILE_NAME}.png`}>
              Baixar PNG
            </a>
            <a className="button" href={qrCode.images.svgUrl} download={`${QR_FILE_NAME}.svg`}>
              Baixar SVG
            </a>
          </>
        )}
        <a className="button button-wide" href={link.url} target="_blank" rel="noopener noreferrer">
          Abrir no WhatsApp
        </a>
      </div>

      <p className="visually-hidden" role="status">
        {copied ? (hasInvite ? 'Convite copiado!' : 'Link copiado!') : ''}
      </p>
      {shareFailed && (
        <p className="error" role="alert">
          Não foi possível compartilhar. Copie o {copyTarget} ou baixe o QR code.
        </p>
      )}
      {copyFailed && (
        <div className="copy-fallback">
          <p className="error" role="alert">
            Não foi possível copiar automaticamente. Copie o texto abaixo.
          </p>
          <textarea
            readOnly
            rows={hasInvite ? 4 : 2}
            value={shareText}
            aria-label="Texto para copiar"
            onFocus={(event) => {
              event.target.select();
            }}
          />
        </div>
      )}
    </>
  );
}
