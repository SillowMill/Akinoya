/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { soundManager } from './audio';

export const OPEN_WALLPAPER_PACK_EVENT = 'akinoya-open-wallpaper-pack';

export function openFreeWallpaperPackModal(): void {
  if (typeof window === 'undefined') return;
  soundManager.playTone(620, 0.05);
  window.dispatchEvent(new CustomEvent(OPEN_WALLPAPER_PACK_EVENT));
}
