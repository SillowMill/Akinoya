/**
 * Open Early-Access configuratie voor /qr-synthesis-gate.
 *
 * - Zolang `OPEN_QR_EARLY_ACCESS = true` en de huidige datum vóór `QR_EARLY_ACCESS_CUTOFF_ISO`
 *   (9 januari 2027) ligt, krijgt elke bezoeker op `/qr-synthesis-gate` na het aanmaken van
 *   een gratis Sillow Mill account (of inloggen) direct 1 gratis planeet-creatie slot zonder
 *   betaalmuur of handmatige boekcode.
 * - Zet `OPEN_QR_EARLY_ACCESS = false` (of stel env `QR_OPEN_EARLY_ACCESS=false` /
 *   `VITE_QR_OPEN_EARLY_ACCESS=false` in) om op elk moment terug te schakelen naar strikte
 *   aankoop-/code-verificatie. Na 9 januari 2027 schakelt dit bovendien automatisch terug.
 */
export const OPEN_QR_EARLY_ACCESS = true;
export const QR_EARLY_ACCESS_CUTOFF_ISO = '2027-01-09T00:00:00Z';
export const QR_EARLY_ACCESS_CUTOFF_LABEL = 'January 9, 2027';

export function isQrOpenEarlyAccessActive(nowMs: number = Date.now()): boolean {
  const serverOverride =
    typeof process !== 'undefined' && process?.env?.QR_OPEN_EARLY_ACCESS !== undefined
      ? String(process.env.QR_OPEN_EARLY_ACCESS).trim().toLowerCase()
      : '';
  if (serverOverride === 'false' || serverOverride === '0') return false;
  if (serverOverride === 'true' || serverOverride === '1') return true;

  const clientOverride =
    typeof import.meta !== 'undefined' &&
    (import.meta as any)?.env?.VITE_QR_OPEN_EARLY_ACCESS !== undefined
      ? String((import.meta as any).env.VITE_QR_OPEN_EARLY_ACCESS).trim().toLowerCase()
      : '';
  if (clientOverride === 'false' || clientOverride === '0') return false;
  if (clientOverride === 'true' || clientOverride === '1') return true;

  if (!OPEN_QR_EARLY_ACCESS) return false;

  const cutoffMs = Date.parse(QR_EARLY_ACCESS_CUTOFF_ISO);
  if (Number.isNaN(cutoffMs)) return OPEN_QR_EARLY_ACCESS;
  return nowMs < cutoffMs;
}
