import { Component, computed, input } from '@angular/core';

type PanicLevel = 'calm' | 'sweating' | 'elevated' | 'critical';

interface PanicState {
  level: PanicLevel;
  label: string;
  sublabel: string;
  color: string;
}

const ARC_LENGTH = 141.37; // Half-circumference for r = 45 (pi * 45)

@Component({
  selector: 'app-panic-meter',
  standalone: true,
  templateUrl: './panic-meter.html',
  styleUrl: './panic-meter.css',
})
export class PanicMeterComponent {
  readonly daysDelayed = input.required<number>();

  readonly arcLength = ARC_LENGTH;

  readonly isPanicking = computed(() => this.daysDelayed() > 7);

  readonly percentage = computed(() =>
    Math.min(100, Math.max(10, Math.round((this.daysDelayed() / 10) * 100))),
  );

  readonly dashOffset = computed(
    () => ARC_LENGTH * (1 - this.percentage() / 100),
  );

  readonly gaugeState = computed<PanicState>(() => {
    const days = this.daysDelayed();
    if (days <= 3) {
      return {
        level: 'calm',
        label: 'Calm',
        sublabel: 'Manageable sprint buffer',
        color: '#10b981',
      };
    }
    if (days <= 5) {
      return {
        level: 'sweating',
        label: 'Sweating',
        sublabel: 'Keep an eye on scope',
        color: '#f59e0b',
      };
    }
    if (days <= 7) {
      return {
        level: 'elevated',
        label: 'High Alert',
        sublabel: 'Escalation territory',
        color: '#f97316',
      };
    }
    return {
      level: 'critical',
      label: 'PANIC',
      sublabel: 'Send coffee & hotfix',
      color: '#ef4444',
    };
  });
}
