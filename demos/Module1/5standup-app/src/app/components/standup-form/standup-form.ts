import { Component, computed, output, signal } from '@angular/core';
import {
  ActiveVibeOption,
  BLOCKER_CATEGORIES,
  BlockerCategory,
  GenerateStandupPayload,
  VIBE_MODES,
  VibeMode,
} from '../../models/standup.model';
import { PanicMeterComponent } from '../panic-meter/panic-meter';

const CATEGORY_HINTS: Record<BlockerCategory, string> = {
  Dependency: 'Blocked by another team or upstream PR',
  'Scope Creep': 'New requirements added mid-sprint',
  Environment: 'CI, staging, or local infra issue',
  'Third-Party API': 'External vendor outage or API change',
};

@Component({
  selector: 'app-standup-form',
  standalone: true,
  imports: [PanicMeterComponent],
  templateUrl: './standup-form.html',
  styleUrl: './standup-form.css',
})
export class StandupFormComponent {
  readonly generate = output<GenerateStandupPayload>();

  readonly categories = BLOCKER_CATEGORIES;
  readonly categoryHints = CATEGORY_HINTS;
  readonly vibeModes = VIBE_MODES;

  readonly taskName = signal('');
  readonly daysDelayed = signal(2);
  readonly blockerCategory = signal<BlockerCategory>('Dependency');
  readonly vibeEnabled = signal(false);
  readonly selectedVibe = signal<ActiveVibeOption>('corporate');
  readonly showError = signal(false);

  readonly trimmedTask = computed(() => this.taskName().trim());
  readonly isValid = computed(() => this.trimmedTask().length > 0);
  readonly effectiveVibeMode = computed<VibeMode>(() =>
    this.vibeEnabled() ? this.selectedVibe() : 'standard',
  );
  readonly delayLabel = computed(() => {
    const days = this.daysDelayed();
    return days === 1 ? '1 day' : `${days} days`;
  });

  readonly severityInfo = computed(() => {
    const days = this.daysDelayed();
    if (days <= 2) {
      return { label: 'Low impact', tone: 'low' as const };
    }
    if (days <= 5) {
      return { label: 'Moderate', tone: 'medium' as const };
    }
    return { label: 'At risk', tone: 'high' as const };
  });

  readonly sliderProgress = computed(() => ((this.daysDelayed() - 1) / 9) * 100);

  onTaskInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.taskName.set(value);
    if (this.showError() && value.trim().length > 0) {
      this.showError.set(false);
    }
  }

  onDaysChange(event: Event): void {
    const value = Number((event.target as HTMLInputElement).value);
    this.daysDelayed.set(Math.min(10, Math.max(1, value)));
  }

  selectCategory(category: BlockerCategory): void {
    this.blockerCategory.set(category);
  }

  toggleVibeMode(): void {
    this.vibeEnabled.update((enabled) => !enabled);
  }

  selectVibeMode(mode: ActiveVibeOption): void {
    this.vibeEnabled.set(true);
    this.selectedVibe.set(mode);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
    if (!this.isValid()) {
      this.showError.set(true);
      return;
    }

    this.showError.set(false);
    this.generate.emit({
      taskName: this.trimmedTask(),
      daysDelayed: this.daysDelayed(),
      blockerCategory: this.blockerCategory(),
      vibeMode: this.effectiveVibeMode(),
    });
  }
}
