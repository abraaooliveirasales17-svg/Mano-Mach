import React, { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--nm-accent)] text-slate-950 font-medium transition-opacity hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer ${
          compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2.5 text-sm min-h-[44px]'
        }`}
      >
        <Download className="w-4 h-4" />
        <span>Instalar aplicativo</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--nm-border)] bg-[var(--nm-surface-alt)] px-4 py-2 text-sm font-medium text-[var(--nm-text)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
        >
          <Smartphone className="w-4 h-4" />
          <span>Instalar no iOS</span>
        </button>

        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-lg font-semibold">Instalar no iPhone / iPad</h3>
                <button
                  type="button"
                  aria-label="Fechar instruções"
                  onClick={() => setShowGuide(false)}
                  className="p-2 rounded-lg hover:bg-[var(--nm-surface-alt)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol className="text-sm text-[var(--nm-muted)] space-y-2 list-decimal pl-5 leading-relaxed">
                <li>Toque no botão <strong>Compartilhar</strong> na barra do Safari.</li>
                <li>Role para baixo e toque em <strong>Adicionar à Tela de Início</strong>.</li>
                <li>Confirme em <strong>Adicionar</strong> para usar offline.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="mt-5 w-full rounded-lg bg-[var(--nm-surface-alt)] py-2.5 text-sm font-medium text-[var(--nm-text)] hover:opacity-90 cursor-pointer"
              >
                Entendi
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setShowGuide(true)}
      className={`inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--nm-border)] bg-[var(--nm-surface-alt)] text-[var(--nm-text)] font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer ${
        compact ? 'px-3 py-2 text-xs min-h-[40px]' : 'px-4 py-2 text-sm min-h-[44px]'
      }`}
    >
      <Download className="w-4 h-4" />
      <span>Modo offline (PWA)</span>
    </button>
  );
};
