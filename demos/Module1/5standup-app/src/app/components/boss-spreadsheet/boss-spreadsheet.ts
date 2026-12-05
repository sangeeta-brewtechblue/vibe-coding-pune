import { Component, output } from '@angular/core';

interface SpreadsheetRow {
  label: string;
  dept: string;
  q3: string;
  q4: string;
  variance: string;
  status: string;
}

const SPREADSHEET_ROWS: readonly SpreadsheetRow[] = [
  { label: 'Cloud Infra Amortization', dept: 'Platform', q3: '$142,800', q4: '$148,120', variance: '+3.7%', status: 'Reviewed' },
  { label: 'License Compliance Audit', dept: 'Ops', q3: '$38,450', q4: '$38,450', variance: '0.0%', status: 'Approved' },
  { label: 'Q4 Headcount Variance', dept: 'Engineering', q3: '$412,000', q4: '$419,500', variance: '+1.8%', status: 'Pending' },
  { label: 'TPS Report Latency SLA', dept: 'QA', q3: '99.41%', q4: '99.48%', variance: '+0.1%', status: 'On Track' },
  { label: 'Legacy Middleware Upkeep', dept: 'Core', q3: '$64,210', q4: '$71,900', variance: '+12.0%', status: 'Flagged' },
  { label: 'Data Warehouse Archival', dept: 'Analytics', q3: '$29,300', q4: '$28,750', variance: '-1.9%', status: 'Approved' },
  { label: 'Vendor API Seat Allocation', dept: 'Integrations', q3: '$19,800', q4: '$21,400', variance: '+8.1%', status: 'Reviewed' },
  { label: 'Quarterly Security Training', dept: 'Security', q3: '94.0%', q4: '98.5%', variance: '+4.5%', status: 'On Track' },
  { label: 'Staging Cluster Idle Cost', dept: 'DevOps', q3: '$15,620', q4: '$16,090', variance: '+3.0%', status: 'Pending' },
  { label: 'Enterprise Support Retainer', dept: 'IT', q3: '$52,000', q4: '$52,000', variance: '0.0%', status: 'Approved' },
  { label: 'Cross-Team Synergy Index', dept: 'PMO', q3: '87.2', q4: '88.1', variance: '+1.0%', status: 'Reviewed' },
  { label: 'Total Projected OpEx', dept: 'Consolidated', q3: '$774,180', q4: '$796,210', variance: '+2.8%', status: 'Draft' },
];

@Component({
  selector: 'app-boss-spreadsheet',
  standalone: true,
  templateUrl: './boss-spreadsheet.html',
  styleUrl: './boss-spreadsheet.css',
  host: {
    '(window:keydown.escape)': 'exit.emit()',
  },
})
export class BossSpreadsheetComponent {
  readonly exit = output<void>();
  readonly columns = ['A', 'B', 'C', 'D', 'E', 'F'];
  readonly rows = SPREADSHEET_ROWS;
}
