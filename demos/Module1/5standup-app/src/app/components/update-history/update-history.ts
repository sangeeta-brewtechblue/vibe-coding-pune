import { DatePipe } from '@angular/common';
import { Component, input, OnDestroy, output, signal } from '@angular/core';
import { getVibeModeLabel, StandupUpdate } from '../../models/standup.model';
import { copyTextToClipboard } from '../../utils/clipboard.util';

@Component({
  selector: 'app-update-history',
  standalone: true,
  imports: [DatePipe],
  templateUrl: './update-history.html',
  styleUrl: './update-history.css',
})
export class UpdateHistoryComponent implements OnDestroy {
  readonly items = input.required<StandupUpdate[]>();
  readonly activeId = input<string | null>(null);

  readonly selectItem = output<string>();
  readonly deleteItem = output<string>();
  readonly clearAll = output<void>();

  readonly copiedId = signal<string | null>(null);
  readonly vibeLabel = getVibeModeLabel;
  private resetTimer: ReturnType<typeof setTimeout> | null = null;

  async copyEntry(event: Event, entry: StandupUpdate): Promise<void> {
    event.stopPropagation();
    const ok = await copyTextToClipboard(entry.message);
    if (!ok) {
      return;
    }

    this.copiedId.set(entry.id);
    if (this.resetTimer) {
      clearTimeout(this.resetTimer);
    }
    this.resetTimer = setTimeout(() => {
      this.copiedId.set(null);
    }, 1800);
  }

  removeEntry(event: Event, id: string): void {
    event.stopPropagation();
    this.deleteItem.emit(id);
  }

  ngOnDestroy(): void {
    if (this.resetTimer) {
      clearTimeout(this.resetTimer);
    }
  }
}
