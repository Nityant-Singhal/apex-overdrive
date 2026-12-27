/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import fs from 'node:fs';
import path from 'node:path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const MAX_BYTES = 95 * 1024 * 1024; // Hard 95 MB gate (under 100 MB ceiling)

function walkSize(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) total += walkSize(full);
    else total += fs.statSync(full).size;
  }
  return total;
}

if (!fs.existsSync(DIST_DIR)) {
  console.error('ERROR: dist/ not found. Run npm run build first.');
  process.exit(1);
}

const bytes = walkSize(DIST_DIR);
const mb = (bytes / (1024 * 1024)).toFixed(2);
console.log(`Bundle size: ${mb} MB (${bytes} bytes) — Limit: 95.00 MB`);
if (bytes >= MAX_BYTES) {
  console.error(`FAIL: dist/ exceeds 95 MB budget (${mb} MB).`);
  process.exit(1);
}
console.log('PASS: Bundle is strictly under the 95 MB ceiling.');
