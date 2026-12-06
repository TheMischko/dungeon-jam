import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  HostListener,
  inject,
  input,
  model,
  OnDestroy,
  output,
  signal,
  untracked,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NgClass } from '@angular/common';
import { MatButton } from '@angular/material/button';
import { iconSet } from '@general/icons/icons';
import { ButtonSize } from '@general/models/button.model';
import { KeyboardShortcutService } from '@general/services/keyboard-shortcut.service';
import { LucideDynamicIcon } from '@lucide/angular';

export type PlayerPlayButtonState = 'play' | 'pause' | 'stop' | 'fadeToStop';

const STOP_PREVIEW_DELAY_MS = 500;
const STOP_TRIGGER_HOLD_MS = 900;
const STOP_FILL_RESET_DELAY_MS = 160;

@Component({
  selector: 'app-player-play-button',
  standalone: true,
  imports: [MatButton, LucideDynamicIcon, NgClass],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './player-play-button.component.scss',
  templateUrl: './player-play-button.component.html',
})
export class PlayerPlayButtonComponent implements OnDestroy {
  readonly state = model<PlayerPlayButtonState>('play');
  readonly size = input<ButtonSize>('regular');
  readonly disabled = input<boolean>(false);
  readonly trackId = input<string | undefined>(undefined);

  readonly clicked = output<PlayerPlayButtonState>();

  private readonly keyboardShortcutService = inject(KeyboardShortcutService);

  constructor() {
    effect(() => {
      this.trackId();
      untracked(() => {
        if (this.isHoldingToStop() || this.state() === 'stop') {
          this.cancelStopPreview();
        }
      });
    });

    this.keyboardShortcutService.playPauseKeyDown$
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (!this.disabled()) {
          this.beginHold();
        }
      });

    this.keyboardShortcutService.playPauseKeyUp$
      .pipe(takeUntilDestroyed())
      .subscribe(() => {
        if (!this.disabled()) {
          this.releaseSpaceHold();
        }
      });
  }

  readonly stateBeforeHold = signal<PlayerPlayButtonState>('play');
  readonly isHoldingToStop = signal<boolean>(false);
  readonly stopFillProgress = signal<number>(0);

  readonly iconClass = computed(() => `icon-${this.size()}`);
  readonly buttonClass = computed(() => [
    `button-${this.size()}`,
    'icon-button',
    'icon-only-button',
    'stop-fill-button',
    this.isHoldingToStop() ? 'stop-preview-active' : '',
  ]);
  readonly iconSize = computed(() => {
    const size = this.size();
    switch (size) {
      case 'small':
        return 17;
      case 'large':
        return 28;
      default:
        return 22;
    }
  });
  readonly ariaLabel = computed(() => this.state());
  readonly stopFillHeight = computed(
    () => `${Math.round(this.stopFillProgress() * 100)}%`
  );

  readonly currentIcon = computed(() => {
    switch (this.state()) {
      case 'pause':
        return iconSet.PauseIcon;
      case 'stop':
        return iconSet.StopIcon;
      default:
        return iconSet.PlayIcon;
    }
  });

  private isPointerDown = false;
  private ignoreNextClick = false;
  private previewTimerId: number | undefined;
  private stopTimerId: number | undefined;
  private fillResetTimerId: number | undefined;
  private fillAnimationFrameId: number | undefined;
  private stopFillStartTimestamp = 0;

  protected buttonClicked(event: MouseEvent): void {
    if (this.disabled() || event.button !== 0) {
      return;
    }
    if (this.ignoreNextClick) {
      event.preventDefault();
      this.ignoreNextClick = false;
      return;
    }

    this.emitClickAndToggleState();
  }

  protected startStopHold(event: PointerEvent): void {
    if (this.disabled() || event.button !== 0) {
      return;
    }

    this.beginHold();
  }

  protected releaseStopHold(event: MouseEvent): void {
    if (this.disabled() || event.button !== 0) {
      return;
    }

    this.endHold(event);
  }

  @HostListener('window:blur')
  protected cancelStopHoldOnLeave(): void {
    const wasPointerDown = this.isPointerDown;
    this.isPointerDown = false;
    this.clearPreviewTimer();

    if (wasPointerDown) {
      this.ignoreNextClick = true;
    }

    if (!this.isHoldingToStop()) {
      return;
    }

    this.cancelStopPreview();
  }

  protected handleKeyDown(event: KeyboardEvent): void {
    if (event.code !== 'Space' || this.disabled()) {
      return;
    }

    event.preventDefault();
    if (event.repeat) {
      return;
    }

    this.beginHold();
  }

  protected handleKeyUp(event: KeyboardEvent): void {
    if (event.code !== 'Space' || this.disabled()) {
      return;
    }

    event.preventDefault();
    this.releaseSpaceHold(event);
  }

  private releaseSpaceHold(event?: Event): void {
    if (this.ignoreNextClick) {
      this.ignoreNextClick = false;
      return;
    }

    const wasHolding = this.isHoldingToStop();
    this.endHold(event);
    if (!wasHolding) {
      this.emitClickAndToggleState();
    }
  }

  private emitClickAndToggleState(): void {
    this.clicked.emit(this.state());
    if (this.state() === 'play') {
      this.state.set('pause');
      return;
    }

    if (this.state() === 'pause') {
      this.state.set('play');
    }
  }

  private beginHold(): void {
    this.ignoreNextClick = false;

    if (this.state() === 'stop') {
      this.clicked.emit('stop');
      this.ignoreNextClick = true;
      return;
    }

    this.clearFillResetTimer();
    this.stopFillProgress.set(0);
    this.isPointerDown = true;
    this.clearPreviewTimer();

    if (this.state() === 'play') {
      return;
    }

    this.stateBeforeHold.set(this.state());
    this.previewTimerId = window.setTimeout(
      this.enterStopPreview,
      STOP_PREVIEW_DELAY_MS
    );
  }

  private endHold(event?: Event): void {
    this.isPointerDown = false;
    this.clearPreviewTimer();

    if (!this.isHoldingToStop()) {
      return;
    }

    event?.preventDefault();
    this.ignoreNextClick = true;
    this.cancelStopPreview();
  }

  ngOnDestroy(): void {
    this.clearAllTimers();
  }

  private readonly enterStopPreview = (): void => {
    this.previewTimerId = undefined;

    if (!this.isPointerDown || this.disabled()) {
      return;
    }

    if (this.state() === 'play') {
      return;
    }

    this.isHoldingToStop.set(true);
    this.state.set('stop');
    this.stopFillProgress.set(0);
    this.stopFillStartTimestamp = performance.now();
    this.scheduleNextFillFrame();
    this.stopTimerId = window.setTimeout(
      this.triggerStopFromHold,
      STOP_TRIGGER_HOLD_MS
    );
  };

  private readonly triggerStopFromHold = (): void => {
    this.stopTimerId = undefined;

    if (!this.isHoldingToStop()) {
      return;
    }

    this.stopFillProgress.set(1);
    this.isHoldingToStop.set(false);
    this.state.set('stop');
    this.clicked.emit('fadeToStop');
    this.ignoreNextClick = true;
    this.clearFillAnimationFrame();
    this.scheduleFillReset();
  };

  private readonly updateFillProgressFrame = (timestamp: number): void => {
    if (!this.isHoldingToStop()) {
      this.fillAnimationFrameId = undefined;
      return;
    }

    const elapsed = timestamp - this.stopFillStartTimestamp;
    const progress = Math.min(elapsed / STOP_TRIGGER_HOLD_MS, 1);
    this.stopFillProgress.set(progress);

    if (progress >= 1) {
      this.fillAnimationFrameId = undefined;
      return;
    }

    this.scheduleNextFillFrame();
  };

  private cancelStopPreview(): void {
    this.clearFillResetTimer();
    this.isHoldingToStop.set(false);
    this.stopFillProgress.set(0);
    this.clearStopTimer();
    this.clearFillAnimationFrame();
    this.state.set(this.stateBeforeHold());
  }

  private scheduleNextFillFrame(): void {
    this.clearFillAnimationFrame();
    this.fillAnimationFrameId = window.requestAnimationFrame(
      this.updateFillProgressFrame
    );
  }

  private scheduleFillReset(): void {
    this.clearFillResetTimer();
    this.fillResetTimerId = window.setTimeout(() => {
      this.stopFillProgress.set(0);
      this.fillResetTimerId = undefined;
    }, STOP_FILL_RESET_DELAY_MS);
  }

  private clearPreviewTimer(): void {
    if (this.previewTimerId === undefined) {
      return;
    }

    window.clearTimeout(this.previewTimerId);
    this.previewTimerId = undefined;
  }

  private clearStopTimer(): void {
    if (this.stopTimerId === undefined) {
      return;
    }

    window.clearTimeout(this.stopTimerId);
    this.stopTimerId = undefined;
  }

  private clearFillResetTimer(): void {
    if (this.fillResetTimerId === undefined) {
      return;
    }

    window.clearTimeout(this.fillResetTimerId);
    this.fillResetTimerId = undefined;
  }

  private clearFillAnimationFrame(): void {
    if (this.fillAnimationFrameId === undefined) {
      return;
    }

    window.cancelAnimationFrame(this.fillAnimationFrameId);
    this.fillAnimationFrameId = undefined;
  }

  private clearAllTimers(): void {
    this.clearPreviewTimer();
    this.clearStopTimer();
    this.clearFillResetTimer();
    this.clearFillAnimationFrame();
  }
}
