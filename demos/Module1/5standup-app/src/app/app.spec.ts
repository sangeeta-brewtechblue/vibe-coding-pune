import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { App } from './app';
import { StandupService } from './services/standup.service';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app and render Standup Helper header', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Standup Helper');
  });

  it('should render all three inputs and four blocker categories', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;

    const taskInput = compiled.querySelector('#task-name-input') as HTMLInputElement;
    const slider = compiled.querySelector('#days-delayed-slider') as HTMLInputElement;
    const categories = Array.from(
      compiled.querySelectorAll('.category-pill .category-name'),
    ).map((el) => el.textContent?.trim());

    expect(taskInput).toBeTruthy();
    expect(slider.min).toBe('1');
    expect(slider.max).toBe('10');
    expect(categories).toEqual([
      'Dependency',
      'Scope Creep',
      'Environment',
      'Third-Party API',
    ]);
  });

  it('should show validation error when submitting an empty task name', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    const form = compiled.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(compiled.querySelector('#task-name-error')?.textContent).toContain(
      'Enter a task name',
    );
  });

  it('should generate a concise Scrum update and append it to history', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    const taskInput = compiled.querySelector('#task-name-input') as HTMLInputElement;
    taskInput.value = 'Payment Gateway Retry';
    taskInput.dispatchEvent(new Event('input'));

    const slider = compiled.querySelector('#days-delayed-slider') as HTMLInputElement;
    slider.value = '4';
    slider.dispatchEvent(new Event('input'));

    const thirdPartyBtn = Array.from(
      compiled.querySelectorAll<HTMLButtonElement>('.category-pill'),
    ).find((btn) => btn.textContent?.includes('Third-Party API'));
    thirdPartyBtn?.click();

    const form = compiled.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    const previewText = compiled.querySelector('.message-text')?.textContent ?? '';
    expect(previewText).toContain('Payment Gateway Retry');
    expect(previewText).toContain('4 days');
    expect(previewText.toLowerCase()).toContain('third-party api');

    const historyItems = compiled.querySelectorAll('.history-item');
    expect(historyItems.length).toBe(1);
    expect(historyItems[0].textContent).toContain('Payment Gateway Retry');
  });

  it('should allow deleting and clearing history entries via StandupService', () => {
    const service = TestBed.inject(StandupService);
    const first = service.generateUpdate({
      taskName: 'Auth Migration',
      daysDelayed: 1,
      blockerCategory: 'Dependency',
    });
    const second = service.generateUpdate({
      taskName: 'CI Pipeline Fix',
      daysDelayed: 7,
      blockerCategory: 'Environment',
    });

    expect(service.history().length).toBe(2);
    expect(service.activeUpdate()?.id).toBe(second.id);

    service.selectUpdate(first.id);
    expect(service.activeUpdate()?.id).toBe(first.id);

    service.deleteUpdate(first.id);
    expect(service.history().length).toBe(1);
    expect(service.activeUpdate()?.id).toBe(second.id);

    service.clearHistory();
    expect(service.history().length).toBe(0);
    expect(service.activeUpdate()).toBeNull();
  });

  it('should render Panic Meter and shake only when Days Delayed is greater than 7', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    const slider = compiled.querySelector('#days-delayed-slider') as HTMLInputElement;
    const panicMeter = compiled.querySelector('.panic-meter') as HTMLElement;

    slider.value = '7';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(panicMeter.getAttribute('data-level')).toBe('elevated');
    expect(panicMeter.classList.contains('shaking')).toBe(false);

    slider.value = '8';
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(panicMeter.getAttribute('data-level')).toBe('critical');
    expect(panicMeter.classList.contains('shaking')).toBe(true);
  });

  it('should support Vibe Mode toggle switch and all three vibe modes', async () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;

    const taskInput = compiled.querySelector('#task-name-input') as HTMLInputElement;
    taskInput.value = 'Checkout Redesign';
    taskInput.dispatchEvent(new Event('input'));

    const vibeSwitch = compiled.querySelector('[role="switch"]') as HTMLButtonElement;
    expect(vibeSwitch.getAttribute('aria-checked')).toBe('false');

    const modeButtons = Array.from(
      compiled.querySelectorAll<HTMLButtonElement>('.vibe-pill'),
    );
    expect(modeButtons.map((b) => b.querySelector('.vibe-name')?.textContent?.trim())).toEqual([
      'Corporate Buzzword Spin',
      'Brutal Developer Honesty',
      'Blame the Legacy Code',
    ]);

    // Selecting Brutal Developer Honesty activates Vibe Mode
    modeButtons[1].click();
    fixture.detectChanges();
    expect(vibeSwitch.getAttribute('aria-checked')).toBe('true');

    const form = compiled.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();

    expect(compiled.querySelector('.vibe-badge')?.textContent?.trim()).toBe(
      'Brutal Developer Honesty',
    );

    // Toggling switch off restores standard Scrum output
    vibeSwitch.click();
    fixture.detectChanges();
    expect(vibeSwitch.getAttribute('aria-checked')).toBe('false');

    form.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
    expect(compiled.querySelector('.preview-meta .vibe-badge')).toBeNull();
  });

  it('should switch to 90s Panic Mode, show fake deploy progress bar, and toggle Boss spreadsheet', async () => {
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const compiled = fixture.nativeElement as HTMLElement;

      const retroBtn = Array.from(
        compiled.querySelectorAll<HTMLButtonElement>('.theme-btn'),
      ).find((btn) => btn.textContent?.includes('90s Panic Mode'));
      expect(retroBtn).toBeTruthy();

      retroBtn?.click();
      fixture.detectChanges();
      expect(document.documentElement.getAttribute('data-theme')).toBe('retro90s');

      const taskInput = compiled.querySelector('#task-name-input') as HTMLInputElement;
      taskInput.value = 'Hotfix DB Pool';
      taskInput.dispatchEvent(new Event('input'));

      const form = compiled.querySelector('form') as HTMLFormElement;
      form.dispatchEvent(new Event('submit'));
      fixture.detectChanges();

      expect(compiled.querySelector('.deploy-label')?.textContent).toContain(
        'Deploying to Production... Praying...',
      );
      expect(compiled.querySelector('.message-text')).toBeNull();

      vi.advanceTimersByTime(1500);
      fixture.detectChanges();

      expect(compiled.querySelector('.deploy-label')).toBeNull();
      expect(compiled.querySelector('.message-text')?.textContent).toContain('Hotfix DB Pool');

      const bossBtn = compiled.querySelector('.boss-panic-btn') as HTMLButtonElement;
      expect(bossBtn.textContent).toContain('Boss Approaching');
      bossBtn.click();
      fixture.detectChanges();

      expect(compiled.querySelector('app-boss-spreadsheet')).toBeTruthy();
      expect((compiled.querySelector('.app-shell') as HTMLElement).hidden).toBe(true);

      const resumeBtn = compiled.querySelector('.resume-btn') as HTMLButtonElement;
      resumeBtn.click();
      fixture.detectChanges();

      expect(compiled.querySelector('app-boss-spreadsheet')).toBeNull();
      expect((compiled.querySelector('.app-shell') as HTMLElement).hidden).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });
});
