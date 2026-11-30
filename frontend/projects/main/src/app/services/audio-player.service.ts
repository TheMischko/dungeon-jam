import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { Track } from '@shared/models/track.model';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';
import { PlayingTrackState } from '../models/playback.model';
import { HowlTrack } from '../utils/howl-track';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PlaybackService } from './playback.service';

@Injectable({
  providedIn: 'root',
})
export class AudioPlayerService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly playbackService = inject(PlaybackService);

  private howlTrack: HowlTrack | undefined;

  private trackPositionSubscription: Subscription | undefined;
  private positionSubject = new BehaviorSubject<number>(0);
  private trackStateSubscription: Subscription | undefined;
  private trackStateSubject = new BehaviorSubject<PlayingTrackState>(
    PlayingTrackState.NONE
  );
  private volume = signal<number>(1);
  private playIdRef = 0;

  constructor() {
    this.playbackService.volume$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((volume) => {
        this.setVolume(volume);
      });
  }

  get position$(): Observable<number> {
    return this.positionSubject.asObservable();
  }

  get state$(): Observable<PlayingTrackState> {
    return this.trackStateSubject.asObservable();
  }

  async play(track: Track, startPosition?: number) {
    const id = ++this.playIdRef;
    this.stop();
    this.playbackService.pause();
    if (id !== this.playIdRef) {
      return;
    }
    const howlTrack = new HowlTrack(track, this.volume());
    if (startPosition !== undefined) {
      howlTrack.seek(startPosition);
    }
    this.howlTrack = howlTrack;

    this.trackPositionSubscription?.unsubscribe();
    this.trackPositionSubscription = howlTrack.position$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((position) => {
        this.positionSubject.next(position);
      });

    this.trackStateSubscription?.unsubscribe();
    this.trackStateSubscription = howlTrack.state$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((state) => {
        this.trackStateSubject.next(state);
      });
    await howlTrack.play();
    if (id !== this.playIdRef) {
      howlTrack.dispose();
    }
  }

  pause() {
    this.howlTrack?.pause();
  }

  resume() {
    this.howlTrack?.resume();
  }

  stop() {
    this.trackPositionSubscription?.unsubscribe();
    this.trackStateSubscription?.unsubscribe();
    this.howlTrack?.stop();
    this.howlTrack?.dispose();
    this.howlTrack = undefined;
    this.positionSubject.next(0);
    this.trackStateSubject.next(PlayingTrackState.NONE);
  }

  seek(position: number) {
    this.howlTrack?.seek(position);
  }

  setVolume(volume: number): void {
    this.volume.set(volume);
    this.howlTrack?.setVolume(volume);
  }
}
