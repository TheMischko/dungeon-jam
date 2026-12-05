import { TestBed } from '@angular/core/testing';
import { BehaviorSubject, firstValueFrom } from 'rxjs';
import { vi } from 'vitest';
import { PlaybackService } from './playback.service';
import { TrackTransitionService } from './track-transition/track-transition.service';
import { PlayingTrackState } from '../models/playback.model';
import { Track } from '@shared/models/track.model';

describe('PlaybackService', () => {
  let service: PlaybackService;
  let activeTrack$: BehaviorSubject<Track | null>;
  let trackState$: BehaviorSubject<PlayingTrackState>;
  let nextTrack$: BehaviorSubject<{ dispose: () => void } | undefined>;
  let mockTransitionService: any;

  const sampleTrack: Track = {
    id: 'track-1',
    name: 'Track 1',
    url: '/track-1.mp3',
    duration: 120,
  };

  beforeEach(() => {
    activeTrack$ = new BehaviorSubject<Track | null>(null);
    trackState$ = new BehaviorSubject<PlayingTrackState>(
      PlayingTrackState.NONE
    );
    nextTrack$ = new BehaviorSubject<{ dispose: () => void } | undefined>(
      undefined
    );

    mockTransitionService = {
      activeTrack: activeTrack$,
      activeTrack$: activeTrack$.asObservable(),
      trackState$: trackState$.asObservable(),
      trackPosition$: new BehaviorSubject<number>(0).asObservable(),
      nextTrack: nextTrack$,
      setPullNextTrackFn: vi.fn(),
      play: vi.fn(async (track: Track) => {
        activeTrack$.next(track);
        trackState$.next(PlayingTrackState.PLAYING);
      }),
      stop: vi.fn(async () => {
        activeTrack$.next(null);
        trackState$.next(PlayingTrackState.NONE);
      }),
      pause: vi.fn(),
      resume: vi.fn(),
      seek: vi.fn(),
      setVolume: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        { provide: TrackTransitionService, useValue: mockTransitionService },
      ],
    });
    service = TestBed.inject(PlaybackService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('stops active playback and clears queue when replaceQueue is called with empty tracks', async () => {
    const disposeSpy = vi.fn();
    nextTrack$.next({ dispose: disposeSpy });
    await service.playTracks([sampleTrack], { sceneId: 'scene-1' });
    service.injectNext({
      id: 'injected-1',
      name: 'Injected',
      url: '/inj.mp3',
      duration: 60,
    });

    await service.replaceQueue([], { sceneId: 'scene-1' });

    expect(disposeSpy).toHaveBeenCalled();
    expect(mockTransitionService.stop).toHaveBeenCalled();
    const state = await firstValueFrom(service.playback$);
    expect(state.queue).toEqual([]);
    expect(state.isPlaying).toBe(false);
    expect(state.sceneId).toBeUndefined();
  });

  it('stops playback and removes track from queue when clearTrack is called for active track', async () => {
    const track2: Track = {
      id: 'track-2',
      name: 'Track 2',
      url: '/track-2.mp3',
      duration: 90,
    };
    await service.playTracks([sampleTrack, track2], { playlistId: 'pl-1' });

    await service.clearTrack(sampleTrack.id);

    expect(mockTransitionService.stop).toHaveBeenCalled();
    const state = await firstValueFrom(service.playback$);
    expect(state.currentTrack).toBeNull();
    expect(state.isPlaying).toBe(false);
    expect(state.queue.map((item) => item.track.id)).toEqual(['track-2']);
  });

  it('disposes preloaded nextTrack and removes it from queue without stopping active track', async () => {
    const track2: Track = {
      id: 'track-2',
      name: 'Track 2',
      url: '/track-2.mp3',
      duration: 90,
    };
    await service.playTracks([sampleTrack, track2], { playlistId: 'pl-1' });
    const disposeSpy = vi.fn();
    nextTrack$.next({ track: track2, dispose: disposeSpy } as any);

    await service.clearTrack(track2.id);

    expect(mockTransitionService.stop).not.toHaveBeenCalled();
    expect(disposeSpy).toHaveBeenCalled();
    expect(nextTrack$.getValue()).toBeUndefined();
    const state = await firstValueFrom(service.playback$);
    expect(state.queue).toEqual([]);
    expect(state.currentTrack?.id).toBe(sampleTrack.id);
  });
});
