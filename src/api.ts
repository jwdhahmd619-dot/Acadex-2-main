import { Capacitor } from '@capacitor/core';

const configuredApiOrigin = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
export const mobileApiConfigurationError =
  'عرّف VITE_API_BASE_URL بعنوان HTTPS لخادم Acadex قبل بناء تطبيق الهاتف.';

export function apiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  if (Capacitor.isNativePlatform() && !configuredApiOrigin) {
    throw new Error(mobileApiConfigurationError);
  }
  if (!configuredApiOrigin) return path;
  return new URL(path, `${configuredApiOrigin}/`).toString();
}
