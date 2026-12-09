/**
 * Internal Sillow Mill Drive Asset Vault Configuration & Folder Mappings
 * Maps the 5 exclusive Member Vault Folders cleanly across the Community Hub.
 */

export const VAULT_FOLDER_IDS = {
  PRODUCTION_WORKFLOW: 'folder-01-workflow',
  LOGIC_TEMPLATE: 'folder-02-logic',
  ACAPPELLA_STEMS: 'folder-03-acapella',
  UNRELEASED_MUSIC: 'folder-04-unreleased',
  DIGITAL_COMIC: 'folder-05-comic',
} as const;

export type VaultFolderId = (typeof VAULT_FOLDER_IDS)[keyof typeof VAULT_FOLDER_IDS];

/** Backwards-compatible aliases mapping legacy folder IDs into the 5-folder Vault */
export const MASTER_VAULT_FOLDER_IDS = {
  WORKFLOW: VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW,
  LOGIC_2D: VAULT_FOLDER_IDS.LOGIC_TEMPLATE,
  VOCAL_PACK: VAULT_FOLDER_IDS.ACAPPELLA_STEMS,
  UNRELEASED: VAULT_FOLDER_IDS.UNRELEASED_MUSIC,
  BINGAA_DIGITAL: VAULT_FOLDER_IDS.DIGITAL_COMIC,
} as const;

export const VAULT_STAGE_FOLDER_IDS: Record<string, string> = {
  '01': VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW,
  '02': VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW,
  '03': VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW,
  '04': VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW,
  '05': VAULT_FOLDER_IDS.LOGIC_TEMPLATE,
};

export const VAULT_AUDIO_SUBFOLDER_IDS = {
  WAV_STEMS: VAULT_FOLDER_IDS.ACAPPELLA_STEMS,
  VISUALIZER_LOGIC_ASSETS: VAULT_FOLDER_IDS.LOGIC_TEMPLATE,
} as const;

export const VAULT_STAGE_NAMES: Record<string, string> = {
  '01': 'Production Workflow (Studio Dossier)',
  '02': 'Logic Template & Vocal Chain',
  '03': 'A Cappella Stems',
  '04': 'Unreleased Music',
  '05': 'Digital Comic Book',
};

/**
 * Resolves any legacy stage key or folder alias cleanly into one of the 5 Drive Vault folders.
 */
export const getVaultFolderIdForStage = (stageNumOrKey: string | number): string => {
  const normalized = String(stageNumOrKey).trim().replace(/^stage-?/i, '');
  const padded = normalized.padStart(2, '0');
  return VAULT_STAGE_FOLDER_IDS[padded] || VAULT_FOLDER_IDS.PRODUCTION_WORKFLOW;
};
