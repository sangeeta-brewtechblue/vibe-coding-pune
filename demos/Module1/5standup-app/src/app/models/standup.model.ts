export const BLOCKER_CATEGORIES = [
  'Dependency',
  'Scope Creep',
  'Environment',
  'Third-Party API',
] as const;

export type BlockerCategory = (typeof BLOCKER_CATEGORIES)[number];

export type DelaySeverity = 'low' | 'medium' | 'high';

export type AppTheme = 'modern' | 'retro90s';

export type VibeMode = 'standard' | 'corporate' | 'honest' | 'legacy';

export type ActiveVibeOption = Exclude<VibeMode, 'standard'>;

export interface VibeModeMeta {
  id: ActiveVibeOption;
  label: string;
  hint: string;
}

export const VIBE_MODES: readonly VibeModeMeta[] = [
  {
    id: 'corporate',
    label: 'Corporate Buzzword Spin',
    hint: 'Synergy-filled executive jargon',
  },
  {
    id: 'honest',
    label: 'Brutal Developer Honesty',
    hint: 'Unfiltered engineering truth',
  },
  {
    id: 'legacy',
    label: 'Blame the Legacy Code',
    hint: 'Point squarely at 2014 tech debt',
  },
] as const;

export interface StandupUpdate {
  id: string;
  taskName: string;
  daysDelayed: number;
  blockerCategory: BlockerCategory;
  severity: DelaySeverity;
  vibeMode?: VibeMode;
  message: string;
  createdAt: string;
}

export interface GenerateStandupPayload {
  taskName: string;
  daysDelayed: number;
  blockerCategory: BlockerCategory;
  vibeMode?: VibeMode;
}

export function getVibeModeLabel(mode?: VibeMode): string | null {
  if (!mode || mode === 'standard') {
    return null;
  }
  return VIBE_MODES.find((item) => item.id === mode)?.label ?? null;
}
