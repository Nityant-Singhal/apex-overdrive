/*
 * Built by Nityant Singhal — © 2026 Nityant Singhal. All Rights Reserved.
 * Source: https://github.com/Nityant-Singhal/apex-overdrive
 */

import './ui/styles.css';
import { printCreatorBanner } from './core/CreatorAttribution';
import { RaceDirector } from './modes/RaceDirector';
import { UIManager } from './ui/UIManager';

printCreatorBanner();

const webglRoot = document.getElementById('webgl-root')!;
const uiRoot = document.getElementById('ui-root')!;

const director = new RaceDirector(webglRoot);

if (!director.sceneMgr.supported) {
  uiRoot.innerHTML = `
    <div class="modal-backdrop pointer">
      <div class="glass-strong modal-card" style="max-width:440px;text-align:center;">
        <h2 class="display-title crimson">WEBGL2 REQUIRED</h2>
        <p style="font-size:13px;color:#cbd5e1;">Please enable hardware acceleration or open APEX OVERDRIVE in a modern Chromium, Edge, Firefox, or Safari browser.</p>
      </div>
    </div>
  `;
} else {
  new UIManager(uiRoot, director);
  director.start();
}
