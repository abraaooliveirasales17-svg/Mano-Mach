import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  RefreshCw,
  Shield,
  FileText,
  Code2,
  Trash2,
  Share2,
} from 'lucide-react';
import type { DeviceInfo } from '../types/nanoMech';
import {
  analyzeLocalText,
  cleanLocalText,
  formatLocalJson,
  generateSecurePassword,
} from '../utils/anonymousTools';

const SHIELD_IMAGE_URL = '/src/assets/images/nano_mech_shield_1797972957827.jpg';

type AnonTab = 'password' | 'text' | 'json' | 'scratchpad';

interface AnonymousViewProps {
  deviceInfo: DeviceInfo;
  onStartAnonymousChat: () => void;
}

export const AnonymousView: React.FC<AnonymousViewProps> = ({
  deviceInfo,
  onStartAnonymousChat,
}) => {
  const [tab, setTab] = useState<AnonTab>('password');
  const [imgFailed, setImgFailed] = useState(false);

  // Password state
  const [pwLength, setPwLength] = useState(20);
  const [pwUpper, setPwUpper] = useState(true);
  const [pwNumbers, setPwNumbers] = useState(true);
  const [pwSymbols, setPwSymbols] = useState(true);
  const [generatedPw, setGeneratedPw] = useState(() =>
    generateSecurePassword({ length: 20, uppercase: true, lowercase: true, numbers: true, symbols: true })
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Text analyzer state
  const [localText, setLocalText] = useState('');
  const analysis = useMemo(() => analyzeLocalText(localText), [localText]);

  // JSON formatter state
  const [rawJson, setRawJson] = useState('');
  const [jsonResult, setJsonResult] = useState<{ ok: true; output: string } | { ok: false; error: string } | null>(null);

  // Ephemeral scratchpad (never saved to disk or cloud)
  const [scratchpad, setScratchpad] = useState('');

  const copyText = (key: string, value: string) => {
    if (!value) return;
    navigator.clipboard?.writeText(value).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    }).catch(() => {});
  };

  const regeneratePassword = () => {
    setGeneratedPw(
      generateSecurePassword({
        length: pwLength,
        uppercase: pwUpper,
        lowercase: true,
        numbers: pwNumbers,
        symbols: pwSymbols,
      })
    );
  };

  const shareText = (text: string) => {
    if (!text) return;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      navigator.share({ text }).catch(() => {});
    } else {
      copyText('share', text);
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header card */}
        <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <div className="w-20 h-20 rounded-xl overflow-hidden border border-[var(--nm-border)] bg-[var(--nm-surface-alt)] shrink-0">
            {!imgFailed ? (
              <img
                src={SHIELD_IMAGE_URL}
                alt="Prisma de privacidade local"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Shield className="w-8 h-8 text-[var(--nm-accent)]" />
              </div>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-display text-2xl font-semibold tracking-tight">
              Tarefas Anônimas no Dispositivo
            </h1>
            <p className="text-sm text-[var(--nm-muted)] mt-1 leading-relaxed">
              Execução 100% local e efêmera. Nada nesta aba é enviado para a nuvem, conta Google ou histórico.
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--nm-muted)]">
              <span>{deviceInfo.osLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{deviceInfo.browserLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{deviceInfo.isMobile ? 'Layout móvel' : 'Layout desktop'}</span>
              {deviceInfo.batteryLevel !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">
                    Bateria {deviceInfo.batteryLevel}%{deviceInfo.isCharging ? ' (carregando)' : ''}
                  </span>
                </>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onStartAnonymousChat}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[var(--nm-accent)] text-slate-950 text-sm font-semibold hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Chat anônimo
          </button>
        </section>

        {/* Segmented tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {[
            { id: 'password' as const, label: 'Gerador de senhas', icon: <KeyRound className="w-4 h-4" /> },
            { id: 'text' as const, label: 'Analisar texto', icon: <FileText className="w-4 h-4" /> },
            { id: 'json' as const, label: 'Formatar JSON', icon: <Code2 className="w-4 h-4" /> },
            { id: 'scratchpad' as const, label: 'Rascunho efêmero', icon: <Shield className="w-4 h-4" /> },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-[var(--nm-accent-soft)] text-[var(--nm-accent)]'
                  : 'text-[var(--nm-muted)] hover:text-[var(--nm-text)] hover:bg-[var(--nm-surface)]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </div>

        {/* Active tool */}
        {tab === 'password' && (
          <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-5 md:p-6 space-y-5">
            <div className="rounded-xl border border-[var(--nm-border)] bg-[var(--nm-bg)] p-4 flex items-center justify-between gap-3">
              <code className="font-mono text-sm md:text-base break-all text-[var(--nm-text)]">
                {generatedPw}
              </code>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label="Copiar senha"
                  onClick={() => copyText('pw', generatedPw)}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg hover:bg-[var(--nm-surface-alt)] cursor-pointer"
                >
                  {copiedKey === 'pw' ? (
                    <Check className="w-4 h-4 text-[var(--nm-accent)]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Gerar nova senha"
                  onClick={regeneratePassword}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-[var(--nm-surface-alt)] hover:opacity-90 cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="pw-len" className="block text-xs font-medium text-[var(--nm-muted)] mb-1.5">
                  Comprimento: <span className="font-mono text-[var(--nm-text)]">{pwLength} caracteres</span>
                </label>
                <input
                  id="pw-len"
                  type="range"
                  min={8}
                  max={64}
                  value={pwLength}
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    setPwLength(next);
                    setGeneratedPw(
                      generateSecurePassword({
                        length: next,
                        uppercase: pwUpper,
                        lowercase: true,
                        numbers: pwNumbers,
                        symbols: pwSymbols,
                      })
                    );
                  }}
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>

              <div className="flex flex-wrap gap-4 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pwUpper}
                    onChange={(e) => setPwUpper(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <span>Maiúsculas</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pwNumbers}
                    onChange={(e) => setPwNumbers(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <span>Números</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pwSymbols}
                    onChange={(e) => setPwSymbols(e.target.checked)}
                    className="accent-cyan-400"
                  />
                  <span>Símbolos</span>
                </label>
              </div>

              <button
                type="button"
                onClick={regeneratePassword}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-[var(--nm-accent)] px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                Gerar nova senha
              </button>
            </div>
          </section>
        )}

        {tab === 'text' && (
          <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-5 md:p-6 space-y-4">
            <div>
              <label htmlFor="anon-text" className="block text-xs font-medium text-[var(--nm-muted)] mb-1.5">
                Cole ou digite o texto para processar localmente
              </label>
              <textarea
                id="anon-text"
                rows={6}
                value={localText}
                onChange={(e) => setLocalText(e.target.value)}
                placeholder="Seu texto é analisado apenas na memória deste navegador..."
                className="w-full rounded-xl border border-[var(--nm-border)] bg-[var(--nm-bg)] px-3.5 py-3 text-sm text-[var(--nm-text)] placeholder:text-[var(--nm-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--nm-accent)]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setLocalText((prev) => cleanLocalText(prev))}
                className="px-3.5 py-2 rounded-lg border border-[var(--nm-border)] bg-[var(--nm-surface-alt)] text-xs font-medium hover:opacity-90 cursor-pointer"
              >
                Limpar espaços extras
              </button>
              <button
                type="button"
                onClick={() => copyText('txt', localText)}
                className="px-3.5 py-2 rounded-lg border border-[var(--nm-border)] text-xs font-medium hover:bg-[var(--nm-surface-alt)] cursor-pointer inline-flex items-center gap-1.5"
              >
                {copiedKey === 'txt' ? <Check className="w-3.5 h-3.5 text-[var(--nm-accent)]" /> : <Copy className="w-3.5 h-3.5" />}
                Copiar
              </button>
              <button
                type="button"
                onClick={() => setLocalText('')}
                className="px-3.5 py-2 rounded-lg border border-[var(--nm-border)] text-xs font-medium text-[var(--nm-muted)] hover:text-red-400 cursor-pointer"
              >
                Limpar
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--nm-border)]">
              <div>
                <p className="text-xs text-[var(--nm-muted)]">Palavras</p>
                <p className="font-mono text-xl font-semibold mt-0.5">{analysis.words}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--nm-muted)]">Caracteres</p>
                <p className="font-mono text-xl font-semibold mt-0.5">{analysis.characters}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--nm-muted)]">Linhas</p>
                <p className="font-mono text-xl font-semibold mt-0.5">{analysis.lines}</p>
              </div>
              <div>
                <p className="text-xs text-[var(--nm-muted)]">Leitura</p>
                <p className="font-mono text-xl font-semibold mt-0.5">{analysis.readingSeconds}s</p>
              </div>
            </div>

            {analysis.topKeywords.length > 0 && (
              <div className="pt-2 border-t border-[var(--nm-border)] text-xs text-[var(--nm-muted)]">
                Termos frequentes:{' '}
                <span className="text-[var(--nm-text)] font-mono">
                  {analysis.topKeywords.map((k) => `${k.word} (${k.count})`).join(' · ')}
                </span>
              </div>
            )}
          </section>
        )}

        {tab === 'json' && (
          <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-5 md:p-6 space-y-4">
            <div>
              <label htmlFor="anon-json" className="block text-xs font-medium text-[var(--nm-muted)] mb-1.5">
                Dados JSON para validar e formatar offline
              </label>
              <textarea
                id="anon-json"
                rows={6}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder='{"nome":"Nano Mech","offline":true}'
                className="w-full font-mono rounded-xl border border-[var(--nm-border)] bg-[var(--nm-bg)] px-3.5 py-3 text-xs text-[var(--nm-text)] placeholder:text-[var(--nm-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--nm-accent)]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setJsonResult(formatLocalJson(rawJson))}
                className="px-4 py-2 rounded-lg bg-[var(--nm-accent)] text-slate-950 text-xs font-semibold hover:opacity-90 cursor-pointer"
              >
                Validar e formatar
              </button>
              {jsonResult?.ok && (
                <button
                  type="button"
                  onClick={() => copyText('json', jsonResult.output)}
                  className="px-3.5 py-2 rounded-lg border border-[var(--nm-border)] text-xs font-medium hover:bg-[var(--nm-surface-alt)] cursor-pointer inline-flex items-center gap-1.5"
                >
                  {copiedKey === 'json' ? <Check className="w-3.5 h-3.5 text-[var(--nm-accent)]" /> : <Copy className="w-3.5 h-3.5" />}
                  Copiar resultado
                </button>
              )}
            </div>

            {jsonResult && (
              jsonResult.ok ? (
                <pre className="rounded-xl border border-[var(--nm-border)] bg-[var(--nm-bg)] p-4 overflow-x-auto font-mono text-xs text-[var(--nm-text)]">
                  {jsonResult.output}
                </pre>
              ) : (
                <p className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-400">
                  Erro de sintaxe: {jsonResult.error}
                </p>
              )
            )}
          </section>
        )}

        {tab === 'scratchpad' && (
          <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-5 md:p-6 space-y-4">
            <p className="text-xs text-[var(--nm-muted)] leading-relaxed">
              Este rascunho vive exclusivamente na memória RAM da aba aberta. Ao fechar ou recarregar o aplicativo, todo o conteúdo é apagado automaticamente.
            </p>
            <textarea
              rows={8}
              aria-label="Rascunho anônimo efêmero"
              value={scratchpad}
              onChange={(e) => setScratchpad(e.target.value)}
              placeholder="Escreva notas temporárias privadas sem deixar vestígios..."
              className="w-full rounded-xl border border-[var(--nm-border)] bg-[var(--nm-bg)] px-3.5 py-3 text-sm text-[var(--nm-text)] placeholder:text-[var(--nm-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--nm-accent)]"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => copyText('pad', scratchpad)}
                className="px-3.5 py-2 rounded-lg border border-[var(--nm-border)] text-xs font-medium hover:bg-[var(--nm-surface-alt)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'pad' ? <Check className="w-3.5 h-3.5 text-[var(--nm-accent)]" /> : <Copy className="w-3.5 h-3.5" />}
                Copiar nota
              </button>
              <button
                type="button"
                onClick={() => shareText(scratchpad)}
                className="px-3.5 py-2 rounded-lg border border-[var(--nm-border)] text-xs font-medium hover:bg-[var(--nm-surface-alt)] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                Compartilhar
              </button>
              <button
                type="button"
                onClick={() => setScratchpad('')}
                className="px-3.5 py-2 rounded-lg border border-[var(--nm-border)] text-xs font-medium text-red-400 hover:bg-red-500/10 inline-flex items-center gap-1.5 cursor-pointer ml-auto"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Destruir nota
              </button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
