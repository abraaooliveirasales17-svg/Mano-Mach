import { useEffect, useState } from 'react';
import type { BatteryMode, DeviceInfo, DeviceProfile } from '../types/nanoMech';

interface BatteryManagerLike {
  level: number;
  charging: boolean;
  addEventListener: (event: string, cb: () => void) => void;
  removeEventListener: (event: string, cb: () => void) => void;
}

function detectOsLabel(): string {
  if (typeof navigator === 'undefined') return 'Web';
  const ua = navigator.userAgent;
  const androidMatch = ua.match(/Android\s+([\d.]+)/i);
  if (androidMatch) return `Android ${androidMatch[1]}`;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/Mac OS X/i.test(ua)) return 'macOS';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Web';
}

function detectBrowserLabel(): string {
  if (typeof navigator === 'undefined') return 'Navegador';
  const ua = navigator.userAgent;
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/Chrome\//i.test(ua)) return 'Chrome';
  if (/Firefox\//i.test(ua)) return 'Firefox';
  if (/Safari\//i.test(ua)) return 'Safari';
  return 'Navegador';
}

export function useDeviceAdaptive(
  batteryMode: BatteryMode,
  deviceProfile: DeviceProfile
): DeviceInfo {
  const [viewportMobile, setViewportMobile] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 1024 : false
  );
  const [batteryLevel, setBatteryLevel] = useState<number | null>(null);
  const [isCharging, setIsCharging] = useState<boolean | null>(null);

  useEffect(() => {
    const onResize = () => setViewportMobile(window.innerWidth < 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const nav = navigator as unknown as {
      getBattery?: () => Promise<BatteryManagerLike>;
    };
    if (typeof nav.getBattery !== 'function') return;

    let manager: BatteryManagerLike | null = null;
    const sync = () => {
      if (!manager) return;
      setBatteryLevel(Math.round(manager.level * 100));
      setIsCharging(manager.charging);
    };

    nav
      .getBattery()
      .then((bat) => {
        manager = bat;
        sync();
        bat.addEventListener('levelchange', sync);
        bat.addEventListener('chargingchange', sync);
      })
      .catch(() => {
        // Battery API unavailable or restricted
      });

    return () => {
      if (manager) {
        manager.removeEventListener('levelchange', sync);
        manager.removeEventListener('chargingchange', sync);
      }
    };
  }, []);

  const navAny = typeof navigator !== 'undefined' ? (navigator as unknown as { deviceMemory?: number; hardwareConcurrency?: number }) : {};
  const isMobile =
    deviceProfile === 'mobile' ? true : deviceProfile === 'desktop' ? false : viewportMobile;

  const effectiveEco =
    batteryMode === 'eco' ||
    (batteryMode === 'auto' && batteryLevel !== null && batteryLevel <= 30 && !isCharging);

  return {
    isMobile,
    osLabel: detectOsLabel(),
    browserLabel: detectBrowserLabel(),
    batteryLevel,
    isCharging,
    effectiveEco,
    memoryGb: typeof navAny.deviceMemory === 'number' ? navAny.deviceMemory : null,
    cores: typeof navAny.hardwareConcurrency === 'number' ? navAny.hardwareConcurrency : null,
  };
}
