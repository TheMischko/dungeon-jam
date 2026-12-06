import { FadeOutState } from './fade-out-state';
import { TrackTransitionStateContext } from '../../../models/track-transition.model';
import { IdleState } from './idle-state';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PlayingState } from './playing-state';

export class FadeToStopState extends FadeOutState {
  override async onEnter(context: TrackTransitionStateContext): Promise<void> {
    const activeTrack = context.activeTrack.getValue();
    if (!activeTrack) {
      await context.transitionTo(IdleState);
      return;
    }

    this.fadeOutSub = activeTrack
      .fade(activeTrack.currentFadeFactor, 0, context.crossFadeDuration)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        complete: async () => {
          await this.queueNextTrackOrIdle(context);
        },
      });
  }

  override async stop(context: TrackTransitionStateContext): Promise<void> {
    await this.queueNextTrackOrIdle(context);
  }

  private async queueNextTrackOrIdle(context: TrackTransitionStateContext) {
    const nextTrack = await context.getNextFn();
    context.activeTrack.getValue()?.dispose();

    if (nextTrack) {
      nextTrack.load();
      context.activeTrack.next(nextTrack);
      await context.transitionTo(PlayingState);
      return;
    }

    await context.transitionTo(IdleState);
  }
}
