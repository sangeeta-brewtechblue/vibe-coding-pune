import { computed, effect, Injectable, OnDestroy, signal } from '@angular/core';
import {
  ActiveVibeOption,
  AppTheme,
  BlockerCategory,
  DelaySeverity,
  GenerateStandupPayload,
  StandupUpdate,
  VibeMode,
} from '../models/standup.model';

const STORAGE_KEY = 'standup-helper.history.v1';
const THEME_STORAGE_KEY = 'standup-helper.theme.v1';
const DEPLOY_STEPS = [14, 29, 47, 65, 81, 94, 100] as const;
const DEPLOY_TICK_MS = 180;

const CATEGORY_TEMPLATES: Record<
  BlockerCategory,
  Record<DelaySeverity, (task: string, delayLabel: string) => string>
> = {
  Dependency: {
    low: (task, delay) =>
      `${task} is delayed by ${delay} due to an upstream dependency. Syncing with the owning team for an ETA today while completing independent subtasks.`,
    medium: (task, delay) =>
      `${task} is ${delay} behind schedule waiting on an upstream dependency. Escalating handoff priority at standup and progressing unblocked work in parallel.`,
    high: (task, delay) =>
      `${task} is at risk (${delay} delayed) due to a sustained upstream dependency blocker. Requesting a cross-team sync today to unblock or re-sequence sprint scope.`,
  },
  'Scope Creep': {
    low: (task, delay) =>
      `${task} is delayed by ${delay} following newly added requirements. Reviewing the scope delta with the PO today to lock acceptance criteria.`,
    medium: (task, delay) =>
      `${task} is ${delay} behind due to mid-sprint scope expansion. Splitting core MVP deliverables from follow-up items with product alignment today.`,
    high: (task, delay) =>
      `${task} is ${delay} delayed from cumulative scope additions. Recommending a sprint scope trade-off today so core functionality can ship on time.`,
  },
  Environment: {
    low: (task, delay) =>
      `${task} is delayed by ${delay} due to staging environment instability. Troubleshooting configuration with DevOps to resume verification today.`,
    medium: (task, delay) =>
      `${task} is ${delay} behind schedule from ongoing CI/environment provisioning issues. Pairing with platform engineering today to restore a clean target.`,
    high: (task, delay) =>
      `${task} has been blocked for ${delay} by persistent environment failures. Escalating for dedicated DevOps triage today and evaluating a fallback environment.`,
  },
  'Third-Party API': {
    low: (task, delay) =>
      `${task} is delayed by ${delay} due to third-party API behavior discrepancies. Validating vendor docs and continuing integration against mocks today.`,
    medium: (task, delay) =>
      `${task} is ${delay} behind waiting on third-party API fixes from the vendor. Following up on our support ticket today and implementing defensive fallbacks.`,
    high: (task, delay) =>
      `${task} is at risk (${delay} delayed) due to an unresolved third-party API limitation. Proposing a feature-flagged or stubbed release path at standup today.`,
  },
};

const VIBE_TEMPLATES: Record<
  ActiveVibeOption,
  Record<BlockerCategory, (task: string, delayLabel: string) => string>
> = {
  corporate: {
    Dependency: (task, delay) =>
      `${task} is undergoing a strategic ${delay} alignment window to maximize cross-functional synergy with upstream stakeholders while unlocking parallel value streams.`,
    'Scope Creep': (task, delay) =>
      `${task} is leveraging an agile ${delay} value-expansion pivot as we harmonize emerging stakeholder OKRs into a holistic north-star deliverable.`,
    Environment: (task, delay) =>
      `${task} is in a ${delay} cloud-readiness recalibration phase as our platform champions optimize end-to-end deployment velocity and operational resilience.`,
    'Third-Party API': (task, delay) =>
      `${task} is executing a ${delay} external ecosystem synchronization cycle to future-proof mission-critical partner integrations at enterprise scale.`,
  },
  honest: {
    Dependency: (task, delay) =>
      `${task} is ${delay} late because I'm staring at someone else's unreviewed PR and refreshing Slack instead of shipping code.`,
    'Scope Creep': (task, delay) =>
      `${task} slipped ${delay} because "one tiny tweak" turned into a rewrite—also I spent 4 hours centering a div and accidentally broke prod.`,
    Environment: (task, delay) =>
      `${task} is ${delay} behind because it works on my machine, catches fire in staging, and Docker just consumed 18 GB of RAM for sport.`,
    'Third-Party API': (task, delay) =>
      `${task} is delayed ${delay} because the vendor API returns 200 OK with an error string in plain text and their docs haven't been updated since 2019.`,
  },
  legacy: {
    Dependency: (task, delay) =>
      `${task} is ${delay} delayed after touching one helper unearthed a 2014 spaghetti module with zero tests and a comment saying "do not delete or payroll stops".`,
    'Scope Creep': (task, delay) =>
      `${task} slipped ${delay} because the new requirement collided with a 900-line legacy god-object that crashes in prod if you rename a single variable.`,
    Environment: (task, delay) =>
      `${task} is ${delay} behind because the legacy CI script depends on an undocumented bash hack, three global env vars, and a Node version older than our interns.`,
    'Third-Party API': (task, delay) =>
      `${task} is ${delay} delayed because our legacy integration layer still builds XML via string concatenation and nobody alive knows how its auth token refreshes.`,
  },
};

@Injectable({ providedIn: 'root' })
export class StandupService implements OnDestroy {
  private readonly historyState = signal<StandupUpdate[]>(this.loadHistory());
  private readonly activeIdState = signal<string | null>(
    this.historyState()[0]?.id ?? null,
  );
  private readonly themeState = signal<AppTheme>(this.loadTheme());
  private readonly bossModeState = signal(false);
  private readonly deployingState = signal(false);
  private readonly deployProgressState = signal(0);

  private deployTimer: ReturnType<typeof setInterval> | null = null;
  private pendingEntry: StandupUpdate | null = null;

  /** Full list of generated standup updates, newest first. */
  readonly history = this.historyState.asReadonly();

  /** Currently highlighted/previewed update ID. */
  readonly activeId = this.activeIdState.asReadonly();

  /** Active visual theme ('modern' | 'retro90s'). */
  readonly theme = this.themeState.asReadonly();

  /** Whether the fake spreadsheet panic screen is currently active. */
  readonly bossMode = this.bossModeState.asReadonly();

  /** Whether the 90s fake deploy progress bar is currently running. */
  readonly isDeploying = this.deployingState.asReadonly();

  /** Progress percentage (0-100) for the 90s fake deploy bar. */
  readonly deployProgress = this.deployProgressState.asReadonly();

  /** Currently displayed standup update in the preview card. */
  readonly activeUpdate = computed(() => {
    const list = this.historyState();
    const id = this.activeIdState();
    if (list.length === 0) {
      return null;
    }
    return list.find((item) => item.id === id) ?? list[0];
  });

  readonly totalCount = computed(() => this.historyState().length);

  constructor() {
    effect(() => {
      this.saveHistory(this.historyState());
    });
    effect(() => {
      const currentTheme = this.themeState();
      this.saveTheme(currentTheme);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', currentTheme);
      }
    });
  }

  setTheme(theme: AppTheme): void {
    this.themeState.set(theme);
    if (theme === 'modern') {
      this.bossModeState.set(false);
      if (this.deployingState() && this.pendingEntry) {
        const entry = this.pendingEntry;
        this.clearDeployTimer();
        this.commitEntry(entry);
      }
    }
  }

  activateBossMode(): void {
    this.bossModeState.set(true);
  }

  exitBossMode(): void {
    this.bossModeState.set(false);
  }

  /**
   * Generates a concise Scrum standup update, prepends it to history, and activates it.
   * In '90s Panic Mode', runs a simulated deploy progress bar before revealing the update.
   */
  generateUpdate(payload: GenerateStandupPayload): StandupUpdate {
    const taskName = payload.taskName.trim();
    const daysDelayed = Math.min(10, Math.max(1, Math.round(payload.daysDelayed)));
    const severity = this.resolveSeverity(daysDelayed);
    const vibeMode: VibeMode = payload.vibeMode ?? 'standard';
    const delayLabel = daysDelayed === 1 ? '1 day' : `${daysDelayed} days`;
    const vibeDelayArg = vibeMode === 'corporate' ? `${daysDelayed}-day` : delayLabel;

    const message =
      vibeMode === 'standard'
        ? CATEGORY_TEMPLATES[payload.blockerCategory][severity](taskName, delayLabel)
        : VIBE_TEMPLATES[vibeMode][payload.blockerCategory](taskName, vibeDelayArg);

    const entry: StandupUpdate = {
      id: this.createId(),
      taskName,
      daysDelayed,
      blockerCategory: payload.blockerCategory,
      severity,
      vibeMode,
      message,
      createdAt: new Date().toISOString(),
    };

    if (this.themeState() === 'retro90s') {
      this.startFakeDeploy(entry);
      return entry;
    }

    this.clearDeployTimer();
    this.commitEntry(entry);
    return entry;
  }

  ngOnDestroy(): void {
    this.clearDeployTimer();
  }

  private commitEntry(entry: StandupUpdate): void {
    this.historyState.update((items) => [entry, ...items]);
    this.activeIdState.set(entry.id);
    this.pendingEntry = null;
  }

  private startFakeDeploy(entry: StandupUpdate): void {
    this.clearDeployTimer();
    this.pendingEntry = entry;
    this.deployingState.set(true);
    this.deployProgressState.set(DEPLOY_STEPS[0]);

    let stepIndex = 1;
    this.deployTimer = setInterval(() => {
      if (stepIndex < DEPLOY_STEPS.length) {
        this.deployProgressState.set(DEPLOY_STEPS[stepIndex]);
        stepIndex += 1;
        return;
      }
      this.clearDeployTimer();
      this.commitEntry(entry);
    }, DEPLOY_TICK_MS);
  }

  private clearDeployTimer(): void {
    if (this.deployTimer) {
      clearInterval(this.deployTimer);
      this.deployTimer = null;
    }
    this.deployingState.set(false);
    this.deployProgressState.set(0);
  }

  selectUpdate(id: string): void {
    this.activeIdState.set(id);
  }

  deleteUpdate(id: string): void {
    this.historyState.update((items) => items.filter((item) => item.id !== id));
    if (this.activeIdState() === id) {
      this.activeIdState.set(this.historyState()[0]?.id ?? null);
    }
  }

  clearHistory(): void {
    this.historyState.set([]);
    this.activeIdState.set(null);
  }

  private resolveSeverity(days: number): DelaySeverity {
    if (days <= 2) {
      return 'low';
    }
    if (days <= 5) {
      return 'medium';
    }
    return 'high';
  }

  private createId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }

  private loadHistory(): StandupUpdate[] {
    if (typeof localStorage === 'undefined') {
      return [];
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as StandupUpdate[]) : [];
    } catch {
      return [];
    }
  }

  private saveHistory(items: StandupUpdate[]): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }

  private loadTheme(): AppTheme {
    if (typeof localStorage === 'undefined') {
      return 'modern';
    }
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'retro90s' ? 'retro90s' : 'modern';
    } catch {
      return 'modern';
    }
  }

  private saveTheme(theme: AppTheme): void {
    if (typeof localStorage === 'undefined') {
      return;
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors.
    }
  }
}
