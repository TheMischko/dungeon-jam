import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import { isTypingOrInteractiveTarget } from '@general/utils/is-typing-target';

@Injectable({
  providedIn: 'root',
})
export class KeyboardShortcutService {
  private readonly playPauseKeyDown = new Subject<void>();
  readonly playPauseKeyDown$ = this.playPauseKeyDown.asObservable();

  private readonly playPauseKeyUp = new Subject<void>();
  readonly playPauseKeyUp$ = this.playPauseKeyUp.asObservable();

  private readonly closeSignal = new Subject<void>();
  readonly closeSignal$ = this.closeSignal.asObservable();

  private initialized = false;

  initialize(): void {
    if (this.initialized) {
      return;
    }
    this.initialized = true;

    window.addEventListener('keydown', (event: KeyboardEvent) => {
      this.listenForPlayPauseKeyDown(event);
      this.listenForEscapeKeydown(event);
    });

    window.addEventListener('keyup', (event: KeyboardEvent) => {
      this.listenForPlayPauseKeyUp(event);
    });
  }

  private listenForPlayPauseKeyDown(event: KeyboardEvent): void {
    if (event.code !== 'Space' && event.key !== ' ') {
      return;
    }
    if (isTypingOrInteractiveTarget(event.target)) {
      return;
    }
    event.preventDefault();
    if (event.repeat) {
      return;
    }
    this.playPauseKeyDown.next();
  }

  private listenForPlayPauseKeyUp(event: KeyboardEvent): void {
    if (event.code !== 'Space' && event.key !== ' ') {
      return;
    }
    if (isTypingOrInteractiveTarget(event.target)) {
      return;
    }
    event.preventDefault();
    this.playPauseKeyUp.next();
  }

  private listenForEscapeKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Escape') {
      return;
    }
    if (isTypingOrInteractiveTarget(event.target)) {
      if (event.target) {
        (event.target as HTMLElement).blur();
      }
      return;
    }
    event.preventDefault();
    this.closeSignal.next();
  }
}
