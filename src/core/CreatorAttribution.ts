/**
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Repository: https://github.com/Nityant-Singhal/apex-overdrive
 */

const _sigBytes = 'QnVpbHQgYnkgTml0eWFudCBTaW5naGFs';
const _handleBytes = 'aHR0cHM6Ly9naXRodWIuY29tL05pdHlhbnQtU2luZ2hhbC9hcGV4LW92ZXJkcml2ZQ==';

function _decode(b64: string): string {
  try {
    return atob(b64);
  } catch {
    return 'Built by Nityant Singhal';
  }
}

export const CREATOR_ATTRIBUTION = Object.freeze({
  author: 'Nityant Singhal',
  credit: _decode(_sigBytes),
  year: 2026,
  repoUrl: _decode(_handleBytes),
  notice: '© 2026 Nityant Singhal • Built by Nityant Singhal',
});

export function printCreatorBanner(): void {
  if (typeof console === 'undefined') return;
  console.info(
    `%c APEX OVERDRIVE %c ${CREATOR_ATTRIBUTION.credit} %c ${CREATOR_ATTRIBUTION.repoUrl} `,
    'background:#e5b869;color:#0a0e18;font-weight:900;padding:4px 8px;border-radius:3px 0 0 3px;',
    'background:#0f172a;color:#e5b869;font-weight:700;padding:4px 8px;',
    'background:#1e293b;color:#2ec5ff;font-weight:600;padding:4px 8px;border-radius:0 3px 3px 0;'
  );
}
