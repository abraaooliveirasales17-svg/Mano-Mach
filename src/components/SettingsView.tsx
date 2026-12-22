import React, { useState } from 'react';
import {
  BatteryCharging,
  Cloud,
  Download,
  LogIn,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  Smartphone,
  Sun,
  Trash2,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  BatteryMode,
  DeviceInfo,
  DeviceProfile,
  ThemeMode,
} from '../types/nanoMech';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: User | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onSyncNow: () => void;
  isSyncing: boolean;
  isOnline: boolean;
  theme: ThemeMode;
  onThemeChange: (mode: ThemeMode) => void;
  batteryMode: BatteryMode;
  onBatteryModeChange: (mode: BatteryMode) => void;
  deviceProfile: DeviceProfile;
  onDeviceProfileChange: (profile: DeviceProfile) => void;
  autoMemory: boolean;
  onAutoMemoryChange: (value: boolean) => void;
  deepResearchDefault: boolean;
  onDeepResearchDefaultChange: (value: boolean) => void;
  deviceInfo: DeviceInfo;
  memoryCount: number;
  chatCount: number;
  onExportVault: () => void;
  onClearVault: () => void;
  authError: string | null;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  onSignIn,
  onSignOut,
  onSyncNow,
  isSyncing,
  isOnline,
  theme,
  onThemeChange,
  batteryMode,
  onBatteryModeChange,
  deviceProfile,
  onDeviceProfileChange,
  autoMemory,
  onAutoMemoryChange,
  deepResearchDefault,
  onDeepResearchDefaultChange,
  deviceInfo,
  memoryCount,
  chatCount,
  onExportVault,
  onClearVault,
  authError,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="h-full overflow-y-auto px-4 md:px-6 lg:px-8 py-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <header>
          <h1 className="font-display text-2xl md:text-3xl font-semibold tracking-tight">
            Configurações
          </h1>
          <p className="text-sm text-[var(--nm-muted)] mt-1">
            Gerencie sua nuvem Google, consumo de bateria, adaptação do dispositivo e cofre offline.
          </p>
        </header>

        {/* Cloud & Google Auth */}
        <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-5 md:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <Cloud className="w-5 h-5 text-[var(--nm-accent)] shrink-0" />
              <div>
                <h2 className="font-display text-base font-semibold">Nuvem própria e conta Google</h2>
                <p className="text-xs text-[var(--nm-muted)] mt-0.5">
                  {user
                    ? `Conectado como ${user.email}`
                    : 'Entre com Google para sincronizar histórico, memórias e preferências entre celular e computador.'}
                </p>
              </div>
            </div>
          </div>

          {authError && (
            <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-400">
              {authError}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            {user ? (
              <>
                <button
                  type="button"
                  disabled={!isOnline || isSyncing}
                  onClick={onSyncNow}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-[var(--nm-accent)] px-4 py-2 text-sm font-semibold text-slate-950 disabled:opacity-45 hover:opacity-90 cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                  {isSyncing ? 'Sincronizando...' : 'Sincronizar agora'}
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="min-h-[42px] inline-flex items-center gap-2 rounded-lg border border-[var(--nm-border)] px-4 py-2 text-sm font-medium hover:bg-[var(--nm-surface-alt)] cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  Sair da conta
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="min-h-[42px] inline-flex items-center gap-2 rounded-lg bg-[var(--nm-accent)] px-4 py-2 text-sm font-semibold text-slate-950 hover:opacity-90 cursor-pointer"
              >
                <LogIn className="w-4 h-4" />
                Entrar com Google
              </button>
            )}
          </div>
        </section>

        {/* Battery & Adaptive Device */}
        <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-5 md:p-6 space-y-5">
          <div className="flex items-center gap-3">
            <BatteryCharging className="w-5 h-5 text-[var(--nm-accent)] shrink-0" />
            <div>
              <h2 className="font-display text-base font-semibold">Consumo de bateria e adaptação</h2>
              <p className="text-xs text-[var(--nm-muted)] mt-0.5">
                {deviceInfo.osLabel} · {deviceInfo.browserLabel}
                {deviceInfo.batteryLevel !== null ? ` · Bateria ${deviceInfo.batteryLevel}%` : ''}
                {deviceInfo.memoryGb !== null ? ` · ${deviceInfo.memoryGb} GB RAM` : ''}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-[var(--nm-muted)]">Perfil de energia</span>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'auto', label: 'Automático' },
                { id: 'eco', label: 'Ultra eco' },
                { id: 'performance', label: 'Desempenho' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onBatteryModeChange(opt.id)}
                  className={`min-h-[42px] rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    batteryMode === opt.id
                      ? 'border-[var(--nm-accent)] bg-[var(--nm-accent-soft)] text-[var(--nm-accent)]'
                      : 'border-[var(--nm-border)] text-[var(--nm-muted)] hover:text-[var(--nm-text)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[var(--nm-muted)]">
              No modo Ultra eco, animações, desfoques gráficos e raciocínio prolongado são reduzidos para poupar bateria em aparelhos antigos.
            </p>
          </div>

          <div className="space-y-2 pt-3 border-t border-[var(--nm-border)]">
            <span className="block text-xs font-medium text-[var(--nm-muted)]">Adaptação de tela</span>
            <div className="grid grid-cols-3 gap-2">
              {([
                { id: 'auto', label: 'Auto', icon: null },
                { id: 'mobile', label: 'Celular', icon: <Smartphone className="w-3.5 h-3.5" /> },
                { id: 'desktop', label: 'Computador', icon: <Monitor className="w-3.5 h-3.5" /> },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onDeviceProfileChange(opt.id)}
                  className={`min-h-[42px] rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    deviceProfile === opt.id
                      ? 'border-[var(--nm-accent)] bg-[var(--nm-accent-soft)] text-[var(--nm-accent)]'
                      : 'border-[var(--nm-border)] text-[var(--nm-muted)] hover:text-[var(--nm-text)]'
                  }`}
                >
                  {opt.icon}
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[var(--nm-border)]">
            <span className="block text-xs font-medium text-[var(--nm-muted)]">Aparência</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onThemeChange('dark')}
                className={`min-h-[42px] rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'border-[var(--nm-accent)] bg-[var(--nm-accent-soft)] text-[var(--nm-accent)]'
                    : 'border-[var(--nm-border)] text-[var(--nm-muted)] hover:text-[var(--nm-text)]'
                }`}
              >
                <Moon className="w-4 h-4" />
                Modo escuro
              </button>
              <button
                type="button"
                onClick={() => onThemeChange('light')}
                className={`min-h-[42px] rounded-lg border text-xs font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  theme === 'light'
                    ? 'border-[var(--nm-accent)] bg-[var(--nm-accent-soft)] text-[var(--nm-accent)]'
                    : 'border-[var(--nm-border)] text-[var(--nm-muted)] hover:text-[var(--nm-text)]'
                }`}
              >
                <Sun className="w-4 h-4" />
                Modo claro
              </button>
            </div>
          </div>
        </section>

        {/* Agent Preferences */}
        <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] divide-y divide-[var(--nm-border)]">
          <label className="flex items-center justify-between gap-4 p-5 cursor-pointer">
            <div>
              <p className="text-sm font-medium">Captura automática de memória</p>
              <p className="text-xs text-[var(--nm-muted)] mt-0.5">
                Extrai fatos e preferências relevantes das suas conversas para lembrar no futuro.
              </p>
            </div>
            <input
              type="checkbox"
              checked={autoMemory}
              onChange={(e) => onAutoMemoryChange(e.target.checked)}
              className="w-5 h-5 accent-cyan-400 shrink-0 cursor-pointer"
            />
          </label>

          <label className="flex items-center justify-between gap-4 p-5 cursor-pointer">
            <div>
              <p className="text-sm font-medium">Pesquisa profunda por padrão</p>
              <p className="text-xs text-[var(--nm-muted)] mt-0.5">
                Inicia novas conversas cruzando sua memória, histórico offline e base interna.
              </p>
            </div>
            <input
              type="checkbox"
              checked={deepResearchDefault}
              onChange={(e) => onDeepResearchDefaultChange(e.target.checked)}
              className="w-5 h-5 accent-cyan-400 shrink-0 cursor-pointer"
            />
          </label>
        </section>

        {/* Offline Vault & PWA */}
        <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface)] p-5 md:p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold">Acesso offline e dados locais</h2>
            <p className="text-xs text-[var(--nm-muted)] mt-0.5 font-mono">
              {chatCount} {chatCount === 1 ? 'conversa' : 'conversas'} · {memoryCount} {memoryCount === 1 ? 'memória' : 'memórias'} salvas neste dispositivo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onExportVault}
              className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[var(--nm-border)] px-4 py-2 text-sm font-medium hover:bg-[var(--nm-surface-alt)] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Exportar backup JSON
            </button>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="min-h-[44px] inline-flex items-center gap-2 rounded-lg border border-[var(--nm-border)] px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-500/10 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Limpar cofre local
              </button>
            ) : (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClearVault();
                    setConfirmClear(false);
                  }}
                  className="min-h-[44px] px-4 py-2 rounded-lg bg-red-500 text-white text-sm font-medium hover:opacity-90 cursor-pointer"
                >
                  Confirmar limpeza
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[44px] px-3 py-2 rounded-lg text-sm text-[var(--nm-muted)] hover:bg-[var(--nm-surface-alt)] cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>
        </section>

        {/* Local zero-API architecture note */}
        <section className="rounded-2xl border border-[var(--nm-border)] bg-[var(--nm-surface-alt)]/50 p-5 text-xs text-[var(--nm-muted)] leading-relaxed">
          <p className="font-semibold text-[var(--nm-text)] mb-1">Motor 100% local, sem API e sem modelo externo</p>
          <p>
            O Nano Mech opera integralmente no seu dispositivo com um motor determinístico leve: cálculos matemáticos seguros, conversor de unidades, resumo extrativo, gerador de senhas, captura e busca na Memória Infinita e pesquisa profunda cruzando seu histórico e a base interna. Não consome nenhuma API de IA, não baixa modelos pesados e gasta quase zero bateria em aparelhos Android 5 a 16 e computadores. A nuvem Google (Firebase) é usada apenas de forma opcional para sincronizar seus registros entre dispositivos.
          </p>
        </section>
      </div>
    </div>
  );
};
