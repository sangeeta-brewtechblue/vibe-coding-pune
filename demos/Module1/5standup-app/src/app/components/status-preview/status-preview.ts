import { DatePipe } from '@angular/common';
import { Component, computed, input, OnDestroy, signal } from '@angular/core';
import { getVibeModeLabel, StandupUpdate } from '../../models/standup.model';
import { copyTextToClipboard } from '../../utils/clipboard.util';

@Component({
  selector: 'app-status-preview',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './status-preview.html',
  styleUrl: './status-preview.css',
})
export class StatusPreviewComponent implements OnDestroy {
  readonly update = input<StandupUpdate | null>(null);
  readonly deploying = input(false);
  readonly deployProgress = input(0);
  readonly copied = signal(false);
  readonly vibeLabel = computed(() => getVibeModeLabel(this.update()?.vibeMode));

  private resetTimer: ReturnType<typeof setTimeout> | null = null;

  async copyUpdate(): Promise<void> {
    const current = this.update();
    if (!current) {
      return;
    }

    const ok = await copyTextToClipboard(current.message);
    if (!ok) {
      return;
    }

    this.copied.set(true);
    if (this.resetTimer) {
      clearTimeout(this.resetTimer);
    }
    this.resetTimer = setTimeout(() => {
      this.copied.set(false);
    }, 2000);
  }

  ngOnDestroy(): void {
    if (this.resetTimer) {
      clearTimeout(this.resetTimer);
    }
  }
}
