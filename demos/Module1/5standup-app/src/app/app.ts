import { Component, inject } from '@angular/core';
import { BossSpreadsheetComponent } from './components/boss-spreadsheet/boss-spreadsheet';
import { StandupFormComponent } from './components/standup-form/standup-form';
import { StatusPreviewComponent } from './components/status-preview/status-preview';
import { UpdateHistoryComponent } from './components/update-history/update-history';
import { GenerateStandupPayload } from './models/standup.model';
import { StandupService } from './services/standup.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    StandupFormComponent,
    StatusPreviewComponent,
    UpdateHistoryComponent,
    BossSpreadsheetComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly standup = inject(StandupService);

  onGenerate(payload: GenerateStandupPayload): void {
    this.standup.generateUpdate(payload);
  }
}
