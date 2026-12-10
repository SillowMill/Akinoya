/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';

export interface VaultAssetManifestEntry {
  assetId: string;
  folderId: string;
  title: string;
  /** Download filename sent in Content-Disposition */
  downloadFileName: string;
  /** Relative path from workspace/serverless root — NEVER exposed to clients */
  relativePath: string;
  /** Optional fallback relative path (e.g. dist/ vs public/) */
  fallbackRelativePath?: string;
  mimeType: string;
  /** Exact known compressed byte size (if verified on build) */
  expectedBytes?: number;
  /** Whether this asset is currently released and unlocked for active members */
  available: boolean;
}

/**
 * Central Server-Side Manifest for ALL downloadable Vault Assets.
 * Adding any future Vault download only requires placing the file in `private_vault/`
 * and adding one entry here — it automatically inherits full authentication,
 * single-use signed tickets, rate limiting, and anti-scrape/anti-AI protection.
 */
export const VAULT_ASSETS_MANIFEST: Readonly<Record<string, VaultAssetManifestEntry>> = {
  'logic-vocal-chain-v1': {
    assetId: 'logic-vocal-chain-v1',
    folderId: '02_Logic_Template_Vocal_Chain',
    title: "Sillow Mill's Logic Pro Recording & Vocal chain Template",
    downloadFileName: 'SillowTemplate.logicx.zip',
    relativePath: 'private_vault/SillowTemplate.logicx.zip',
    mimeType: 'application/zip',
    expectedBytes: 72_298_795,
    available: true,
  },
  'dont-need-stems-v1': {
    assetId: 'dont-need-stems-v1',
    folderId: '03_A_Cappella_Stems',
    title: `"Don't Need" — A Cappella Stems (7 Stems · 24-Bit WAV)`,
    downloadFileName: 'Dont_Need_Vocals.zip',
    relativePath: 'private_vault/Dont_Need_Vocals.zip',
    mimeType: 'application/zip',
    expectedBytes: 41_565_820,
    available: true,
  },
  'workflow-dossier-v3': {
    assetId: 'workflow-dossier-v3',
    folderId: '01_Production_Workflow',
    title: 'Sillow Mill 2D Production Workflow',
    downloadFileName: 'Sillow_Mill_2D_Production_Workflow.pdf',
    relativePath: 'public/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf',
    fallbackRelativePath: 'dist/assets/workflows/Sillow_Mill_2D_Production_Workflow.pdf',
    mimeType: 'application/pdf',
    available: true,
  },
  'bingaa-comic-pdf-v1': {
    assetId: 'bingaa-comic-pdf-v1',
    folderId: '05_Digital_Comic_Book',
    title: 'Bingäa — Digital Comic Book (Complete PDF)',
    downloadFileName: 'Bingaa.pdf',
    relativePath: 'public/assets/Bingaa.pdf',
    fallbackRelativePath: 'dist/assets/Bingaa.pdf',
    mimeType: 'application/pdf',
    available: true,
  },
  'bingaa-cover-v1': {
    assetId: 'bingaa-cover-v1',
    folderId: '05_Digital_Comic_Book',
    title: 'Bingäa Official Cover Art Master',
    downloadFileName: 'BingaaCover.png',
    relativePath: 'public/assets/BingaaCover.png',
    fallbackRelativePath: 'dist/assets/BingaaCover.png',
    mimeType: 'image/png',
    available: true,
  },
};

export function findVaultAsset(assetId: string): VaultAssetManifestEntry | null {
  const cleanId = String(assetId || '').trim();
  if (!cleanId) return null;
  return VAULT_ASSETS_MANIFEST[cleanId] || null;
}

export function resolveVaultAssetFilePath(entry: VaultAssetManifestEntry): string | null {
  const roots = [
    process.cwd(),
    path.resolve(process.cwd(), '..'),
  ];
  const candidates: string[] = [];
  for (const root of roots) {
    candidates.push(path.resolve(root, entry.relativePath));
    if (entry.fallbackRelativePath) {
      candidates.push(path.resolve(root, entry.fallbackRelativePath));
    }
  }
  for (const candidate of candidates) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return candidate;
      }
    } catch {
      // Try next candidate
    }
  }
  return null;
}
