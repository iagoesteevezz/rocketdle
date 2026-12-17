import { useMemo, useRef, useState, type DragEvent } from 'react';
import { AlertTriangle, Check, ClipboardCopy, Download, FileUp, HardDriveDownload, HardDriveUpload, ShieldCheck } from 'lucide-react';
import { useT, type Text } from '../lib/i18n';
import {
  collectProgress,
  downloadProgressFile,
  exportProgress,
  importProgress,
  previewProgress,
  readProgressFile,
  type ImportError,
} from '../lib/transfer';
import { HelpCard, PageLink, TickList } from './HelpKit';
import { PageShell } from './PageShell';
import type { PageProps } from './registry';

const ERRORS: Record<ImportError, Text> = {
  empty: { en: 'Paste a code or choose a file first.', es: 'Pega un código o elige un archivo primero.' },
  format: {
    en: 'That doesn’t look like a Rocketdle save code. Codes start with RKD1.',
    es: 'Eso no parece un código de guardado de Rocketdle. Los códigos empiezan por RKD1.',
  },
  checksum: {
    en: 'The code is incomplete or was changed. Copy it again in one piece.',
    es: 'El código está incompleto o se ha modificado. Cópialo de nuevo entero.',
  },
  version: {
    en: 'This code comes from a different version of Rocketdle and can’t be read here.',
    es: 'Este código es de otra versión de Rocketdle y no se puede leer aquí.',
  },
  'foreign-key': {
    en: 'This code contains data that isn’t Rocketdle progress, so it was refused.',
    es: 'Este código contiene datos que no son progreso de Rocketdle, así que se ha rechazado.',
  },
  'too-large': { en: 'That file is far too big to be a save.', es: 'Ese archivo es demasiado grande para ser un guardado.' },
  storage: {
    en: 'This browser blocked saving (private mode or full storage). Nothing was changed.',
    es: 'Este navegador ha bloqueado el guardado (modo privado o almacenamiento lleno). No se ha cambiado nada.',
  },
};

export default function SavePage(_props: PageProps) {
  const t = useT();
  const code = useMemo(() => exportProgress(), []);
  const entries = useMemo(() => Object.keys(collectProgress()).length, []);
  const [copied, setCopied] = useState(false);
  const [input, setInput] = useState('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<ImportError | null>(null);
  const [confirm, setConfirm] = useState<{ count: number; at: number } | null>(null);
  const [done, setDone] = useState<number | null>(null);
  const [over, setOver] = useState(false);
  const codeRef = useRef<HTMLTextAreaElement>(null);
  /** Text of an uploaded file; when empty, the pasted code in the box is used. */
  const pending = useRef('');

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      codeRef.current?.select(); // clipboard blocked: select it so Ctrl+C works
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const check = (text: string) => {
    setDone(null);
    const p = previewProgress(text);
    if (!p.ok) {
      setError(p.error);
      setConfirm(null);
      return;
    }
    setError(null);
    setConfirm({ count: p.count, at: p.at });
  };

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await readProgressFile(file);
      setInput(text.trim().startsWith('{') ? '' : text);
      setFileName(file.name);
      pending.current = text;
      check(text);
    } catch {
      setError('too-large');
    }
  };

  const apply = () => {
    const res = importProgress(pending.current || input);
    if (!res.ok) {
      setError(res.error);
      setConfirm(null);
      return;
    }
    setConfirm(null);
    setDone(res.count);
    // Reload so every mode, the stats and the settings pick up the imported progress.
    window.setTimeout(() => window.location.reload(), 1200);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    void loadFile(e.dataTransfer.files[0]);
  };

  const fmtDate = (ms: number) =>
    new Date(ms).toLocaleString(t({ en: 'en-GB', es: 'es-ES' }), { dateStyle: 'medium', timeStyle: 'short' });

  return (
    <PageShell
      wide
      eyebrow={t({ en: 'Help', es: 'Ayuda' })}
      title={t({ en: 'Save & transfer', es: 'Guardar y transferir' })}
      lead={t({
        en: 'Rocketdle has no accounts: your progress lives in this browser. Take it with you as a code or a file, and load it on any other device.',
        es: 'Rocketdle no tiene cuentas: tu progreso vive en este navegador. Llévatelo como código o archivo y cárgalo en cualquier otro dispositivo.',
      })}
    >
      <div className="hp-grid hp-grid--2">
        <HelpCard
          icon={HardDriveDownload}
          accent="blue"
          kicker={t({ en: 'This device', es: 'Este dispositivo' })}
          title={t({ en: 'Save your progress', es: 'Guarda tu progreso' })}
          index={0}
        >
          <p>
            {entries > 0
              ? t({
                  en: `${entries} saved ${entries === 1 ? 'entry' : 'entries'} on this device: stats, streaks, today’s turns and settings.`,
                  es: `${entries} ${entries === 1 ? 'dato guardado' : 'datos guardados'} en este dispositivo: estadísticas, rachas, turnos de hoy y ajustes.`,
                })
              : t({
                  en: 'Nothing saved on this device yet. Play a puzzle first, then come back.',
                  es: 'Todavía no hay nada guardado en este dispositivo. Juega un reto y vuelve.',
                })}
          </p>
          <label className="hp-field">
            <span>{t({ en: 'Your save code', es: 'Tu código de guardado' })}</span>
            <textarea
              ref={codeRef}
              className="hp-codebox"
              readOnly
              value={code}
              rows={4}
              onFocus={(e) => e.currentTarget.select()}
              spellCheck={false}
            />
          </label>
          <div className="hp-btn-row" style={{ marginTop: 12 }}>
            <button type="button" className={`btn btn--primary btn--sm ${copied ? 'is-done' : ''}`} onClick={copy}>
              {copied ? <Check size={16} aria-hidden="true" /> : <ClipboardCopy size={16} aria-hidden="true" />}
              {copied ? t({ en: 'Copied', es: 'Copiado' }) : t({ en: 'Copy code', es: 'Copiar código' })}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={() => downloadProgressFile(code)}>
              <Download size={16} aria-hidden="true" /> {t({ en: 'Download file', es: 'Descargar archivo' })}
            </button>
          </div>
          <p className="muted" style={{ marginTop: 12 }} aria-live="polite">
            {t({
              en: 'The code is a snapshot of right now. Make a new one after you play if you want it up to date.',
              es: 'El código es una foto de este momento. Genera otro después de jugar si lo quieres al día.',
            })}
          </p>
        </HelpCard>

        <HelpCard
          icon={HardDriveUpload}
          accent="orange"
          kicker={t({ en: 'Another device', es: 'Otro dispositivo' })}
          title={t({ en: 'Load a save', es: 'Carga un guardado' })}
          index={1}
        >
          <label className="hp-field">
            <span>{t({ en: 'Paste a code', es: 'Pega un código' })}</span>
            <textarea
              className="hp-codebox"
              value={input}
              rows={4}
              spellCheck={false}
              placeholder="RKD1.…"
              onChange={(e) => {
                setInput(e.target.value);
                pending.current = '';
                setFileName(null);
                setConfirm(null);
                setError(null);
              }}
            />
          </label>
          <label
            className={`hp-drop ${over ? 'is-over' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={onDrop}
          >
            <FileUp size={20} aria-hidden="true" />
            <span>
              {fileName ?? t({ en: 'or choose / drop a .json save file', es: 'o elige / suelta un archivo .json' })}
            </span>
            <input
              type="file"
              accept=".json,application/json,.txt,text/plain"
              className="sr-only"
              onChange={(e) => {
                void loadFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
          <div className="hp-btn-row" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={() => check(pending.current || input)}
              disabled={!input.trim() && !pending.current}
            >
              <ShieldCheck size={16} aria-hidden="true" /> {t({ en: 'Check and load', es: 'Comprobar y cargar' })}
            </button>
          </div>

          <div aria-live="polite">
            {error && (
              <p className="hp-status hp-status--err">
                <AlertTriangle size={16} aria-hidden="true" /> {t(ERRORS[error])}
              </p>
            )}
            {done !== null && (
              <p className="hp-status hp-status--ok">
                <Check size={16} aria-hidden="true" />
                {t({
                  en: `Loaded ${done} ${done === 1 ? 'entry' : 'entries'}. Reloading…`,
                  es: `${done} ${done === 1 ? 'dato cargado' : 'datos cargados'}. Recargando…`,
                })}
              </p>
            )}
          </div>

          {confirm && (
            <div className="hp-confirm" role="alertdialog" aria-labelledby="save-confirm">
              <p id="save-confirm">
                <strong>
                  {t({
                    en: `Valid save from ${fmtDate(confirm.at)} with ${confirm.count} ${confirm.count === 1 ? 'entry' : 'entries'}.`,
                    es: `Guardado válido del ${fmtDate(confirm.at)} con ${confirm.count} ${confirm.count === 1 ? 'dato' : 'datos'}.`,
                  })}
                </strong>{' '}
                {t({
                  en: 'Loading it replaces all Rocketdle progress on this device: stats, streaks, today’s turns and settings. This can’t be undone.',
                  es: 'Al cargarlo se sustituye todo el progreso de Rocketdle de este dispositivo: estadísticas, rachas, turnos de hoy y ajustes. No se puede deshacer.',
                })}
              </p>
              <div className="hp-btn-row">
                <button type="button" className="btn btn--danger btn--sm" onClick={apply}>
                  {t({ en: 'Replace my progress', es: 'Sustituir mi progreso' })}
                </button>
                <button type="button" className="btn btn--ghost btn--sm" onClick={() => setConfirm(null)}>
                  {t({ en: 'Cancel', es: 'Cancelar' })}
                </button>
              </div>
            </div>
          )}
        </HelpCard>
      </div>

      <HelpCard
        icon={ShieldCheck}
        accent="neutral"
        title={t({ en: 'Good to know', es: 'Conviene saber' })}
        index={2}
        className="hp-compose"
      >
        <TickList
          items={[
            t({
              en: 'The code holds only Rocketdle’s own saved data. Nothing personal: no name, email or location.',
              es: 'El código solo contiene los datos guardados de Rocketdle. Nada personal: ni nombre, ni email, ni ubicación.',
            }),
            t({
              en: 'Loading checks the code first. A broken, edited or foreign code is refused and nothing is changed.',
              es: 'Al cargar se comprueba primero el código. Un código roto, editado o ajeno se rechaza y no se cambia nada.',
            }),
            t({
              en: 'Anyone with your code can load your progress on their device, but it can’t change yours.',
              es: 'Quien tenga tu código puede cargar tu progreso en su dispositivo, pero no puede cambiar el tuyo.',
            }),
            <>
              {t({ en: 'What exactly is saved, and how to delete it: ', es: 'Qué se guarda exactamente y cómo borrarlo: ' })}
              <PageLink to="/privacy">{t({ en: 'Privacy', es: 'Privacidad' })}</PageLink>.
            </>,
          ]}
        />
      </HelpCard>
    </PageShell>
  );
}
